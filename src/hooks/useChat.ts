import { useCallback, useEffect, useState } from 'react';
import {
  AIExtractionResponse,
  ChatMessage,
  LanguageCode,
  Task,
} from '../types';
import { createId } from '../repositories/localStorageClient';
import { localChatRepository } from '../repositories/chatRepository';
import { defaultAIProvider } from '../services/ai/geminiProvider';
import { TaskFormInput } from './useTasks';
import { speakText } from '../services/voice/voiceService';

interface UseChatOptions {
  userId: string;
  timezone: string;
  language: LanguageCode;
  tasks: Task[];
  voiceReplyEnabled: boolean;
  onCreateTask: (input: TaskFormInput) => Promise<Task>;
  onUpdateTask: (taskId: string, input: TaskFormInput) => Promise<Task | null>;
  onDeleteTask: (taskId: string) => Promise<void>;
}

function toLocalIsoString(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function useChat({
  userId,
  timezone,
  language,
  tasks,
  voiceReplyEnabled,
  onCreateTask,
  onUpdateTask,
  onDeleteTask,
}: UseChatOptions) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    localChatRepository.listByUser(userId).then((loaded) => {
      if (active) setMessages(loaded);
    });
    return () => {
      active = false;
    };
  }, [userId]);

  const sendMessage = useCallback(
    async (rawText: string, overrideLang?: LanguageCode): Promise<ChatMessage | null> => {
      const content = rawText.trim();
      if (!content) return null;

      setSending(true);
      setError(null);

      const activeLang = overrideLang ?? language;
      const userMsg: ChatMessage = {
        id: createId('msg'),
        userId,
        role: 'user',
        content,
        language: activeLang,
        extractedPayload: null,
        actionStatus: 'none',
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, userMsg]);
      await localChatRepository.append(userMsg);

      try {
        const result: AIExtractionResponse = await defaultAIProvider.chatAndExtract({
          message: content,
          timezone,
          localNowIso: toLocalIsoString(new Date()),
          languageHint: activeLang,
          existingTasks: tasks.slice(0, 120).map((t) => ({
            id: t.id,
            title: t.title,
            scheduledDate: t.scheduledDate,
            startTime: t.startTime,
            deadline: t.deadline,
            priority: t.priority,
            category: t.category,
            status: t.status,
          })),
          recentHistory: messages.slice(-8).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        });

        const requiresConfirmation =
          !result.needsClarification &&
          ((result.intent === 'create_tasks' && result.tasks.length > 0) ||
            (result.intent === 'update_task' && Boolean(result.targetTaskId) && result.tasks.length > 0) ||
            (result.intent === 'delete_task' && Boolean(result.targetTaskId)));

        const assistantMsg: ChatMessage = {
          id: createId('msg'),
          userId,
          role: 'assistant',
          content: result.needsClarification && result.clarificationQuestion
            ? `${result.assistantReply}\n\n${result.clarificationQuestion}`
            : result.assistantReply,
          language: activeLang,
          extractedPayload: result,
          actionStatus: requiresConfirmation ? 'awaiting_confirmation' : 'none',
          createdAt: new Date().toISOString(),
        };

        setMessages((prev) => [...prev, assistantMsg]);
        await localChatRepository.append(assistantMsg);

        if (voiceReplyEnabled) {
          speakText(assistantMsg.content, activeLang);
        }

        return assistantMsg;
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unable to reach the AI assistant.';
        setError(message);
        return null;
      } finally {
        setSending(false);
      }
    },
    [userId, timezone, language, tasks, messages, voiceReplyEnabled],
  );

  const approveMessageAction = useCallback(
    async (messageId: string) => {
      const targetMsg = messages.find((m) => m.id === messageId);
      if (!targetMsg || !targetMsg.extractedPayload || targetMsg.actionStatus !== 'awaiting_confirmation') {
        return;
      }

      const payload = targetMsg.extractedPayload;
      if (payload.intent === 'create_tasks') {
        for (const draft of payload.tasks) {
          await onCreateTask({
            title: draft.title,
            description: draft.description ?? '',
            scheduledDate: draft.date,
            startTime: draft.time,
            deadline: draft.deadline ?? null,
            durationMinutes: draft.durationMinutes ?? 30,
            priority: draft.priority,
            category: draft.category,
            status: 'pending',
            reminders: draft.reminders ?? [30, 10],
            repeatType: 'none',
            repeatInterval: 1,
            repeatEndDate: null,
          });
        }
      } else if (payload.intent === 'update_task' && payload.targetTaskId && payload.tasks[0]) {
        const draft = payload.tasks[0];
        const existing = tasks.find((t) => t.id === payload.targetTaskId);
        if (existing) {
          await onUpdateTask(existing.id, {
            title: draft.title || existing.title,
            description: draft.description ?? existing.description,
            scheduledDate: draft.date ?? existing.scheduledDate,
            startTime: draft.time ?? existing.startTime,
            deadline: draft.deadline ?? existing.deadline,
            durationMinutes: draft.durationMinutes ?? existing.durationMinutes,
            priority: draft.priority ?? existing.priority,
            category: draft.category ?? existing.category,
            status: existing.status === 'overdue' ? 'pending' : existing.status,
            reminders: draft.reminders?.length ? draft.reminders : existing.reminders,
            repeatType: 'none',
            repeatInterval: 1,
            repeatEndDate: null,
          });
        }
      } else if (payload.intent === 'delete_task' && payload.targetTaskId) {
        await onDeleteTask(payload.targetTaskId);
      }

      const updated: ChatMessage = { ...targetMsg, actionStatus: 'applied' };
      setMessages((prev) => prev.map((m) => (m.id === messageId ? updated : m)));
      await localChatRepository.updateMessage(updated);
    },
    [messages, tasks, onCreateTask, onUpdateTask, onDeleteTask],
  );

  const cancelMessageAction = useCallback(
    async (messageId: string) => {
      const targetMsg = messages.find((m) => m.id === messageId);
      if (!targetMsg) return;
      const updated: ChatMessage = { ...targetMsg, actionStatus: 'cancelled' };
      setMessages((prev) => prev.map((m) => (m.id === messageId ? updated : m)));
      await localChatRepository.updateMessage(updated);
    },
    [messages],
  );

  const clearHistory = useCallback(async () => {
    setMessages([]);
    setError(null);
    await localChatRepository.clear(userId);
  }, [userId]);

  return {
    messages,
    sending,
    error,
    clearError: () => setError(null),
    sendMessage,
    approveMessageAction,
    cancelMessageAction,
    clearHistory,
  };
}
