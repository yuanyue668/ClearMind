import React, { useEffect, useMemo, useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  GripVertical,
  Handshake,
  Plus,
  RotateCcw,
  Target,
  Trash2,
  Zap,
} from 'lucide-react';
import { useTaskStore } from '../store/useTaskStore';
import type { QuadrantType, TaskItem } from '../types/task';
import { QUADRANT_META } from '../utils/funnelRules';

type AssignedQuadrant = Exclude<QuadrantType, 'UNASSIGNED'>;
const QUADRANTS: AssignedQuadrant[] = ['Q1', 'Q2', 'Q3', 'Q4'];

interface QuadrantMatrixProps {
  mode: 'FUNNEL_TRIAGE' | 'GLOBAL_VIEW';
}

interface DraggableTaskRowProps {
  task: TaskItem;
  mode: 'FUNNEL_TRIAGE' | 'GLOBAL_VIEW';
}

const DraggableTaskRow: React.FC<DraggableTaskRowProps> = ({ task, mode }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: task.id,
      data: { quadrant: task.quadrant },
    });

  const openTwoMinuteTimer = useTaskStore((s) => s.openTwoMinuteTimer);
  const markTaskDelegated = useTaskStore((s) => s.markTaskDelegated);
  const toggleTaskCompleted = useTaskStore((s) => s.toggleTaskCompleted);
  const restoreTaskActive = useTaskStore((s) => s.restoreTaskActive);
  const startImmediateFocus = useTaskStore((s) => s.startImmediateFocus);
  const deleteTask = useTaskStore((s) => s.deleteTask);

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
      }
    : undefined;

  const isDropped = task.status === 'DROPPED';
  const isDone2Min = task.status === 'DONE_2MIN';
  const isDelegated = task.status === 'DELEGATED';
  const isCompleted = task.status === 'COMPLETED';
  const isMuted = isDropped || isDone2Min || isDelegated || isCompleted;

  return (
    <motion.li
      ref={setNodeRef}
      style={style}
      layout
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: isDragging ? 0.35 : 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      className={`group flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border transition-colors ${
        isMuted
          ? 'bg-zinc-50/70 dark:bg-zinc-900/35 border-zinc-200/60 dark:border-zinc-800/50'
          : 'bg-white dark:bg-[#161B25] border-zinc-200/80 dark:border-zinc-800/90 hover:border-zinc-300 dark:hover:border-zinc-700'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <button
          type="button"
          {...listeners}
          {...attributes}
          aria-label={`拖拽任务 ${task.title}`}
          className="cursor-grab active:cursor-grabbing text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 shrink-0 p-0.5"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </button>

        {mode === 'GLOBAL_VIEW' && !isDropped && (
          <button
            type="button"
            onClick={() => toggleTaskCompleted(task.id)}
            aria-label={
              isCompleted || isDone2Min
                ? `取消完成 ${task.title}`
                : `勾选完成 ${task.title}`
            }
            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
              isCompleted || isDone2Min
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'border-zinc-300 dark:border-zinc-600 hover:border-blue-500'
            }`}
          >
            {(isCompleted || isDone2Min) && <Check className="w-3 h-3" />}
          </button>
        )}

        <div className="min-w-0 flex-1">
          <span
            className={`block text-xs sm:text-[13px] leading-snug truncate transition-all ${
              isDropped || isDone2Min || isCompleted
                ? 'line-through text-zinc-500 dark:text-zinc-400'
                : isDelegated
                  ? 'text-zinc-500 dark:text-zinc-400'
                  : 'text-zinc-800 dark:text-zinc-100 font-medium'
            }`}
          >
            {task.title}
          </span>
          {(isDropped || isDone2Min || isDelegated || isCompleted) && (
            <span className="block text-[11px] text-zinc-500 dark:text-zinc-500 mt-0.5">
              {isDropped && '已减负划除 · 以后再说'}
              {isDone2Min && '2分钟快做已完成'}
              {isDelegated && '已标记委派 · 等待他人'}
              {isCompleted && '已完成'}
            </span>
          )}
        </div>
      </div>

      {/* Contextual Quadrant Actions */}
      <div className="flex items-center gap-1 shrink-0">
        {task.quadrant === 'Q3' && task.status === 'ACTIVE' && (
          <>
            <button
              type="button"
              onClick={() => openTwoMinuteTimer(task.id)}
              aria-label={`对 ${task.title} 开启2分钟快做`}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md bg-amber-500/12 text-amber-700 dark:text-amber-400 hover:bg-amber-500/20 transition-colors whitespace-nowrap shrink-0"
            >
              <Zap className="w-3 h-3" />
              2m快做
            </button>
            <button
              type="button"
              onClick={() => markTaskDelegated(task.id)}
              aria-label={`将 ${task.title} 标记为委派`}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Handshake className="w-3 h-3" />
              委派
            </button>
          </>
        )}

        {(isDropped || isDelegated || isDone2Min) && (
          <button
            type="button"
            onClick={() => restoreTaskActive(task.id)}
            aria-label={`恢复任务 ${task.title}`}
            className="p-1 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            title="恢复为活跃待办"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        )}

        {mode === 'GLOBAL_VIEW' &&
          task.status === 'ACTIVE' &&
          (task.quadrant === 'Q1' || task.quadrant === 'Q2') && (
            <button
              type="button"
              onClick={() => startImmediateFocus(task.id)}
              aria-label={`立即专注 ${task.title}`}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md bg-blue-500/12 text-blue-600 dark:text-blue-400 hover:bg-blue-500/22 transition-colors whitespace-nowrap shrink-0"
            >
              <Target className="w-3 h-3" />
              立即专注
            </button>
          )}

        <button
          type="button"
          onClick={() => deleteTask(task.id)}
          aria-label={`彻底删除 ${task.title}`}
          className="p-1 rounded-md text-zinc-400 opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-red-500 hover:bg-red-500/10 transition-all"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
    </motion.li>
  );
};

interface QuadrantZoneProps {
  quadrant: AssignedQuadrant;
  items: TaskItem[];
  mode: 'FUNNEL_TRIAGE' | 'GLOBAL_VIEW';
}

const QuadrantZone: React.FC<QuadrantZoneProps> = ({
  quadrant,
  items,
  mode,
}) => {
  const { setNodeRef, isOver } = useDroppable({
    id: quadrant,
  });

  const addTask = useTaskStore((s) => s.addTask);
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');

  const meta = QUADRANT_META[quadrant];
  const activeCount = items.filter((i) => i.status === 'ACTIVE').length;

  const handleInlineAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addTask(newTitle, quadrant);
    setNewTitle('');
    setAdding(false);
  };

  return (
    <section
      ref={setNodeRef}
      data-testid={`quadrant-${quadrant}`}
      aria-label={`${meta.label} 象限`}
      className={`flex flex-col rounded-xl border transition-colors min-h-[205px] max-h-[255px] overflow-hidden ${
        isOver
          ? 'bg-blue-50/70 dark:bg-blue-950/25 border-blue-500/70'
          : 'bg-zinc-50/80 dark:bg-[#11151E] border-zinc-200 dark:border-zinc-800/90'
      }`}
    >
      {/* Quadrant Header */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/70 dark:bg-[#141923]">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: meta.colorHex }}
            aria-hidden="true"
          />
          <h2 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
            {meta.label}
          </h2>
          <span className="text-[11px] text-zinc-400 dark:text-zinc-500 hidden sm:inline truncate">
            · {meta.subtitle}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="font-mono-tabular text-[11px] text-zinc-500 dark:text-zinc-400">
            {quadrant === 'Q4' ? items.length : activeCount}
          </span>
          {mode === 'FUNNEL_TRIAGE' ? (
            <kbd className="px-1.5 py-0.5 text-[10px] font-mono-tabular font-medium rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
              {meta.shortcut}
            </kbd>
          ) : (
            <button
              type="button"
              onClick={() => setAdding((v) => !v)}
              aria-label={`在 ${meta.key} 新增任务`}
              className="p-1 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Inline Add Input in Global View */}
      {adding && (
        <form
          onSubmit={handleInlineAdd}
          className="px-2.5 pt-2 flex items-center gap-1.5"
        >
          <input
            type="text"
            autoFocus
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setAdding(false);
            }}
            placeholder={`新增到 ${meta.key}，按回车确认...`}
            className="flex-1 h-8 px-2.5 text-xs rounded-md bg-white dark:bg-[#0D1017] border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            className="px-2.5 h-8 text-xs font-medium rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 whitespace-nowrap shrink-0"
          >
            添加
          </button>
        </form>
      )}

      {/* Task List */}
      <div className="flex-1 overflow-y-auto p-2.5">
        {items.length === 0 ? (
          <div className="h-full flex items-center justify-center text-center px-3 py-6">
            <p className="text-xs text-zinc-400 dark:text-zinc-600">
              {meta.strategy}
            </p>
          </div>
        ) : (
          <ul className="space-y-1.5">
            <AnimatePresence initial={false}>
              {items.map((task) => (
                <DraggableTaskRow key={task.id} task={task} mode={mode} />
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </section>
  );
};

export const QuadrantMatrix: React.FC<QuadrantMatrixProps> = ({ mode }) => {
  const tasks = useTaskStore((s) => s.tasks);
  const classifyTask = useTaskStore((s) => s.classifyTask);
  const moveTask = useTaskStore((s) => s.moveTask);
  const setFunnelStage = useTaskStore((s) => s.setFunnelStage);
  const twoMinuteTaskId = useTaskStore((s) => s.twoMinuteTaskId);
  const isSettingsOpen = useTaskStore((s) => s.isSettingsOpen);

  const [draggingId, setDraggingId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  const unassignedTasks = useMemo(
    () => tasks.filter((t) => t.quadrant === 'UNASSIGNED' && t.status === 'ACTIVE'),
    [tasks]
  );
  const currentTriageTask = unassignedTasks[0] ?? null;

  const grouped = useMemo(() => {
    const map: Record<AssignedQuadrant, TaskItem[]> = {
      Q1: [],
      Q2: [],
      Q3: [],
      Q4: [],
    };
    for (const t of tasks) {
      if (t.quadrant !== 'UNASSIGNED') {
        map[t.quadrant].push(t);
      }
    }
    return map;
  }, [tasks]);

  // Rapid 1/2/3/4/Delete Keyboard Flow in Funnel Stage 2
  useEffect(() => {
    if (mode !== 'FUNNEL_TRIAGE') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (twoMinuteTaskId || isSettingsOpen) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (!currentTriageTask) return;

      if (e.key === '1') {
        e.preventDefault();
        classifyTask(currentTriageTask.id, 'Q1');
      } else if (e.key === '2') {
        e.preventDefault();
        classifyTask(currentTriageTask.id, 'Q2');
      } else if (e.key === '3') {
        e.preventDefault();
        classifyTask(currentTriageTask.id, 'Q3');
      } else if (e.key === '4' || e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        classifyTask(currentTriageTask.id, 'Q4');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, currentTriageTask, classifyTask, twoMinuteTaskId, isSettingsOpen]);

  const handleDragStart = (event: DragStartEvent) => {
    setDraggingId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setDraggingId(null);
    const { active, over } = event;
    if (!over) return;
    const overId = String(over.id);
    if (QUADRANTS.includes(overId as AssignedQuadrant)) {
      moveTask(String(active.id), overId as AssignedQuadrant);
    }
  };

  const draggingTask = draggingId
    ? tasks.find((t) => t.id === draggingId) ?? null
    : null;

  const q1q2ActiveCount =
    grouped.Q1.filter((t) => t.status === 'ACTIVE').length +
    grouped.Q2.filter((t) => t.status === 'ACTIVE').length;

  return (
    <div className="flex flex-col h-full">
      {/* Top Unassigned Triage Bar (Funnel Stage 2) or Global Summary */}
      {mode === 'FUNNEL_TRIAGE' ? (
        <div
          data-testid="triage-queue-banner"
          className="mb-4 px-4 py-3 rounded-xl bg-zinc-100/90 dark:bg-[#161B26] border border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3"
        >
          {currentTriageTask ? (
            <>
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap shrink-0">
                  待分拣（剩余{' '}
                  <span className="font-mono-tabular font-semibold text-zinc-900 dark:text-zinc-100">
                    {unassignedTasks.length}
                  </span>{' '}
                  条）
                </span>
                <span className="text-sm font-semibold text-zinc-900 dark:text-white truncate">
                  {currentTriageTask.title}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {QUADRANTS.map((q) => {
                  const meta = QUADRANT_META[q];
                  return (
                    <button
                      key={q}
                      type="button"
                      onClick={() => classifyTask(currentTriageTask.id, q)}
                      aria-label={`分入 ${meta.key} ${meta.shortTitle}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-white dark:bg-[#10141D] border border-zinc-200 dark:border-zinc-700 hover:border-zinc-400 dark:hover:border-zinc-500 text-zinc-800 dark:text-zinc-200 transition-colors whitespace-nowrap shrink-0"
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: meta.colorHex }}
                      />
                      <span className="font-mono-tabular">{meta.shortcut}</span>
                      <span className="hidden md:inline">{meta.key}</span>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between w-full gap-3">
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300">
                全部待分拣任务已归入四象限。可继续跨象限拖拽调整，或处理 Q3 的 2 分钟快做。
              </p>
              <span className="text-xs text-zinc-400 dark:text-zinc-500 font-mono-tabular whitespace-nowrap shrink-0">
                Q1+Q2 活跃 {q1q2ActiveCount} 项
              </span>
            </div>
          )}
        </div>
      ) : (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
              桌面四象限全局视图
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              跨象限拖拽调整优先级，点击各象限 + 直接新增，或点击「立即专注」直入单线程执行
            </p>
          </div>
          {unassignedTasks.length > 0 && (
            <button
              type="button"
              onClick={() => setFunnelStage(2)}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
            >
              还有 {unassignedTasks.length} 条未分拣事项 · 返回分拣台 →
            </button>
          )}
        </div>
      )}

      {/* 2x2 Quadrant Grid with @dnd-kit */}
      <DndContext
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 flex-1">
          {QUADRANTS.map((q) => (
            <QuadrantZone key={q} quadrant={q} items={grouped[q]} mode={mode} />
          ))}
        </div>

        <DragOverlay>
          {draggingTask ? (
            <div className="px-3 py-2 rounded-lg bg-white dark:bg-[#1C2230] border border-blue-500 shadow-xl text-xs font-medium text-zinc-900 dark:text-zinc-100">
              {draggingTask.title}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* Footer Navigation (Funnel Mode) */}
      {mode === 'FUNNEL_TRIAGE' && (
        <div className="mt-4 pt-4 border-t border-zinc-200 dark:border-zinc-800/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setFunnelStage(1)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              返回倾倒
            </button>
            <span className="text-xs text-zinc-500 dark:text-zinc-400 hidden sm:inline">
              提示：Q3 / Q4 将在下一步自动折叠，仅保留 Q1 / Q2 进入今日锁定
            </span>
          </div>

          <button
            type="button"
            onClick={() => setFunnelStage(3)}
            disabled={q1q2ActiveCount === 0}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            <span>折叠 Q3/Q4，锁定今日 1+2</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
