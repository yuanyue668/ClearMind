import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  Flame,
  Inbox,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { useTaskStore } from '../store/useTaskStore';
import type { QuadrantType } from '../types/task';
import {
  formatTimerMMSS,
  QUADRANT_META,
  resolveNextLockedTask,
  resolvePrimaryFocusTask,
} from '../utils/funnelRules';

type AssignedQuadrant = Exclude<QuadrantType, 'UNASSIGNED'>;
const QUADRANTS: AssignedQuadrant[] = ['Q1', 'Q2', 'Q3', 'Q4'];

export const FocusTimer: React.FC = () => {
  const tasks = useTaskStore((s) => s.tasks);
  const distractions = useTaskStore((s) => s.distractions);
  const focusHistory = useTaskStore((s) => s.focusHistory);
  const activeFocusTaskId = useTaskStore((s) => s.activeFocusTaskId);
  const isFocusRunning = useTaskStore((s) => s.isFocusRunning);
  const focusRemainingSeconds = useTaskStore((s) => s.focusRemainingSeconds);
  const focusDurationMinutes = useTaskStore((s) => s.focusDurationMinutes);
  const isPhysicalPromptOpen = useTaskStore((s) => s.isPhysicalPromptOpen);
  const isReviewModalOpen = useTaskStore((s) => s.isReviewModalOpen);

  const setPhysicalActionAndStart = useTaskStore(
    (s) => s.setPhysicalActionAndStart
  );
  const setFocusRunning = useTaskStore((s) => s.setFocusRunning);
  const resetFocusTimer = useTaskStore((s) => s.resetFocusTimer);
  const completeCurrentFocusAction = useTaskStore(
    (s) => s.completeCurrentFocusAction
  );
  const openPhysicalPrompt = useTaskStore((s) => s.openPhysicalPrompt);
  const openReviewModal = useTaskStore((s) => s.openReviewModal);
  const addDistraction = useTaskStore((s) => s.addDistraction);
  const triageDistractionToQuadrant = useTaskStore(
    (s) => s.triageDistractionToQuadrant
  );
  const dismissDistraction = useTaskStore((s) => s.dismissDistraction);
  const setWindowMode = useTaskStore((s) => s.setWindowMode);
  const setFunnelStage = useTaskStore((s) => s.setFunnelStage);

  const activeTask =
    tasks.find((t) => t.id === activeFocusTaskId && t.status === 'ACTIVE') ??
    resolvePrimaryFocusTask(tasks);

  const nextLockedTask = activeTask
    ? resolveNextLockedTask(tasks, activeTask.id)
    : null;

  const [physicalDraft, setPhysicalDraft] = useState(
    activeTask?.firstPhysicalAction ?? ''
  );
  const [distractionDraft, setDistractionDraft] = useState('');
  const [distractionSavedToast, setDistractionSavedToast] = useState(false);
  const [isCompleteStepOpen, setIsCompleteStepOpen] = useState(false);
  const [nextStepDraft, setNextStepDraft] = useState('');

  const distractionInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setPhysicalDraft(activeTask?.firstPhysicalAction ?? '');
  }, [activeTask?.id, activeTask?.firstPhysicalAction]);

  // Ctrl + I focuses Anti-Distraction Inbox without interrupting timer; Escape closes modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        distractionInputRef.current?.focus();
        return;
      }
      if (e.key === 'Escape') {
        if (isCompleteStepOpen) setIsCompleteStepOpen(false);
        else if (isReviewModalOpen) openReviewModal(false);
        else if (isPhysicalPromptOpen) openPhysicalPrompt(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isCompleteStepOpen,
    isReviewModalOpen,
    isPhysicalPromptOpen,
    openReviewModal,
    openPhysicalPrompt,
  ]);

  const unprocessedDistractions = distractions.filter((d) => !d.processed);
  const totalSeconds = focusDurationMinutes * 60;
  const progressPct =
    totalSeconds > 0
      ? ((totalSeconds - focusRemainingSeconds) / totalSeconds) * 100
      : 0;

  const handleStartPhysicalAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTask || !physicalDraft.trim()) return;
    setPhysicalActionAndStart(activeTask.id, physicalDraft);
  };

  const handleSaveDistraction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!distractionDraft.trim()) return;
    addDistraction(distractionDraft);
    setDistractionDraft('');
    setDistractionSavedToast(true);
    window.setTimeout(() => setDistractionSavedToast(false), 1800);
  };

  if (!activeTask) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[440px] text-center p-8">
        <CheckCircle2 className="w-10 h-10 text-emerald-500 mb-3" />
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
          今日锁定任务已全部清空
        </h2>
        <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400 max-w-md">
          当前没有待执行的专注任务。你可以查看本次复盘，或返回大脑倾倒开启新一轮循环。
        </p>
        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={() => openReviewModal(true)}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            打开复盘与杂念分拣
          </button>
          <button
            type="button"
            onClick={() => setFunnelStage(1)}
            className="px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-colors"
          >
            回到大脑倾倒
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full min-h-[500px]">
      {/* Top Focus Context Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-200 dark:border-zinc-800/80">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400 whitespace-nowrap shrink-0">
            <Flame className="w-3.5 h-3.5" />
            {activeTask.slotRole === 'CORE_BLOCKER'
              ? '核心卡点'
              : activeTask.slotRole === 'SECONDARY_1'
                ? '次要推进 1'
                : activeTask.slotRole === 'SECONDARY_2'
                  ? '次要推进 2'
                  : '当前专注任务'}
          </span>
          <span className="text-zinc-300 dark:text-zinc-700">/</span>
          <span className="text-sm font-medium text-zinc-700 dark:text-zinc-200 truncate">
            {activeTask.title}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setWindowMode('FOCUS_MINI_BAR')}
            aria-label="收缩为专注迷你置顶条"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            收缩为迷你条
          </button>
          <button
            type="button"
            onClick={() => openReviewModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            结束专注 / 复盘
          </button>
        </div>
      </div>

      {/* Main Single-Thread Execution Stage */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 py-6 items-stretch">
        {/* Left: Sole Physical Action + 25:00 Pomodoro */}
        <div className="lg:col-span-7 flex flex-col justify-center rounded-2xl bg-zinc-50/90 dark:bg-[#131722] border border-zinc-200 dark:border-zinc-800/90 p-6 sm:p-8">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              当前唯一物理动作
            </span>
            <button
              type="button"
              onClick={() => openPhysicalPrompt(true)}
              aria-label="修改当前物理动作"
              className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
            >
              <Edit3 className="w-3 h-3" />
              调整动作
            </button>
          </div>

          <h1
            className="mt-2.5 text-2xl sm:text-[26px] font-semibold tracking-tight text-zinc-900 dark:text-white leading-snug text-balance"
            data-testid="active-physical-action"
          >
            {activeTask.firstPhysicalAction || activeTask.title}
          </h1>

          {/* Big Tabular Pomodoro Clock */}
          <div className="mt-7 flex items-baseline gap-4">
            <span
              className="font-mono-tabular text-6xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50"
              data-testid="focus-countdown"
            >
              {formatTimerMMSS(focusRemainingSeconds)}
            </span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              {isFocusRunning ? '单线程执行中' : '已暂停'}
            </span>
          </div>

          {/* Progress Bar */}
          <div className="mt-5 h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
            <div
              className="h-full bg-blue-500 transition-all duration-300"
              style={{ width: `${Math.min(100, progressPct)}%` }}
            />
          </div>

          {/* Execution Controls */}
          <div className="mt-7 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setFocusRunning(!isFocusRunning)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-700 dark:hover:bg-white transition-colors whitespace-nowrap shrink-0"
            >
              {isFocusRunning ? (
                <>
                  <Pause className="w-4 h-4" />
                  暂停计时
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  继续专注
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setNextStepDraft('');
                setIsCompleteStepOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Check className="w-4 h-4" />
              完成当前动作
            </button>

            <button
              type="button"
              onClick={resetFocusTimer}
              aria-label="重置番茄钟"
              className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              title="重置 25 分钟"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right: Anti-Distraction Inbox (Ctrl + I) */}
        <div className="lg:col-span-5 flex flex-col rounded-2xl bg-white dark:bg-[#11151E] border border-zinc-200 dark:border-zinc-800/90 p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Inbox className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                防乱收集箱
              </h2>
            </div>
            <kbd className="px-1.5 py-0.5 text-[10px] font-mono-tabular rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400">
              Ctrl + I
            </kbd>
          </div>

          <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
            突发念头记下即走，不跳转页面、不打断计时，结束专注后统一分拣。
          </p>

          <form onSubmit={handleSaveDistraction} className="mt-4">
            <label htmlFor="anti-distraction-input" className="sr-only">
              记录突发杂念
            </label>
            <input
              id="anti-distraction-input"
              ref={distractionInputRef}
              type="text"
              value={distractionDraft}
              onChange={(e) => setDistractionDraft(e.target.value)}
              placeholder="脑子里冒出杂念？记下来继续专注..."
              autoComplete="off"
              className="w-full h-11 px-3.5 text-sm rounded-lg bg-zinc-50 dark:bg-[#171C27] border border-zinc-200 dark:border-zinc-700/80 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-blue-500 transition-colors"
            />
            <div className="mt-2 flex items-center justify-between text-[11px] min-h-[18px]">
              <span className="text-emerald-600 dark:text-emerald-400">
                {distractionSavedToast ? '已静默存入收集箱，继续保持专注' : ''}
              </span>
              <span className="text-zinc-400 dark:text-zinc-500 font-mono-tabular">
                待处理 {unprocessedDistractions.length} 条
              </span>
            </div>
          </form>

          {/* Silently captured notes preview */}
          <div className="mt-3 flex-1 overflow-y-auto max-h-[180px] border-t border-zinc-100 dark:border-zinc-800/80 pt-3">
            {unprocessedDistractions.length === 0 ? (
              <p className="text-xs text-zinc-400 dark:text-zinc-600 py-6 text-center">
                暂无突发杂念记录
              </p>
            ) : (
              <ul className="space-y-1.5" data-testid="distraction-list">
                {unprocessedDistractions.map((note) => (
                  <li
                    key={note.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md bg-zinc-50 dark:bg-zinc-900/60 text-xs text-zinc-700 dark:text-zinc-300"
                  >
                    <span className="truncate">{note.content}</span>
                    <span className="text-[10px] font-mono-tabular text-zinc-400 shrink-0">
                      待复盘
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Modal 1: Physical Action Decomposition Prompt */}
      <AnimatePresence>
        {isPhysicalPromptOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="physical-action-modal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#131722] border border-zinc-200 dark:border-zinc-800 shadow-2xl p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-red-600 dark:text-red-400">
                  物理启动 · 降低启动阻力
                </span>
                <button
                  type="button"
                  onClick={() => openPhysicalPrompt(false)}
                  aria-label="关闭物理动作拆解窗口"
                  className="p-1 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <h2
                id="physical-action-modal-title"
                className="mt-2 text-lg font-semibold text-zinc-900 dark:text-white"
              >
                {activeTask.title}
              </h2>
              <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
                现在要做的第一个具体物理动作是什么？（例如：打开 XX 表格 / 列出 3 个标题）
              </p>

              <form onSubmit={handleStartPhysicalAction} className="mt-5">
                <label htmlFor="physical-action-input" className="sr-only">
                  第一个具体物理动作
                </label>
                <input
                  id="physical-action-input"
                  type="text"
                  autoFocus
                  value={physicalDraft}
                  onChange={(e) => setPhysicalDraft(e.target.value)}
                  placeholder="例：打开支付网关日志定位报错行"
                  className="w-full h-12 px-4 text-sm rounded-xl bg-zinc-50 dark:bg-[#0E1119] border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-blue-500"
                />
                <div className="mt-5 flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => openPhysicalPrompt(false)}
                    className="px-4 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    稍后再填
                  </button>
                  <button
                    type="submit"
                    disabled={!physicalDraft.trim()}
                    className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>开始 {focusDurationMinutes} 分钟单线程</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 2: Complete Current Action Dialog */}
      <AnimatePresence>
        {isCompleteStepOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="complete-action-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              className="w-full max-w-md rounded-2xl bg-white dark:bg-[#131722] border border-zinc-200 dark:border-zinc-800 shadow-2xl p-6"
            >
              <div className="flex items-center justify-between">
                <h2
                  id="complete-action-title"
                  className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
                >
                  已完成当前物理动作
                </h2>
                <button
                  type="button"
                  onClick={() => setIsCompleteStepOpen(false)}
                  aria-label="关闭完成确认弹窗"
                  className="p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                是否继续推进「{activeTask.title}」的下一个物理动作，还是标记该任务完成并切换至下一项？
              </p>

              <div className="mt-4">
                <label
                  htmlFor="next-physical-step"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
                >
                  继续推进：写下本任务的下一个物理动作
                </label>
                <div className="flex gap-2">
                  <input
                    id="next-physical-step"
                    type="text"
                    value={nextStepDraft}
                    onChange={(e) => setNextStepDraft(e.target.value)}
                    placeholder="例：编写单元测试并本地验证"
                    className="flex-1 h-10 px-3 text-sm rounded-lg bg-zinc-50 dark:bg-[#0E1119] border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    disabled={!nextStepDraft.trim()}
                    onClick={() => {
                      completeCurrentFocusAction(nextStepDraft, false);
                      setIsCompleteStepOpen(false);
                    }}
                    className="px-3.5 h-10 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-40 whitespace-nowrap shrink-0"
                  >
                    继续推进
                  </button>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
                <span className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                  {nextLockedTask
                    ? `下一项：${nextLockedTask.title}`
                    : '已是最后一项锁定任务'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    completeCurrentFocusAction(undefined, true);
                    setIsCompleteStepOpen(false);
                  }}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white whitespace-nowrap shrink-0"
                >
                  {nextLockedTask ? '完成并切换下一项' : '完成任务并复盘'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 3: Focus Review & Mini Quadrant Distraction Triage */}
      <AnimatePresence>
        {isReviewModalOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="review-modal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#131722] border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200 dark:border-zinc-800">
                <h2
                  id="review-modal-title"
                  className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
                >
                  本次专注复盘与杂念分拣
                </h2>
                <button
                  type="button"
                  onClick={() => openReviewModal(false)}
                  aria-label="关闭复盘窗口"
                  className="p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
                {/* Summary Strip */}
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-xl bg-zinc-50 dark:bg-[#0E1119] border border-zinc-200 dark:border-zinc-800 py-3">
                    <div className="font-mono-tabular text-xl font-semibold text-zinc-900 dark:text-zinc-100">
                      {
                        tasks.filter(
                          (t) =>
                            t.status === 'COMPLETED' || t.status === 'DONE_2MIN'
                        ).length
                      }
                    </div>
                    <div className="text-[11px] text-zinc-500 mt-0.5">
                      已完成任务
                    </div>
                  </div>
                  <div className="rounded-xl bg-zinc-50 dark:bg-[#0E1119] border border-zinc-200 dark:border-zinc-800 py-3">
                    <div className="font-mono-tabular text-xl font-semibold text-zinc-900 dark:text-zinc-100">
                      {focusHistory.length}
                    </div>
                    <div className="text-[11px] text-zinc-500 mt-0.5">
                      推进物理动作
                    </div>
                  </div>
                  <div className="rounded-xl bg-zinc-50 dark:bg-[#0E1119] border border-zinc-200 dark:border-zinc-800 py-3">
                    <div className="font-mono-tabular text-xl font-semibold text-zinc-900 dark:text-zinc-100">
                      {unprocessedDistractions.length}
                    </div>
                    <div className="text-[11px] text-zinc-500 mt-0.5">
                      待分拣杂念
                    </div>
                  </div>
                </div>

                {/* Mini Quadrant Triage Bar for Distractions */}
                <div>
                  <h3 className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2.5">
                    突发收集箱 · 一键分拣至四象限（防再次堆积）
                  </h3>
                  {unprocessedDistractions.length === 0 ? (
                    <p className="text-xs text-zinc-400 dark:text-zinc-500 py-4 text-center rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800">
                      收集箱已全部清空，无堆积杂念。
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {unprocessedDistractions.map((note) => (
                        <li
                          key={note.id}
                          className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-zinc-50 dark:bg-[#0E1119] border border-zinc-200 dark:border-zinc-800"
                        >
                          <span className="text-sm text-zinc-800 dark:text-zinc-100 flex-1 min-w-[160px]">
                            {note.content}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            {QUADRANTS.map((q) => (
                              <button
                                key={q}
                                type="button"
                                onClick={() =>
                                  triageDistractionToQuadrant(note.id, q)
                                }
                                aria-label={`将杂念 ${note.content} 分入 ${q}`}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono-tabular font-medium rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#171C27] text-zinc-700 dark:text-zinc-200 hover:border-zinc-400 dark:hover:border-zinc-500 transition-colors"
                              >
                                <span
                                  className="w-1.5 h-1.5 rounded-full"
                                  style={{
                                    backgroundColor: QUADRANT_META[q].colorHex,
                                  }}
                                />
                                {q}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => dismissDistraction(note.id)}
                              aria-label={`忽略杂念 ${note.content}`}
                              className="p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                              title="忽略"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="px-6 py-4 bg-zinc-50 dark:bg-zinc-900/70 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    openReviewModal(false);
                    setFunnelStage(2);
                  }}
                  className="text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white"
                >
                  前往四象限查看全局
                </button>
                <button
                  type="button"
                  onClick={() => openReviewModal(false)}
                  className="px-4 py-2 text-xs font-medium rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
                >
                  完成复盘
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
