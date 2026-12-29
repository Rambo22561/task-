import { useState } from 'react';
import { WifiOff } from 'lucide-react';
import { ActiveAlertBanner } from './components/ActiveAlertBanner';
import { AppShell } from './components/AppShell';
import { TaskModal } from './components/TaskModal';
import { DEFAULT_USER_TIMEZONE } from './config/constants';
import { useAppPrefs } from './hooks/useAppPrefs';
import { useAuth } from './hooks/useAuth';
import { useChat } from './hooks/useChat';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { useReminders } from './hooks/useReminders';
import { TaskFormInput, useTasks } from './hooks/useTasks';
import { AiChatScreen } from './screens/AiChatScreen';
import { AnalyticsScreen } from './screens/AnalyticsScreen';
import { AuthScreen } from './screens/AuthScreen';
import { CalendarScreen } from './screens/CalendarScreen';
import { CategoriesScreen } from './screens/CategoriesScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { NotificationsScreen } from './screens/NotificationsScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { SplashScreen } from './screens/SplashScreen';
import { TasksListScreen } from './screens/TasksListScreen';
import { VoiceAssistantScreen } from './screens/VoiceAssistantScreen';
import { Task, TaskCategory } from './types';
import { ScreenId } from './types/navigation';
import { getLocalDateString } from './utils/dateUtils';

export default function App() {
  const {
    theme,
    setTheme,
    toggleTheme,
    language,
    setLanguage,
    voiceReplyEnabled,
    toggleVoiceReply,
    onboardingDone,
    completeOnboarding,
    resetOnboarding,
  } = useAppPrefs();

  const auth = useAuth();
  const isOnline = useOnlineStatus();
  const taskStore = useTasks(auth.activeUserId);

  const activeTimezone = auth.user?.timezone || DEFAULT_USER_TIMEZONE;

  const chat = useChat({
    userId: auth.activeUserId,
    timezone: activeTimezone,
    language,
    tasks: taskStore.tasks,
    voiceReplyEnabled,
    onCreateTask: taskStore.createTask,
    onUpdateTask: taskStore.updateTask,
    onDeleteTask: taskStore.deleteTask,
  });

  const reminders = useReminders({
    tasks: taskStore.tasks,
    onCompleteTask: taskStore.toggleComplete,
  });

  const [activeScreen, setActiveScreen] = useState<ScreenId>('splash');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [modalDefaultDate, setModalDefaultDate] = useState<string | null | undefined>(undefined);
  const [modalDefaultCategory, setModalDefaultCategory] = useState<TaskCategory | undefined>(
    undefined,
  );
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<TaskCategory | 'all'>('all');

  const openCreateTask = (options?: { date?: string | null; category?: TaskCategory }) => {
    setEditingTask(null);
    setModalDefaultDate(options?.date);
    setModalDefaultCategory(options?.category);
    setModalOpen(true);
  };

  const openEditTask = (task: Task) => {
    setEditingTask(task);
    setModalDefaultDate(undefined);
    setModalDefaultCategory(undefined);
    setModalOpen(true);
  };

  const handleSaveTask = async (input: TaskFormInput, existingTaskId?: string) => {
    if (existingTaskId) {
      await taskStore.updateTask(existingTaskId, input);
    } else {
      await taskStore.createTask(input);
    }
  };

  const handleNavigate = (screen: ScreenId) => {
    if (screen !== 'all_tasks') {
      setSelectedCategoryFilter('all');
    }
    setActiveScreen(screen);
  };

  const handleSplashContinue = () => {
    setActiveScreen(onboardingDone ? 'dashboard' : 'onboarding');
  };

  const handleOnboardingFinish = () => {
    completeOnboarding();
    setActiveScreen('auth');
  };

  if (activeScreen === 'splash') {
    return <SplashScreen onContinue={handleSplashContinue} />;
  }

  if (activeScreen === 'onboarding') {
    return (
      <OnboardingScreen
        theme={theme}
        language={language}
        onChangeTheme={setTheme}
        onChangeLanguage={setLanguage}
        onFinish={handleOnboardingFinish}
      />
    );
  }

  return (
    <>
      <AppShell
        activeScreen={activeScreen}
        onNavigate={handleNavigate}
        theme={theme}
        onToggleTheme={toggleTheme}
        onAddTask={() =>
          openCreateTask({
            date: activeScreen === 'today' ? getLocalDateString() : undefined,
          })
        }
        userName={auth.user?.name ?? null}
        userEmail={auth.user?.email ?? null}
      >
        {activeScreen === 'dashboard' && (
          <DashboardScreen
            onNavigate={handleNavigate}
            userName={auth.user?.name ?? null}
            timezone={activeTimezone}
            todayTasks={taskStore.todayTasks}
            overdueCount={taskStore.overdueTasks.length}
            pendingToday={taskStore.pendingToday}
            completedToday={taskStore.completedToday}
            dailyProgress={taskStore.dailyProgress}
            allTasks={taskStore.tasks}
            onAddTask={() => openCreateTask({ date: getLocalDateString() })}
            onToggleComplete={taskStore.toggleComplete}
            onEditTask={openEditTask}
          />
        )}

        {activeScreen === 'ai_chat' && (
          <AiChatScreen
            messages={chat.messages}
            tasks={taskStore.tasks}
            sending={chat.sending}
            error={chat.error}
            language={language}
            onSendMessage={(text) => chat.sendMessage(text)}
            onApproveAction={chat.approveMessageAction}
            onCancelAction={chat.cancelMessageAction}
            onClearHistory={chat.clearHistory}
            onClearError={chat.clearError}
          />
        )}

        {activeScreen === 'voice' && (
          <VoiceAssistantScreen
            language={language}
            voiceReplyEnabled={voiceReplyEnabled}
            onToggleVoiceReply={toggleVoiceReply}
            tasks={taskStore.tasks}
            messages={chat.messages}
            sending={chat.sending}
            error={chat.error}
            onSendMessage={chat.sendMessage}
            onApproveAction={chat.approveMessageAction}
            onCancelAction={chat.cancelMessageAction}
          />
        )}

        {activeScreen === 'all_tasks' && (
          <TasksListScreen
            key={`all_${selectedCategoryFilter}`}
            mode="all"
            tasks={taskStore.tasks}
            initialCategoryFilter={selectedCategoryFilter}
            getRuleForTask={taskStore.getRuleForTask}
            onAddTask={() => openCreateTask()}
            onToggleComplete={taskStore.toggleComplete}
            onEditTask={openEditTask}
            onDuplicateTask={taskStore.duplicateTask}
            onDeleteTask={taskStore.deleteTask}
          />
        )}

        {activeScreen === 'today' && (
          <TasksListScreen
            key="today"
            mode="today"
            tasks={taskStore.todayTasks}
            getRuleForTask={taskStore.getRuleForTask}
            onAddTask={() => openCreateTask({ date: getLocalDateString() })}
            onToggleComplete={taskStore.toggleComplete}
            onEditTask={openEditTask}
            onDuplicateTask={taskStore.duplicateTask}
            onDeleteTask={taskStore.deleteTask}
          />
        )}

        {activeScreen === 'upcoming' && (
          <TasksListScreen
            key="upcoming"
            mode="upcoming"
            tasks={taskStore.upcomingTasks}
            getRuleForTask={taskStore.getRuleForTask}
            onAddTask={() => openCreateTask()}
            onToggleComplete={taskStore.toggleComplete}
            onEditTask={openEditTask}
            onDuplicateTask={taskStore.duplicateTask}
            onDeleteTask={taskStore.deleteTask}
          />
        )}

        {activeScreen === 'completed' && (
          <TasksListScreen
            key="completed"
            mode="completed"
            tasks={taskStore.completedTasks}
            getRuleForTask={taskStore.getRuleForTask}
            onAddTask={() => openCreateTask()}
            onToggleComplete={taskStore.toggleComplete}
            onEditTask={openEditTask}
            onDuplicateTask={taskStore.duplicateTask}
            onDeleteTask={taskStore.deleteTask}
          />
        )}

        {activeScreen === 'calendar' && (
          <CalendarScreen
            tasks={taskStore.tasks}
            onAddTask={(date) => openCreateTask({ date: date ?? getLocalDateString() })}
            onEditTask={openEditTask}
            onReschedule={taskStore.rescheduleTask}
          />
        )}

        {activeScreen === 'categories' && (
          <CategoriesScreen
            stats={taskStore.categoryStats}
            onOpenCategory={(category) => {
              setSelectedCategoryFilter(category);
              setActiveScreen('all_tasks');
            }}
            onAddTaskForCategory={(category) => openCreateTask({ category })}
          />
        )}

        {activeScreen === 'notifications' && (
          <NotificationsScreen
            settings={reminders.settings}
            permission={reminders.permission}
            reminders={reminders.scheduledReminders}
            onUpdateSettings={reminders.updateSettings}
            onRequestPermission={reminders.requestPermission}
            onSendTestAlert={reminders.sendTestAlert}
            onSnooze={reminders.snoozeReminder}
            onDismiss={reminders.dismissReminder}
            onComplete={reminders.completeFromReminder}
          />
        )}

        {activeScreen === 'analytics' && <AnalyticsScreen tasks={taskStore.tasks} />}

        {activeScreen === 'auth' && (
          <AuthScreen
            submitting={auth.submitting}
            error={auth.error}
            onClearError={auth.clearError}
            onLogin={auth.login}
            onRegister={auth.register}
            onContinueAsGuest={auth.continueAsGuest}
            onSuccess={() => handleNavigate('dashboard')}
          />
        )}

        {activeScreen === 'profile' && (
          <ProfileScreen
            user={auth.user}
            isAuthenticated={auth.isAuthenticated}
            submitting={auth.submitting}
            error={auth.error}
            onUpdateProfile={auth.updateProfile}
            onLogout={auth.logout}
            onNavigate={handleNavigate}
          />
        )}

        {activeScreen === 'settings' && (
          <SettingsScreen
            userId={auth.activeUserId}
            tasks={taskStore.tasks}
            theme={theme}
            language={language}
            voiceReplyEnabled={voiceReplyEnabled}
            onChangeTheme={setTheme}
            onChangeLanguage={setLanguage}
            onToggleVoiceReply={toggleVoiceReply}
            onReloadTasks={taskStore.reloadTasks}
            onReplaySplash={() => setActiveScreen('splash')}
            onReplayOnboarding={() => {
              resetOnboarding();
              setActiveScreen('onboarding');
            }}
          />
        )}
      </AppShell>

      <TaskModal
        open={modalOpen}
        initialTask={editingTask}
        initialRule={editingTask ? taskStore.getRuleForTask(editingTask.id) : null}
        defaultDate={modalDefaultDate}
        defaultCategory={modalDefaultCategory}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveTask}
      />

      <ActiveAlertBanner
        alert={reminders.activeAlert}
        onDismiss={reminders.dismissReminder}
        onSnooze={reminders.snoozeReminder}
        onComplete={reminders.completeFromReminder}
      />

      {!isOnline && (
        <div className="fixed bottom-20 lg:bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white shadow-lg">
          <WifiOff className="h-3.5 w-3.5" />
          <span>Offline — local tasks stay available</span>
        </div>
      )}
    </>
  );
}
