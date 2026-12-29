export type TaskCategory =
  | 'personal'
  | 'education'
  | 'work'
  | 'business'
  | 'health'
  | 'shopping'
  | 'family'
  | 'other';

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export type TaskStatus =
  | 'pending'
  | 'in_progress'
  | 'completed'
  | 'overdue'
  | 'cancelled';

export type LanguageCode = 'en' | 'ur-rom' | 'ur';

export type ThemeMode = 'dark' | 'light';

export type RepeatType = 'none' | 'daily' | 'weekly' | 'monthly' | 'custom';

export type ReminderType = 'notification' | 'ringtone';

export type ReminderStatus = 'scheduled' | 'fired' | 'snoozed' | 'dismissed';

export type AIIntent =
  | 'create_tasks'
  | 'update_task'
  | 'delete_task'
  | 'query_tasks'
  | 'plan_schedule'
  | 'chat';

export interface UserPreferences {
  theme: ThemeMode;
  language: LanguageCode;
  defaultReminders: number[];
  defaultSound: string;
  vibrationEnabled: boolean;
  voiceReplyEnabled: boolean;
  onboardingCompleted: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  timezone: string;
  preferences: UserPreferences;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  userId: string;
  title: string;
  description: string;
  scheduledDate: string | null; // YYYY-MM-DD
  startTime: string | null; // HH:mm (24h)
  deadline: string | null; // ISO string
  durationMinutes: number;
  priority: TaskPriority;
  category: TaskCategory;
  status: TaskStatus;
  reminders: number[]; // minutes before start (e.g., [30, 10, 0])
  recurringRuleId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Reminder {
  id: string;
  taskId: string;
  userId: string;
  triggerAt: string; // ISO UTC string
  offsetMinutes: number;
  type: ReminderType;
  sound: string;
  vibrate: boolean;
  repeatIfIgnored: boolean;
  isEnabled: boolean;
  status: ReminderStatus;
  snoozedUntil: string | null;
  createdAt: string;
}

export interface RecurringRule {
  id: string;
  taskId: string;
  userId: string;
  repeatType: RepeatType;
  repeatInterval: number;
  daysOfWeek: number[]; // 0 (Sun) - 6 (Sat)
  endDate: string | null; // YYYY-MM-DD
  createdAt: string;
}

export interface ExtractedTaskDraft {
  title: string;
  description?: string;
  date: string | null;
  time: string | null;
  deadline?: string | null;
  durationMinutes?: number;
  priority: TaskPriority;
  category: TaskCategory;
  reminders: number[];
}

export interface AIExtractionResponse {
  intent: AIIntent;
  tasks: ExtractedTaskDraft[];
  targetTaskId: string | null;
  needsClarification: boolean;
  clarificationQuestion: string | null;
  assistantReply: string;
}

export interface ChatMessage {
  id: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  language: LanguageCode;
  extractedPayload: AIExtractionResponse | null;
  actionStatus: 'none' | 'awaiting_confirmation' | 'applied' | 'cancelled';
  createdAt: string;
}

// Repository contracts so localStorage can later be swapped with Firebase or any backend API
export interface IUserRepository {
  getCurrentUser(): Promise<UserProfile | null>;
  saveUser(user: UserProfile): Promise<UserProfile>;
  clearSession(): Promise<void>;
}

export interface ITaskRepository {
  listByUser(userId: string): Promise<Task[]>;
  create(task: Task): Promise<Task>;
  update(task: Task): Promise<Task>;
  delete(userId: string, taskId: string): Promise<void>;
}

export interface IReminderRepository {
  listByUser(userId: string): Promise<Reminder[]>;
  saveAll(userId: string, reminders: Reminder[]): Promise<void>;
}

export interface IChatRepository {
  listByUser(userId: string): Promise<ChatMessage[]>;
  append(message: ChatMessage): Promise<ChatMessage>;
  updateMessage(message: ChatMessage): Promise<ChatMessage>;
  clear(userId: string): Promise<void>;
}
