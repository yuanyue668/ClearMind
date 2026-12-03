import { create } from 'zustand';
import type {
  AppView,
  CloseBehavior,
  DistractionNote,
  FocusSessionRecord,
  FunnelStage,
  PersistedClearMindState,
  QuadrantType,
  SlotRole,
  TaskItem,
  ThemeMode,
  WindowMode,
} from '../types/task';
import {
  assignTaskToNextSecondarySlot,
  assignTaskToSlot,
  classifyTaskQuadrant,
  clearTaskSlot,
  createTask,
  moveTaskInList,
  resolveNextLockedTask,
  resolvePrimaryFocusTask,
} from '../utils/funnelRules';
import {
  getInitialPersistedState,
  loadPersistedState,
  savePersistedState,
} from '../utils/storage';

interface TaskStoreState extends PersistedClearMindState {
  // Ephemeral runtime UI states
  isWindowHidden: boolean;
  isAppExited: boolean;
  twoMinuteTaskId: string | null;
  isFocusRunning: boolean;
  focusRemainingSeconds: number;
  isPhysicalPromptOpen: boolean;
  isReviewModalOpen: boolean;
  isSettingsOpen: boolean;

  // Task CRUD & funnel actions
  addTask: (title: string, quadrant?: QuadrantType) => TaskItem | null;
  deleteTask: (taskId: string) => void;
  classifyTask: (taskId: string, quadrant: QuadrantType) => void;
  moveTask: (activeId: string, targetQuadrant: QuadrantType, overId?: string) => void;
  markTaskDone2Min: (taskId: string) => void;
  markTaskDelegated: (taskId: string) => void;
  toggleTaskCompleted: (taskId: string) => void;
  restoreTaskActive: (taskId: string) => void;

  // Stage 3: 1+2 Lock-in
  assignSlot: (taskId: string, role: Exclude<SlotRole, null>) => void;
  assignNextSecondary: (taskId: string) => void;
  removeSlot: (taskId: string) => void;
  enterFocusFromLockIn: () => void;

  // Stage 4: Focus & Anti-Distraction
  startImmediateFocus: (taskId: string) => void;
  setPhysicalActionAndStart: (taskId: string, action: string) => void;
  setFocusRunning: (running: boolean) => void;
  tickFocusTimer: () => void;
  resetFocusTimer: () => void;
  completeCurrentFocusAction: (nextActionText?: string, switchToNextTask?: boolean) => void;
  openPhysicalPrompt: (open: boolean) => void;
  openReviewModal: (open: boolean) => void;

  // Distractions
  addDistraction: (content: string) => void;
  triageDistractionToQuadrant: (noteId: string, quadrant: Exclude<QuadrantType, 'UNASSIGNED'>) => void;
  dismissDistraction: (noteId: string) => void;

  // 2-Minute overlay
  openTwoMinuteTimer: (taskId: string | null) => void;

  // Navigation & Window Modes
  setActiveView: (view: AppView) => void;
  toggleActiveView: () => void;
  setFunnelStage: (stage: FunnelStage) => void;
  setWindowMode: (mode: WindowMode) => void;
  toggleWindowHidden: () => void;
  setWindowHidden: (hidden: boolean) => void;
  setAppExited: (exited: boolean) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setSummonShortcut: (shortcut: string) => void;
  setWidgetOpacity: (opacity: number) => void;
  setAlwaysOnTop: (pinned: boolean) => void;
  setFocusDurationMinutes: (minutes: number) => void;
  setCloseBehavior: (behavior: CloseBehavior) => void;
  setSettingsOpen: (open: boolean) => void;

  // Data management
  clearAllTasks: () => void;
  resetDemoData: () => void;
}

function extractPersisted(state: TaskStoreState): PersistedClearMindState {
  return {
    tasks: state.tasks,
    distractions: state.distractions,
    focusHistory: state.focusHistory,
    activeView: state.activeView,
    funnelStage: state.funnelStage,
    windowMode: state.windowMode,
    activeFocusTaskId: state.activeFocusTaskId,
    theme: state.theme,
    summonShortcut: state.summonShortcut,
    widgetOpacity: state.widgetOpacity,
    alwaysOnTop: state.alwaysOnTop,
    focusDurationMinutes: state.focusDurationMinutes,
    closeBehavior: state.closeBehavior,
  };
}

const initial = loadPersistedState();

export const useTaskStore = create<TaskStoreState>((set, get) => {
  const persist = () => savePersistedState(extractPersisted(get()));

  return {
    ...initial,
    isWindowHidden: false,
    isAppExited: false,
    twoMinuteTaskId: null,
    isFocusRunning: false,
    focusRemainingSeconds: initial.focusDurationMinutes * 60,
    isPhysicalPromptOpen: false,
    isReviewModalOpen: false,
    isSettingsOpen: false,

    addTask: (title, quadrant = 'UNASSIGNED') => {
      const trimmed = title.trim();
      if (!trimmed) return null;
      const item = createTask(trimmed, quadrant);
      set((state) => ({
        tasks: [item, ...state.tasks],
      }));
      persist();
      return item;
    },

    deleteTask: (taskId) => {
      set((state) => ({
        tasks: state.tasks.filter((t) => t.id !== taskId),
        activeFocusTaskId:
          state.activeFocusTaskId === taskId ? null : state.activeFocusTaskId,
      }));
      persist();
    },

    classifyTask: (taskId, quadrant) => {
      set((state) => ({
        tasks: classifyTaskQuadrant(state.tasks, taskId, quadrant),
      }));
      persist();
    },

    moveTask: (activeId, targetQuadrant, overId) => {
      set((state) => ({
        tasks: moveTaskInList(state.tasks, activeId, targetQuadrant, overId),
      }));
      persist();
    },

    markTaskDone2Min: (taskId) => {
      set((state) => ({
        tasks: state.tasks.map((t) =>
          t.id === taskId
            ? { ...t, status: 'DONE_2MIN', completedAt: Date.now(), slotRole: null }
            : t
        ),
        twoMinuteTaskId:
          state.twoMinuteTaskId === taskId ? null : state.twoMinuteTaskId,
      }));
      persist();
    },

    markTaskDelegated: (taskId) => {
      set((state) => ({
        tasks: state.tasks.map((t) =>
          t.id === taskId
            ? { ...t, status: 'DELEGATED', slotRole: null }
            : t
        ),
      }));
      persist();
    },

    toggleTaskCompleted: (taskId) => {
      set((state) => ({
        tasks: state.tasks.map((t) => {
          if (t.id !== taskId) return t;
          const isDone = t.status === 'COMPLETED' || t.status === 'DONE_2MIN';
          return {
            ...t,
            status: isDone ? 'ACTIVE' : 'COMPLETED',
            completedAt: isDone ? undefined : Date.now(),
          };
        }),
      }));
      persist();
    },

    restoreTaskActive: (taskId) => {
      set((state) => ({
        tasks: state.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status: 'ACTIVE',
                quadrant: t.quadrant === 'Q4' ? 'Q2' : t.quadrant,
                completedAt: undefined,
              }
            : t
        ),
      }));
      persist();
    },

    assignSlot: (taskId, role) => {
      set((state) => ({
        tasks: assignTaskToSlot(state.tasks, taskId, role),
      }));
      persist();
    },

    assignNextSecondary: (taskId) => {
      set((state) => ({
        tasks: assignTaskToNextSecondarySlot(state.tasks, taskId),
      }));
      persist();
    },

    removeSlot: (taskId) => {
      set((state) => ({
        tasks: clearTaskSlot(state.tasks, taskId),
      }));
      persist();
    },

    enterFocusFromLockIn: () => {
      const state = get();
      const primary = resolvePrimaryFocusTask(state.tasks);
      set({
        activeView: 'FUNNEL',
        funnelStage: 4,
        activeFocusTaskId: primary?.id ?? null,
        isPhysicalPromptOpen: Boolean(primary),
        isFocusRunning: false,
        focusRemainingSeconds: state.focusDurationMinutes * 60,
        windowMode: 'STANDARD',
      });
      persist();
    },

    startImmediateFocus: (taskId) => {
      const state = get();
      const target = state.tasks.find((t) => t.id === taskId);
      if (!target) return;
      // Ensure it is ACTIVE and promoted to CORE_BLOCKER if Q1/Q2
      let nextTasks = state.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: 'ACTIVE' as const,
              quadrant:
                t.quadrant === 'UNASSIGNED' || t.quadrant === 'Q4'
                  ? ('Q1' as const)
                  : t.quadrant,
            }
          : t
      );
      if (
        nextTasks.find((t) => t.id === taskId)?.quadrant === 'Q1' ||
        nextTasks.find((t) => t.id === taskId)?.quadrant === 'Q2'
      ) {
        nextTasks = assignTaskToSlot(nextTasks, taskId, 'CORE_BLOCKER');
      }
      set({
        tasks: nextTasks,
        activeView: 'FUNNEL',
        funnelStage: 4,
        activeFocusTaskId: taskId,
        isPhysicalPromptOpen: true,
        isFocusRunning: false,
        focusRemainingSeconds: state.focusDurationMinutes * 60,
        windowMode: 'STANDARD',
      });
      persist();
    },

    setPhysicalActionAndStart: (taskId, action) => {
      const cleanAction = action.trim();
      if (!cleanAction) return;
      set((state) => ({
        tasks: state.tasks.map((t) =>
          t.id === taskId ? { ...t, firstPhysicalAction: cleanAction } : t
        ),
        activeFocusTaskId: taskId,
        isPhysicalPromptOpen: false,
        isFocusRunning: true,
        focusRemainingSeconds: state.focusDurationMinutes * 60,
      }));
      persist();
    },

    setFocusRunning: (running) => set({ isFocusRunning: running }),

    tickFocusTimer: () => {
      const state = get();
      if (!state.isFocusRunning) return;
      if (state.focusRemainingSeconds <= 1) {
        const currentTask = state.tasks.find(
          (t) => t.id === state.activeFocusTaskId
        );
        const record: FocusSessionRecord | null = currentTask
          ? {
              id: `session_${Date.now()}`,
              taskId: currentTask.id,
              taskTitle: currentTask.title,
              physicalAction:
                currentTask.firstPhysicalAction || currentTask.title,
              durationSeconds: state.focusDurationMinutes * 60,
              completedAt: Date.now(),
            }
          : null;
        set({
          focusRemainingSeconds: 0,
          isFocusRunning: false,
          isReviewModalOpen: true,
          focusHistory: record
            ? [record, ...state.focusHistory]
            : state.focusHistory,
        });
        persist();
      } else {
        set({ focusRemainingSeconds: state.focusRemainingSeconds - 1 });
      }
    },

    resetFocusTimer: () => {
      const mins = get().focusDurationMinutes;
      set({
        isFocusRunning: false,
        focusRemainingSeconds: mins * 60,
      });
    },

    completeCurrentFocusAction: (nextActionText, switchToNextTask = false) => {
      const state = get();
      const current = state.tasks.find(
        (t) => t.id === state.activeFocusTaskId
      );
      if (!current) return;

      const elapsed =
        state.focusDurationMinutes * 60 - state.focusRemainingSeconds;
      const record: FocusSessionRecord = {
        id: `session_${Date.now()}`,
        taskId: current.id,
        taskTitle: current.title,
        physicalAction: current.firstPhysicalAction || current.title,
        durationSeconds: Math.max(60, elapsed),
        completedAt: Date.now(),
      };

      if (switchToNextTask) {
        const nextTask = resolveNextLockedTask(state.tasks, current.id);
        set({
          tasks: state.tasks.map((t) =>
            t.id === current.id
              ? { ...t, status: 'COMPLETED', completedAt: Date.now() }
              : t
          ),
          focusHistory: [record, ...state.focusHistory],
          activeFocusTaskId: nextTask?.id ?? null,
          isPhysicalPromptOpen: Boolean(nextTask),
          isFocusRunning: false,
          isReviewModalOpen: !nextTask,
          windowMode: nextTask ? state.windowMode : 'STANDARD',
        });
        persist();
        return;
      }

      if (nextActionText && nextActionText.trim()) {
        set({
          tasks: state.tasks.map((t) =>
            t.id === current.id
              ? { ...t, firstPhysicalAction: nextActionText.trim() }
              : t
          ),
          focusHistory: [record, ...state.focusHistory],
          isFocusRunning: true,
        });
        persist();
      }
    },

    openPhysicalPrompt: (open) => set({ isPhysicalPromptOpen: open }),
    openReviewModal: (open) => set({ isReviewModalOpen: open }),

    addDistraction: (content) => {
      const trimmed = content.trim();
      if (!trimmed) return;
      const note: DistractionNote = {
        id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        content: trimmed,
        createdAt: Date.now(),
        processed: false,
      };
      set((state) => ({
        distractions: [note, ...state.distractions],
      }));
      persist();
    },

    triageDistractionToQuadrant: (noteId, quadrant) => {
      const state = get();
      const note = state.distractions.find((d) => d.id === noteId);
      if (!note) return;
      const newTask = createTask(note.content, quadrant);
      set({
        tasks: [newTask, ...state.tasks],
        distractions: state.distractions.map((d) =>
          d.id === noteId ? { ...d, processed: true } : d
        ),
      });
      persist();
    },

    dismissDistraction: (noteId) => {
      set((state) => ({
        distractions: state.distractions.map((d) =>
          d.id === noteId ? { ...d, processed: true } : d
        ),
      }));
      persist();
    },

    openTwoMinuteTimer: (taskId) => set({ twoMinuteTaskId: taskId }),

    setActiveView: (view) => {
      set({ activeView: view });
      persist();
    },

    toggleActiveView: () => {
      set((state) => ({
        activeView:
          state.activeView === 'FUNNEL' ? 'GLOBAL_QUADRANT' : 'FUNNEL',
      }));
      persist();
    },

    setFunnelStage: (stage) => {
      const state = get();
      if (stage === 4) {
        const primary =
          state.tasks.find(
            (t) => t.id === state.activeFocusTaskId && t.status === 'ACTIVE'
          ) ?? resolvePrimaryFocusTask(state.tasks);
        set({
          activeView: 'FUNNEL',
          funnelStage: 4,
          activeFocusTaskId: primary?.id ?? null,
          isPhysicalPromptOpen: Boolean(primary && !primary.firstPhysicalAction),
        });
      } else {
        set({
          activeView: 'FUNNEL',
          funnelStage: stage,
          windowMode:
            state.windowMode === 'FOCUS_MINI_BAR'
              ? 'STANDARD'
              : state.windowMode,
        });
      }
      persist();
    },

    setWindowMode: (mode) => {
      const state = get();
      if (mode === 'FOCUS_MINI_BAR') {
        const primary =
          state.tasks.find(
            (t) => t.id === state.activeFocusTaskId && t.status === 'ACTIVE'
          ) ?? resolvePrimaryFocusTask(state.tasks);
        set({
          windowMode: mode,
          activeView: 'FUNNEL',
          funnelStage: 4,
          activeFocusTaskId: primary?.id ?? null,
        });
      } else {
        set({ windowMode: mode });
      }
      persist();
    },

    toggleWindowHidden: () =>
      set((state) => ({
        isWindowHidden: !state.isWindowHidden,
        isAppExited: false,
      })),

    setWindowHidden: (hidden) =>
      set({
        isWindowHidden: hidden,
        isAppExited: false,
      }),

    setAppExited: (exited) =>
      set({
        isAppExited: exited,
        isWindowHidden: false,
        isFocusRunning: exited ? false : get().isFocusRunning,
      }),

    setTheme: (theme) => {
      set({ theme });
      persist();
    },

    toggleTheme: () => {
      set((state) => ({
        theme: state.theme === 'dark' ? 'light' : 'dark',
      }));
      persist();
    },

    setSummonShortcut: (shortcut) => {
      set({ summonShortcut: shortcut });
      persist();
    },

    setWidgetOpacity: (opacity) => {
      const clamped = Math.min(1, Math.max(0.7, Number(opacity.toFixed(2))));
      set({ widgetOpacity: clamped });
      persist();
    },

    setAlwaysOnTop: (pinned) => {
      set({ alwaysOnTop: pinned });
      persist();
    },

    setFocusDurationMinutes: (minutes) => {
      const clamped = Math.min(60, Math.max(5, Math.round(minutes)));
      set((state) => ({
        focusDurationMinutes: clamped,
        focusRemainingSeconds: state.isFocusRunning
          ? state.focusRemainingSeconds
          : clamped * 60,
      }));
      persist();
    },

    setCloseBehavior: (behavior) => {
      set({ closeBehavior: behavior });
      persist();
    },

    setSettingsOpen: (open) => set({ isSettingsOpen: open }),

    clearAllTasks: () => {
      set({
        tasks: [],
        distractions: [],
        activeFocusTaskId: null,
        isFocusRunning: false,
      });
      persist();
    },

    resetDemoData: () => {
      const fresh = getInitialPersistedState();
      set({
        ...fresh,
        isWindowHidden: false,
        isAppExited: false,
        twoMinuteTaskId: null,
        isFocusRunning: false,
        focusRemainingSeconds: fresh.focusDurationMinutes * 60,
        isPhysicalPromptOpen: false,
        isReviewModalOpen: false,
      });
      persist();
    },
  };
});
