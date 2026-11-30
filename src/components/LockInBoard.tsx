import React, { useMemo, useState } from 'react';
import {
  DndContext,
  DragEndEvent,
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
  Flame,
  GripVertical,
  Pin,
  X,
} from 'lucide-react';
import { useTaskStore } from '../store/useTaskStore';
import type { SlotRole, TaskItem } from '../types/task';
import { getLockInCandidates } from '../utils/funnelRules';

type NonNullSlot = Exclude<SlotRole, null>;

interface SlotConfig {
  role: NonNullSlot;
  title: string;
  hint: string;
  accent: 'red' | 'blue';
}

const SLOTS: SlotConfig[] = [
  {
    role: 'CORE_BLOCKER',
    title: '核心卡点 · 限 1 个',
    hint: '如果不推进它，后面全卡住 / 截止时间最近',
    accent: 'red',
  },
  {
    role: 'SECONDARY_1',
    title: '次要推进 1',
    hint: '今天顺带推进的重要事项',
    accent: 'blue',
  },
  {
    role: 'SECONDARY_2',
    title: '次要推进 2',
    hint: '今天顺带推进的重要事项',
    accent: 'blue',
  },
];

interface BattleSlotProps {
  config: SlotConfig;
  task: TaskItem | null;
  onRemove: (taskId: string) => void;
}

const BattleSlot: React.FC<BattleSlotProps> = ({ config, task, onRemove }) => {
  const { setNodeRef, isOver } = useDroppable({
    id: config.role,
  });

  const isCore = config.accent === 'red';

  return (
    <div
      ref={setNodeRef}
      data-testid={`slot-${config.role}`}
      className={`rounded-xl border px-4 py-3.5 transition-all ${
        isOver
          ? isCore
            ? 'border-red-500 bg-red-500/10'
            : 'border-blue-500 bg-blue-500/10'
          : task
            ? isCore
              ? 'border-red-500/45 bg-red-500/[0.06] dark:bg-red-500/[0.09]'
              : 'border-blue-500/35 bg-blue-500/[0.05] dark:bg-blue-500/[0.08]'
            : 'border-dashed border-zinc-300 dark:border-zinc-700/90 bg-zinc-50/70 dark:bg-[#121620]'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
              isCore
                ? 'text-red-600 dark:text-red-400'
                : 'text-blue-600 dark:text-blue-400'
            }`}
          >
            {isCore ? (
              <Flame className="w-3.5 h-3.5" />
            ) : (
              <Pin className="w-3.5 h-3.5" />
            )}
            {config.title}
          </span>

          {task ? (
            <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-50 truncate">
              {task.title}
            </span>
          ) : (
            <span className="text-xs text-zinc-400 dark:text-zinc-500 truncate">
              空槽位 — 从下方点击选入或拖拽至此 · {config.hint}
            </span>
          )}
        </div>

        {task && (
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono-tabular text-[11px] text-zinc-400 dark:text-zinc-500">
              {task.quadrant}
            </span>
            <button
              type="button"
              onClick={() => onRemove(task.id)}
              aria-label={`从槽位移出 ${task.title}`}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
            >
              <X className="w-3 h-3" />
              移除
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

interface CandidateRowProps {
  task: TaskItem;
  onSetCore: (id: string) => void;
  onSetSecondary: (id: string) => void;
}

const CandidateRow: React.FC<CandidateRowProps> = ({
  task,
  onSetCore,
  onSetSecondary,
}) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: task.id,
    });

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <motion.li
      ref={setNodeRef}
      style={style}
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: isDragging ? 0.4 : 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#151923] border border-zinc-200/90 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors"
    >
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <button
          type="button"
          {...listeners}
          {...attributes}
          aria-label={`拖拽待选任务 ${task.title}`}
          className="cursor-grab active:cursor-grabbing text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 shrink-0"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </button>
        <span
          className={`font-mono-tabular text-[11px] font-semibold shrink-0 ${
            task.quadrant === 'Q1'
              ? 'text-red-600 dark:text-red-400'
              : 'text-blue-600 dark:text-blue-400'
          }`}
        >
          {task.quadrant}
        </span>
        <span className="text-sm text-zinc-800 dark:text-zinc-100 truncate">
          {task.title}
        </span>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => onSetCore(task.id)}
          aria-label={`将 ${task.title} 设为卡点`}
          className="px-2.5 py-1 text-xs font-medium rounded-md bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 transition-colors whitespace-nowrap shrink-0"
        >
          设为卡点
        </button>
        <button
          type="button"
          onClick={() => onSetSecondary(task.id)}
          aria-label={`将 ${task.title} 设为次要推进`}
          className="px-2.5 py-1 text-xs font-medium rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500/20 transition-colors whitespace-nowrap shrink-0"
        >
          设为次要
        </button>
      </div>
    </motion.li>
  );
};

export const LockInBoard: React.FC = () => {
  const tasks = useTaskStore((s) => s.tasks);
  const assignSlot = useTaskStore((s) => s.assignSlot);
  const assignNextSecondary = useTaskStore((s) => s.assignNextSecondary);
  const removeSlot = useTaskStore((s) => s.removeSlot);
  const setFunnelStage = useTaskStore((s) => s.setFunnelStage);
  const enterFocusFromLockIn = useTaskStore((s) => s.enterFocusFromLockIn);

  const [isCollapsing, setIsCollapsing] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const candidates = useMemo(() => getLockInCandidates(tasks), [tasks]);

  const slotMap = useMemo(() => {
    const map: Record<NonNullSlot, TaskItem | null> = {
      CORE_BLOCKER: null,
      SECONDARY_1: null,
      SECONDARY_2: null,
    };
    for (const c of candidates) {
      if (c.slotRole && map[c.slotRole] === null) {
        map[c.slotRole] = c;
      }
    }
    return map;
  }, [candidates]);

  const remainingPool = useMemo(
    () => candidates.filter((c) => !c.slotRole),
    [candidates]
  );

  const lockedCount = Object.values(slotMap).filter(Boolean).length;
  const hiddenQ3Q4Count = tasks.filter(
    (t) => t.quadrant === 'Q3' || t.quadrant === 'Q4'
  ).length;

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const role = String(over.id) as NonNullSlot;
    if (
      role === 'CORE_BLOCKER' ||
      role === 'SECONDARY_1' ||
      role === 'SECONDARY_2'
    ) {
      assignSlot(String(active.id), role);
    }
  };

  const handleConfirmLockIn = () => {
    setIsCollapsing(true);
    window.setTimeout(() => {
      enterFocusFromLockIn();
      setIsCollapsing(false);
    }, 200);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-200 dark:border-zinc-800/80">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            锁定今日 1+2 作战区
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            视线里只留这 3 件事：1 个必须推进的核心卡点 + 2 个次要推进，其余全部折叠收起。
          </p>
        </div>
        <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono-tabular whitespace-nowrap shrink-0">
          已折叠 Q3/Q4 共 {hiddenQ3Q4Count} 项
        </span>
      </div>

      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        {/* Top 3 Hard-Constrained Battle Slots */}
        <div className="mt-5 space-y-2.5">
          {SLOTS.map((slot) => (
            <BattleSlot
              key={slot.role}
              config={slot}
              task={slotMap[slot.role]}
              onRemove={removeSlot}
            />
          ))}
        </div>

        {/* Collapsible Q1/Q2 Candidate Pool */}
        <AnimatePresence>
          {!isCollapsing && (
            <motion.div
              key="candidate-pool"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -12 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="mt-5 flex-1 flex flex-col min-h-[160px]"
            >
              <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 mb-2">
                <span>
                  来自 Q1 / Q2 的待选任务池（Q1 已置顶，确认后将全部折叠隐藏）
                </span>
                <span className="font-mono-tabular">
                  剩余 {remainingPool.length} 项
                </span>
              </div>

              {remainingPool.length === 0 ? (
                <div className="flex-1 flex items-center justify-center rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 py-8 text-xs text-zinc-400 dark:text-zinc-500">
                  {lockedCount > 0
                    ? '所有 Q1 / Q2 候选均已锁定，可直接进入单线程专注。'
                    : '暂无活跃的 Q1 / Q2 任务，请返回四象限分拣台添加或分配。'}
                </div>
              ) : (
                <ul className="space-y-1.5 overflow-y-auto max-h-[205px] pr-1">
                  <AnimatePresence initial={false}>
                    {remainingPool.map((task) => (
                      <CandidateRow
                        key={task.id}
                        task={task}
                        onSetCore={(id) => assignSlot(id, 'CORE_BLOCKER')}
                        onSetSecondary={(id) => assignNextSecondary(id)}
                      />
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </DndContext>

      {/* Footer Actions */}
      <div className="mt-5 pt-4 border-t border-zinc-200 dark:border-zinc-800/80 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setFunnelStage(2)}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          返回四象限分拣
        </button>

        <div className="flex items-center gap-3">
          <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono-tabular">
            已锁定 {lockedCount}/3
          </span>
          <button
            type="button"
            onClick={handleConfirmLockIn}
            disabled={lockedCount === 0 || isCollapsing}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            <span>折叠其余任务，进入专注</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
