import type { QuadrantType, SlotRole, TaskItem, TaskStatus } from '../types/task';

export const QUADRANT_META: Record<
  Exclude<QuadrantType, 'UNASSIGNED'>,
  {
    key: Exclude<QuadrantType, 'UNASSIGNED'>;
    shortcut: '1' | '2' | '3' | '4';
    label: string;
    shortTitle: string;
    subtitle: string;
    strategy: string;
    colorHex: string;
  }
> = {
  Q1: {
    key: 'Q1',
    shortcut: '1',
    label: 'Q1 · 重要且紧急',
    shortTitle: '重要且紧急',
    subtitle: '立即处理 · 核心卡点候选',
    strategy: '必须亲自优先处理，优先进入 1+2 候选前列',
    colorHex: '#EF4444',
  },
  Q2: {
    key: 'Q2',
    shortcut: '2',
    label: 'Q2 · 重要不紧急',
    shortTitle: '重要不紧急',
    subtitle: '规划推进 · 长期价值池',
    strategy: '进入 1+2 次要候选或排入日程计划',
    colorHex: '#3B82F6',
  },
  Q3: {
    key: 'Q3',
    shortcut: '3',
    label: 'Q3 · 不重要但紧急',
    shortTitle: '不重要但紧急',
    subtitle: '2分钟快做 / 委派他人',
    strategy: '2分钟内直接解决划掉，或标记委派折叠',
    colorHex: '#F59E0B',
  },
  Q4: {
    key: 'Q4',
    shortcut: '4',
    label: 'Q4 · 不重要不紧急',
    shortTitle: '不重要不紧急',
    subtitle: '直接砍掉 / 以后再说',
    strategy: '触发减负划除，自动归档不进入后续流程',
    colorHex: '#6B7280',
  },
};

export function createTask(
  title: string,
  quadrant: QuadrantType = 'UNASSIGNED',
  now: number = Date.now(),
  id?: string
): TaskItem {
  const cleanTitle = title.trim();
  const status: TaskStatus = quadrant === 'Q4' ? 'DROPPED' : 'ACTIVE';
  return {
    id: id ?? `task_${now}_${Math.random().toString(36).slice(2, 7)}`,
    title: cleanTitle,
    quadrant,
    status,
    slotRole: null,
    createdAt: now,
  };
}

/**
 * Classifies a task into a quadrant applying the 3-Cut Filter rules:
 * - Moving into Q4 automatically marks status as DROPPED and clears slotRole.
 * - Moving into Q3 clears any 1+2 slotRole and restores ACTIVE if previously DROPPED.
 * - Moving into Q1/Q2 restores ACTIVE if previously DROPPED.
 */
export function classifyTaskQuadrant(
  tasks: TaskItem[],
  taskId: string,
  targetQuadrant: QuadrantType
): TaskItem[] {
  return tasks.map((task) => {
    if (task.id !== taskId) return task;
    if (targetQuadrant === 'Q4') {
      return {
        ...task,
        quadrant: 'Q4',
        status: 'DROPPED',
        slotRole: null,
      };
    }
    const nextStatus: TaskStatus =
      task.status === 'DROPPED' ? 'ACTIVE' : task.status;
    const nextSlot: SlotRole =
      targetQuadrant === 'Q1' || targetQuadrant === 'Q2'
        ? task.slotRole ?? null
        : null;
    return {
      ...task,
      quadrant: targetQuadrant,
      status: nextStatus,
      slotRole: nextSlot,
    };
  });
}

/**
 * Extracts active Q1 and Q2 tasks for Stage 3 (1+2 Lock-in),
 * sorting Q1 tasks strictly before Q2 tasks.
 */
export function getLockInCandidates(tasks: TaskItem[]): TaskItem[] {
  return tasks
    .filter(
      (t) =>
        (t.quadrant === 'Q1' || t.quadrant === 'Q2') &&
        t.status === 'ACTIVE'
    )
    .sort((a, b) => {
      if (a.quadrant !== b.quadrant) {
        return a.quadrant === 'Q1' ? -1 : 1;
      }
      return a.createdAt - b.createdAt;
    });
}

/**
 * Assigns a task into one of the three strict 1+2 slots (CORE_BLOCKER, SECONDARY_1, SECONDARY_2).
 * Ensures uniqueness: any task previously occupying that slot is vacated, and the target task
 * moves from any other slot into the requested slot.
 */
export function assignTaskToSlot(
  tasks: TaskItem[],
  taskId: string,
  role: Exclude<SlotRole, null>
): TaskItem[] {
  const target = tasks.find((t) => t.id === taskId);
  if (!target || target.status !== 'ACTIVE') return tasks;
  if (target.quadrant !== 'Q1' && target.quadrant !== 'Q2') return tasks;

  return tasks.map((task) => {
    if (task.id === taskId) {
      return { ...task, slotRole: role };
    }
    if (task.slotRole === role) {
      return { ...task, slotRole: null };
    }
    return task;
  });
}

/**
 * Convenience helper to assign a task into the first open Secondary slot (SECONDARY_1 then SECONDARY_2).
 * If both are full, replaces SECONDARY_2.
 */
export function assignTaskToNextSecondarySlot(
  tasks: TaskItem[],
  taskId: string
): TaskItem[] {
  const hasSecondary1 = tasks.some(
    (t) => t.slotRole === 'SECONDARY_1' && t.id !== taskId && t.status === 'ACTIVE'
  );
  const role: Exclude<SlotRole, null> = hasSecondary1
    ? 'SECONDARY_2'
    : 'SECONDARY_1';
  return assignTaskToSlot(tasks, taskId, role);
}

/**
 * Removes a task from its 1+2 slot.
 */
export function clearTaskSlot(tasks: TaskItem[], taskId: string): TaskItem[] {
  return tasks.map((t) => (t.id === taskId ? { ...t, slotRole: null } : t));
}

/**
 * Reorders tasks inside or across quadrants cleanly.
 */
export function moveTaskInList(
  tasks: TaskItem[],
  activeId: string,
  targetQuadrant: QuadrantType,
  overId?: string
): TaskItem[] {
  const updated = classifyTaskQuadrant(tasks, activeId, targetQuadrant);
  if (!overId || activeId === overId) return updated;

  const activeIndex = updated.findIndex((t) => t.id === activeId);
  const overIndex = updated.findIndex((t) => t.id === overId);
  if (activeIndex === -1 || overIndex === -1) return updated;

  const copy = [...updated];
  const [moved] = copy.splice(activeIndex, 1);
  copy.splice(overIndex, 0, moved);
  return copy;
}

/**
 * Picks the primary focus task when entering Stage 4:
 * CORE_BLOCKER -> SECONDARY_1 -> SECONDARY_2 -> first active Q1/Q2 task.
 */
export function resolvePrimaryFocusTask(tasks: TaskItem[]): TaskItem | null {
  const active = tasks.filter((t) => t.status === 'ACTIVE');
  return (
    active.find((t) => t.slotRole === 'CORE_BLOCKER') ??
    active.find((t) => t.slotRole === 'SECONDARY_1') ??
    active.find((t) => t.slotRole === 'SECONDARY_2') ??
    active.find((t) => t.quadrant === 'Q1') ??
    active.find((t) => t.quadrant === 'Q2') ??
    active[0] ??
    null
  );
}

/**
 * Picks the next locked task after finishing the current focus task.
 */
export function resolveNextLockedTask(
  tasks: TaskItem[],
  completedTaskId: string
): TaskItem | null {
  const order: Exclude<SlotRole, null>[] = [
    'CORE_BLOCKER',
    'SECONDARY_1',
    'SECONDARY_2',
  ];
  for (const role of order) {
    const match = tasks.find(
      (t) =>
        t.id !== completedTaskId &&
        t.status === 'ACTIVE' &&
        t.slotRole === role
    );
    if (match) return match;
  }
  return null;
}

/**
 * Formats seconds as MM:SS with zero padding.
 */
export function formatTimerMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
