export type ScreenId =
  | 'splash'
  | 'onboarding'
  | 'auth'
  | 'dashboard'
  | 'ai_chat'
  | 'voice'
  | 'all_tasks'
  | 'today'
  | 'upcoming'
  | 'calendar'
  | 'categories'
  | 'completed'
  | 'notifications'
  | 'analytics'
  | 'settings'
  | 'profile';

export type NavSection = 'core' | 'tasks' | 'insights';

export interface ScreenDefinition {
  id: ScreenId;
  label: string;
  shortLabel: string;
  section?: NavSection;
  phase: number;
  description: string;
}

export const SCREEN_DEFINITIONS: Record<ScreenId, ScreenDefinition> = {
  splash: {
    id: 'splash',
    label: 'Splash Screen',
    shortLabel: 'Splash',
    phase: 3,
    description: 'Brand introduction and smooth startup gate.',
  },
  onboarding: {
    id: 'onboarding',
    label: 'Onboarding',
    shortLabel: 'Welcome',
    phase: 3,
    description: 'First-time walkthrough with language and theme setup.',
  },
  auth: {
    id: 'auth',
    label: 'Account Access',
    shortLabel: 'Sign In',
    phase: 4,
    description: 'Create your local account or sign in to keep your personal workspace separated.',
  },
  dashboard: {
    id: 'dashboard',
    label: 'Dashboard',
    shortLabel: 'Home',
    section: 'core',
    phase: 3,
    description: 'Overview of today’s priorities, schedule, and progress.',
  },
  ai_chat: {
    id: 'ai_chat',
    label: 'AI Assistant',
    shortLabel: 'AI Chat',
    section: 'core',
    phase: 6,
    description: 'Chat in English, Roman Urdu, or Urdu to plan, add, edit, and reschedule tasks.',
  },
  voice: {
    id: 'voice',
    label: 'Voice Assistant',
    shortLabel: 'Voice',
    section: 'core',
    phase: 8,
    description: 'Speak naturally, edit your transcript, and turn voice notes into scheduled tasks.',
  },
  today: {
    id: 'today',
    label: "Today's Tasks",
    shortLabel: 'Today',
    section: 'tasks',
    phase: 5,
    description: 'Focused timeline of tasks scheduled for today.',
  },
  all_tasks: {
    id: 'all_tasks',
    label: 'All Tasks',
    shortLabel: 'Tasks',
    section: 'tasks',
    phase: 5,
    description: 'Full task list with search, filtering, sorting, duplication, and recurring rules.',
  },
  upcoming: {
    id: 'upcoming',
    label: 'Upcoming',
    shortLabel: 'Upcoming',
    section: 'tasks',
    phase: 5,
    description: 'Tasks and deadlines coming up over the next days and weeks.',
  },
  calendar: {
    id: 'calendar',
    label: 'Calendar',
    shortLabel: 'Calendar',
    section: 'tasks',
    phase: 11,
    description: 'Daily, weekly, and monthly views with conflict highlights and drag-and-drop scheduling.',
  },
  categories: {
    id: 'categories',
    label: 'Categories',
    shortLabel: 'Categories',
    section: 'tasks',
    phase: 5,
    description: 'Organize tasks across Personal, Education, Work, Business, Health, Shopping, Family, and Other.',
  },
  completed: {
    id: 'completed',
    label: 'Completed',
    shortLabel: 'Done',
    section: 'tasks',
    phase: 5,
    description: 'Archive of completed tasks with timestamps and restore controls.',
  },
  notifications: {
    id: 'notifications',
    label: 'Reminders',
    shortLabel: 'Alerts',
    section: 'insights',
    phase: 9,
    description: 'Scheduled alerts, snooze controls, notification sounds, and permission settings.',
  },
  analytics: {
    id: 'analytics',
    label: 'Analytics',
    shortLabel: 'Stats',
    section: 'insights',
    phase: 12,
    description: 'Completion rates, missed deadlines, productive days, and category performance.',
  },
  settings: {
    id: 'settings',
    label: 'Settings',
    shortLabel: 'Settings',
    section: 'insights',
    phase: 3,
    description: 'Appearance, language preference, timezone, and startup preferences.',
  },
  profile: {
    id: 'profile',
    label: 'Profile',
    shortLabel: 'Profile',
    section: 'insights',
    phase: 4,
    description: 'Personal profile details, account controls, and data backup preferences.',
  },
};

export const SIDEBAR_GROUPS: Array<{
  section: NavSection;
  label: string;
  items: ScreenId[];
}> = [
  {
    section: 'core',
    label: 'Workspace',
    items: ['dashboard', 'ai_chat', 'voice'],
  },
  {
    section: 'tasks',
    label: 'Planning',
    items: ['today', 'all_tasks', 'upcoming', 'calendar', 'categories', 'completed'],
  },
  {
    section: 'insights',
    label: 'System',
    items: ['notifications', 'analytics', 'settings', 'profile'],
  },
];

export const MOBILE_NAV_ITEMS: ScreenId[] = ['dashboard', 'all_tasks', 'ai_chat', 'voice', 'calendar'];
