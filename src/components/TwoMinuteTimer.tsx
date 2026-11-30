import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Pause, Play, RotateCcw, X, Zap } from 'lucide-react';
import { useTaskStore } from '../store/useTaskStore';
import { formatTimerMMSS } from '../utils/funnelRules';

const TWO_MIN_SECONDS = 120;

export const TwoMinuteTimer: React.FC = () => {
  const twoMinuteTaskId = useTaskStore((s) => s.twoMinuteTaskId);
  const tasks = useTaskStore((s) => s.tasks);
  const openTwoMinuteTimer = useTaskStore((s) => s.openTwoMinuteTimer);
  const markTaskDone2Min = useTaskStore((s) => s.markTaskDone2Min);
  const markTaskDelegated = useTaskStore((s) => s.markTaskDelegated);

  const task = tasks.find((t) => t.id === twoMinuteTaskId) ?? null;
  const [secondsLeft, setSecondsLeft] = useState(TWO_MIN_SECONDS);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (twoMinuteTaskId) {
      setSecondsLeft(TWO_MIN_SECONDS);
      setRunning(true);
    }
  }, [twoMinuteTaskId]);

  useEffect(() => {
    if (!task || !running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [task, running]);

  const progressPct = ((TWO_MIN_SECONDS - secondsLeft) / TWO_MIN_SECONDS) * 100;

  return (
    <AnimatePresence>
      {task && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="two-min-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#131720] border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                <Zap className="w-4 h-4" />
                <h2 id="two-min-title" className="text-sm font-semibold">
                  2 分钟快做执行中
                </h2>
              </div>
              <button
                type="button"
                onClick={() => openTwoMinuteTimer(null)}
                aria-label="关闭2分钟快做窗口"
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 text-center">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                立刻当场解决，不带入后续专注队列
              </p>
              <p className="mt-2 text-base font-medium text-zinc-900 dark:text-zinc-100">
                {task.title}
              </p>

              <div
                className="mt-6 font-mono-tabular text-5xl font-semibold tracking-tight text-amber-600 dark:text-amber-400"
                data-testid="two-minute-countdown"
              >
                {formatTimerMMSS(secondsLeft)}
              </div>

              {/* Progress bar */}
              <div className="mt-5 h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-amber-500 transition-all duration-300"
                  style={{ width: `${Math.min(100, progressPct)}%` }}
                />
              </div>

              {secondsLeft === 0 && (
                <p className="mt-3 text-xs text-amber-600 dark:text-amber-400">
                  2 分钟已到：若尚未完成，建议转为委派或重新排入象限。
                </p>
              )}

              {/* Controls */}
              <div className="mt-6 flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setRunning((r) => !r)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
                >
                  {running ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      暂停
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      继续
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSecondsLeft(TWO_MIN_SECONDS);
                    setRunning(true);
                  }}
                  aria-label="重置2分钟计时"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  重置
                </button>
                <button
                  type="button"
                  onClick={() => {
                    markTaskDelegated(task.id);
                    openTwoMinuteTimer(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
                >
                  改标委派
                </button>
              </div>
            </div>

            {/* Primary Complete Footer */}
            <div className="px-5 py-4 bg-zinc-50 dark:bg-zinc-900/70 border-t border-zinc-200 dark:border-zinc-800 flex justify-end">
              <button
                type="button"
                onClick={() => markTaskDone2Min(task.id)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors whitespace-nowrap shrink-0"
              >
                <Check className="w-4 h-4" />
                已完成，立即划掉
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
