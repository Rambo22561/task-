import { GoogleGenAI } from '@google/genai';
import { Request, Response, Router } from 'express';
import { z } from 'zod';

const aiTaskDraftSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().max(600).optional().default(''),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .default(null),
  time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .nullable()
    .default(null),
  deadline: z.string().nullable().optional().default(null),
  durationMinutes: z.number().int().min(5).max(1440).optional().default(30),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  category: z
    .enum(['personal', 'education', 'work', 'business', 'health', 'shopping', 'family', 'other'])
    .default('personal'),
  reminders: z.array(z.number().int().min(0).max(10080)).max(8).default([30, 10]),
});

const aiResponseSchema = z.object({
  intent: z.enum([
    'create_tasks',
    'update_task',
    'delete_task',
    'query_tasks',
    'plan_schedule',
    'chat',
  ]),
  tasks: z.array(aiTaskDraftSchema).max(25).default([]),
  targetTaskId: z.string().nullable().default(null),
  needsClarification: z.boolean().default(false),
  clarificationQuestion: z.string().nullable().default(null),
  assistantReply: z.string().min(1),
});

const chatRequestSchema = z.object({
  message: z.string().trim().min(1, 'Please enter a message.').max(4000),
  timezone: z.string().trim().min(1).max(80).default('UTC'),
  localNowIso: z.string().trim().min(1).max(80),
  languageHint: z.enum(['en', 'ur-rom', 'ur']).optional().default('en'),
  existingTasks: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        scheduledDate: z.string().nullable(),
        startTime: z.string().nullable(),
        deadline: z.string().nullable(),
        priority: z.enum(['low', 'medium', 'high', 'urgent']),
        category: z.enum([
          'personal',
          'education',
          'work',
          'business',
          'health',
          'shopping',
          'family',
          'other',
        ]),
        status: z.enum(['pending', 'in_progress', 'completed', 'overdue', 'cancelled']),
      }),
    )
    .max(150)
    .default([]),
  recentHistory: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(2000),
      }),
    )
    .max(20)
    .default([]),
});

const responseJsonSchema = {
  type: 'object',
  properties: {
    intent: {
      type: 'string',
      enum: ['create_tasks', 'update_task', 'delete_task', 'query_tasks', 'plan_schedule', 'chat'],
    },
    tasks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
          date: { type: 'string', nullable: true },
          time: { type: 'string', nullable: true },
          deadline: { type: 'string', nullable: true },
          durationMinutes: { type: 'integer' },
          priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'] },
          category: {
            type: 'string',
            enum: ['personal', 'education', 'work', 'business', 'health', 'shopping', 'family', 'other'],
          },
          reminders: {
            type: 'array',
            items: { type: 'integer' },
          },
        },
        required: ['title', 'date', 'time', 'priority', 'category', 'reminders'],
      },
    },
    targetTaskId: { type: 'string', nullable: true },
    needsClarification: { type: 'boolean' },
    clarificationQuestion: { type: 'string', nullable: true },
    assistantReply: { type: 'string' },
  },
  required: [
    'intent',
    'tasks',
    'targetTaskId',
    'needsClarification',
    'clarificationQuestion',
    'assistantReply',
  ],
};

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function buildSystemInstruction(
  timezone: string,
  localNowIso: string,
  languageHint: string,
): string {
  return [
    'You are JANAN AI, a smart, helpful personal task manager and productivity assistant.',
    `Current local date/time: ${localNowIso}. User timezone: ${timezone}. Preferred language hint: ${languageHint}.`,
    'You fluently understand and reply in English, Roman Urdu (Urdu written in Latin script like "Kal 9 baje university jana hai"), and Urdu script.',
    'Match the language the user just wrote in for assistantReply and clarificationQuestion.',
    'Core rules:',
    '1. MULTI-TASK EXTRACTION: If the user mentions multiple tasks in one message, extract EVERY single one as a separate item inside the "tasks" array.',
    '2. RELATIVE DATES: Resolve "today/aaj", "tomorrow/kal", weekday names ("Monday ko"), "morning/subah", "afternoon/dopahar", "evening/shaam", "night/raat" accurately into YYYY-MM-DD and 24-hour HH:mm using the current local date/time provided above.',
    '3. NEVER SILENTLY INVENT DATES, TIMES, OR DEADLINES: If a task lacks a clear date or time and the user did not specify one, leave date/time as null, set needsClarification: true, and ask a concise, polite clarificationQuestion.',
    '4. UPDATE / RESCHEDULE WITHOUT DUPLICATING: If the user refers to an existing task (e.g., "Mera assignment 6 baje kar do" or "Move my meeting to Friday"), set intent: "update_task", set targetTaskId to the exact matching task id from the provided existingTasks list, and return the updated task fields in tasks[0].',
    '5. DELETE ONLY AFTER CONFIRMATION: If the user asks to delete/remove a task, set intent: "delete_task", set targetTaskId to the matching id, and write assistantReply asking confirmation clearly (the UI will require explicit user approval before deleting).',
    '6. QUERIES & PLANNING: For questions like "Aaj mere kitne tasks hain?" or "Plan my schedule tomorrow", set intent: "query_tasks" or "plan_schedule", summarize accurately from existingTasks (never fabricate tasks), suggest practical chronological order or free slots, and keep tasks empty unless proposing new tasks to add.',
    '7. REMINDERS: Suggest sensible reminder offsets in minutes (e.g. [30, 10] for important timed tasks, [15] for routine tasks, [] if untimed).',
    '8. Output strictly valid JSON matching the required schema.',
  ].join('\n');
}

export function createAiRouter(): Router {
  const router = Router();

  router.post('/chat', async (req: Request, res: Response) => {
    const parsed = chatRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Invalid chat request.',
      });
      return;
    }

    const client = getGeminiClient();
    if (!client) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured yet. Add it in Settings > Secrets to enable the AI assistant.',
      });
      return;
    }

    const { message, timezone, localNowIso, languageHint, existingTasks, recentHistory } =
      parsed.data;

    const contextLines = [
      `Existing tasks (${existingTasks.length}):`,
      existingTasks.length > 0
        ? JSON.stringify(
            existingTasks.map((t) => ({
              id: t.id,
              title: t.title,
              date: t.scheduledDate,
              time: t.startTime,
              deadline: t.deadline,
              priority: t.priority,
              category: t.category,
              status: t.status,
            })),
          )
        : '[]',
      '',
      recentHistory.length > 0
        ? `Recent conversation:\n${recentHistory
            .slice(-8)
            .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
            .join('\n')}\n`
        : '',
      `User message: ${message}`,
    ].join('\n');

    try {
      const interaction = await client.interactions.create({
        model: 'gemini-helium',
        input: contextLines,
        system_instruction: buildSystemInstruction(timezone, localNowIso, languageHint),
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: responseJsonSchema,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'The AI returned an empty response. Please try again.' });
        return;
      }

      let rawJson: unknown;
      try {
        rawJson = JSON.parse(rawText);
      } catch {
        res.status(502).json({ error: 'The AI returned an unreadable format. Please rephrase.' });
        return;
      }

      const validated = aiResponseSchema.safeParse(rawJson);
      if (!validated.success) {
        console.error('[JANAN AI] Schema validation error:', validated.error.issues);
        res.status(502).json({
          error: 'Could not validate the structured task response. Please try again.',
        });
        return;
      }

      res.json(validated.data);
    } catch (error: unknown) {
      console.error('[JANAN AI] Gemini request error:', error);
      const messageText = error instanceof Error ? error.message : 'AI request failed.';
      if (messageText.includes('API_KEY_INVALID') || messageText.includes('PERMISSION_DENIED')) {
        res.status(403).json({
          error: 'Please check your GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }
      if (messageText.includes('RESOURCE_EXHAUSTED') || messageText.includes('429')) {
        res.status(429).json({
          error: 'Rate limit or quota reached. Please wait a moment and try again.',
        });
        return;
      }
      res.status(500).json({ error: 'Unable to reach the AI assistant right now.' });
    }
  });

  return router;
}
