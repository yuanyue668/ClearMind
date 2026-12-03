export type QuadrantType = 'UNASSIGNED' | 'Q1' | 'Q2' | 'Q3' | 'Q4';

export type TaskStatus =
  | 'ACTIVE'      // 活跃待办
  | 'DONE_2MIN'   // 2分钟快做已完成
  | 'DELEGATED'   // 已委派/等待他人
  | 'DROPPED'     // 已砍掉/搁置（Q4）
  | 'COMPLETED';  // 专注完成

export type SlotRole = 'CORE_BLOCKER' | 'SECONDARY_1' | 'SECONDARY_2' | null;

export type WindowMode = 'STANDARD' | 'QUADRANT_WIDGET' | 'FOCUS_MINI_BAR';

export type FunnelStage = 1 | 2 | 3 | 4;

export type AppView = 'FUNNEL' | 'GLOBAL_QUADRANT';

export type ThemeMode = 'dark' | 'light';

export type CloseBehavior = 'QUIT' | 'HIDE_TO_TRAY';

export interface TaskItem {
  id: string;
  title: string;
  quadrant: QuadrantType;
  status: TaskStatus;
  slotRole?: SlotRole;
  firstPhysicalAction?: string; // 阶段四拆解的第一个具体物理动作
  createdAt: number;
  completedAt?: number;
}

export interface DistractionNote {
  id: string;
  content: string;
  createdAt: number;
  processed: boolean;
}

export interface FocusSessionRecord {
  id: string;
  taskId: string;
  taskTitle: string;
  physicalAction: string;
  durationSeconds: number;
  completedAt: number;
}

export interface PersistedClearMindState {
  tasks: TaskItem[];
  distractions: DistractionNote[];
  focusHistory: FocusSessionRecord[];
  activeView: AppView;
  funnelStage: FunnelStage;
  windowMode: WindowMode;
  activeFocusTaskId: string | null;
  theme: ThemeMode;
  summonShortcut: string;
  widgetOpacity: number;
  alwaysOnTop: boolean;
  focusDurationMinutes: number;
  closeBehavior: CloseBehavior;
}
