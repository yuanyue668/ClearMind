import type { CloseBehavior, PersistedClearMindState, TaskItem } from '../types/task';

export const STORAGE_KEY = 'clearmind_desktop_state_v1';

export function normalizeCloseBehavior(value: unknown): CloseBehavior {
  return value === 'QUIT' ? 'QUIT' : 'HIDE_TO_TRAY';
}

export function buildSeedTasks(baseTime: number = Date.now()): TaskItem[] {
  return [
    // Unassigned tasks waiting in Brain Dump / Quadrant sorting bar
    {
      id: 'seed_unassigned_1',
      title: '写出 Q4 项目方案的初稿框架',
      quadrant: 'UNASSIGNED',
      status: 'ACTIVE',
      slotRole: null,
      createdAt: baseTime - 900_000,
    },
    {
      id: 'seed_unassigned_2',
      title: '给设计团队同步首页交互评审意见',
      quadrant: 'UNASSIGNED',
      status: 'ACTIVE',
      slotRole: null,
      createdAt: baseTime - 840_000,
    },
    {
      id: 'seed_unassigned_3',
      title: '清理桌面下载文件夹中的历史截图',
      quadrant: 'UNASSIGNED',
      status: 'ACTIVE',
      slotRole: null,
      createdAt: baseTime - 780_000,
    },
    // Q1: Urgent & Important
    {
      id: 'seed_q1_1',
      title: '修复线上支付接口报错',
      quadrant: 'Q1',
      status: 'ACTIVE',
      slotRole: 'CORE_BLOCKER',
      firstPhysicalAction: '打开支付网关日志定位报错行',
      createdAt: baseTime - 700_000,
    },
    {
      id: 'seed_q1_2',
      title: '确认明早客户汇报 PPT',
      quadrant: 'Q1',
      status: 'ACTIVE',
      slotRole: 'SECONDARY_1',
      createdAt: baseTime - 640_000,
    },
    // Q2: Important & Not Urgent
    {
      id: 'seed_q2_1',
      title: '梳理下季度团队 OKR 草案',
      quadrant: 'Q2',
      status: 'ACTIVE',
      slotRole: null,
      createdAt: baseTime - 580_000,
    },
    {
      id: 'seed_q2_2',
      title: '学习 Tauri 窗口置顶 API',
      quadrant: 'Q2',
      status: 'ACTIVE',
      slotRole: null,
      createdAt: baseTime - 520_000,
    },
    // Q3: Urgent & Not Important
    {
      id: 'seed_q3_1',
      title: '回复行政快递确认',
      quadrant: 'Q3',
      status: 'ACTIVE',
      slotRole: null,
      createdAt: baseTime - 460_000,
    },
    {
      id: 'seed_q3_2',
      title: '转发报销邮件给财务',
      quadrant: 'Q3',
      status: 'ACTIVE',
      slotRole: null,
      createdAt: baseTime - 400_000,
    },
    // Q4: Neither Urgent nor Important (Auto-dropped)
    {
      id: 'seed_q4_1',
      title: '刷行业八卦新闻',
      quadrant: 'Q4',
      status: 'DROPPED',
      slotRole: null,
      createdAt: baseTime - 340_000,
    },
    {
      id: 'seed_q4_2',
      title: '整理去年旧照片',
      quadrant: 'Q4',
      status: 'DROPPED',
      slotRole: null,
      createdAt: baseTime - 280_000,
    },
  ];
}

export function getInitialPersistedState(): PersistedClearMindState {
  return {
    tasks: buildSeedTasks(),
    distractions: [],
    focusHistory: [],
    activeView: 'FUNNEL',
    funnelStage: 1,
    windowMode: 'STANDARD',
    activeFocusTaskId: 'seed_q1_1',
    theme: 'dark',
    summonShortcut: 'Alt+Space',
    widgetOpacity: 0.94,
    alwaysOnTop: true,
    focusDurationMinutes: 25,
    closeBehavior: 'HIDE_TO_TRAY',
  };
}

export function loadPersistedState(): PersistedClearMindState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return getInitialPersistedState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return getInitialPersistedState();
    }
    const parsed = JSON.parse(raw) as Partial<PersistedClearMindState>;
    const fallback = getInitialPersistedState();
    return {
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : fallback.tasks,
      distractions: Array.isArray(parsed.distractions)
        ? parsed.distractions
        : fallback.distractions,
      focusHistory: Array.isArray(parsed.focusHistory)
        ? parsed.focusHistory
        : fallback.focusHistory,
      activeView:
        parsed.activeView === 'GLOBAL_QUADRANT' ? 'GLOBAL_QUADRANT' : 'FUNNEL',
      funnelStage:
        parsed.funnelStage && [1, 2, 3, 4].includes(parsed.funnelStage)
          ? parsed.funnelStage
          : 1,
      windowMode:
        parsed.windowMode &&
        ['STANDARD', 'QUADRANT_WIDGET', 'FOCUS_MINI_BAR'].includes(
          parsed.windowMode
        )
          ? parsed.windowMode
          : 'STANDARD',
      activeFocusTaskId:
        typeof parsed.activeFocusTaskId === 'string'
          ? parsed.activeFocusTaskId
          : null,
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      summonShortcut:
        typeof parsed.summonShortcut === 'string' && parsed.summonShortcut
          ? parsed.summonShortcut
          : 'Alt+Space',
      widgetOpacity:
        typeof parsed.widgetOpacity === 'number' &&
        parsed.widgetOpacity >= 0.7 &&
        parsed.widgetOpacity <= 1
          ? parsed.widgetOpacity
          : 0.94,
      alwaysOnTop:
        typeof parsed.alwaysOnTop === 'boolean' ? parsed.alwaysOnTop : true,
      focusDurationMinutes:
        typeof parsed.focusDurationMinutes === 'number' &&
        parsed.focusDurationMinutes >= 5 &&
        parsed.focusDurationMinutes <= 60
          ? parsed.focusDurationMinutes
          : 25,
      closeBehavior: normalizeCloseBehavior(parsed.closeBehavior),
    };
  } catch {
    return getInitialPersistedState();
  }
}

export function savePersistedState(state: PersistedClearMindState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
