import { AIExtractionResponse, ChatMessage, Task } from '../../types';

export interface AIChatRequest {
  message: string;
  timezone: string;
  localNowIso: string;
  languageHint?: 'en' | 'ur-rom' | 'ur';
  existingTasks: Pick<
    Task,
    'id' | 'title' | 'scheduledDate' | 'startTime' | 'deadline' | 'priority' | 'category' | 'status'
  >[];
  recentHistory: Pick<ChatMessage, 'role' | 'content'>[];
}

export interface AIProvider {
  readonly name: string;
  chatAndExtract(request: AIChatRequest): Promise<AIExtractionResponse>;
}
