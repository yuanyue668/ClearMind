import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Clock,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  CornerDownLeft,
} from 'lucide-react';
import { useTaskStore } from '../store/useTaskStore';
import { formatTimerMMSS, QUADRANT_META } from '../utils/funnelRules';

const DUMP_DURATION_SECONDS = 5 * 60;

export const BrainDump: React.FC = () => {
  const tasks = useTaskStore((s) => s.tasks);
  const addTask = useTaskStore((s) => s.addTask);
  const deleteTask = useTaskStore((s) => s.deleteTask);
  const setFunnelStage = useTaskStore((s) => s.setFunnelStage);

  const [draft, setDraft] = useState('');
  const [dumpSeconds, setDumpSeconds] = useState(DUMP_DURATION_SECONDS);
  const [timerActive, setTimerActive] = useState(false);
  const [timerSkipped, setTimerSkipped] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!timerActive) return;
    const id = window.setInterval(() => {
      setDumpSeconds((prev) => {
        if (prev <= 1) {
          setTimerActive(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerActive]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    addTask(draft, 'UNASSIGNED');
    setDraft('');
    inputRef.current?.focus();
  };

  const unassignedTasks = tasks.filter(
    (t) => t.quadrant === 'UNASSIGNED' && t.status === 'ACTIVE'
  );
  const activeTotalCount = tasks.filter(
    (t) => t.status === 'ACTIVE' || t.status === 'DROPPED'
  ).length;

  return (
    <div className="flex flex-col h-full min-h-[500px]">
      {/* Header & Optional 5:00 Brain Dump Countdown */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-zinc-200 dark:border-zinc-800/80">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 text-balance">
            大脑倾倒
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            把脑子里所有占据工作记忆的事倒出来，不必现在排序，先清空再说。
          </p>
        </div>

        {/* Optional 5:00 Timer */}
        {!timerSkipped ? (
          <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
            <Clock className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 shrink-0" />
            <span
              className="font-mono-tabular text-sm font-medium text-zinc-800 dark:text-zinc-200"
              aria-label="倾倒倒计时"
            >
              {formatTimerMMSS(dumpSeconds)}
            </span>
            <button
              type="button"
              onClick={() => setTimerActive((v) => !v)}
              aria-label={timerActive ? '暂停5分钟倒计时' : '开始5分钟倒计时'}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200/80 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
            >
              {timerActive ? (
                <>
                  <Pause className="w-3 h-3" />
                  暂停
                </>
              ) : (
                <>
                  <Play className="w-3 h-3" />
                  计时
                </>
              )}
            </button>
            {dumpSeconds !== DUMP_DURATION_SECONDS && (
              <button
                type="button"
                onClick={() => {
                  setTimerActive(false);
                  setDumpSeconds(DUMP_DURATION_SECONDS);
                }}
                aria-label="重置5分钟倒计时"
                className="p-1 rounded-md text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setTimerActive(false);
                setTimerSkipped(true);
              }}
              className="text-xs text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 pl-1 border-l border-zinc-300 dark:border-zinc-700 whitespace-nowrap shrink-0"
            >
              跳过
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setTimerSkipped(false)}
            className="text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors whitespace-nowrap shrink-0"
          >
            显示 5:00 限时器
          </button>
        )}
      </div>

      {/* Zero-friction Main Input */}
      <form onSubmit={handleSubmit} className="mt-5">
        <label htmlFor="brain-dump-input" className="sr-only">
          输入脑子里的待办事项
        </label>
        <div className="relative flex items-center">
          <input
            id="brain-dump-input"
            ref={inputRef}
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="输入脑子里的事（例：写出方案初稿框架），按回车继续..."
            autoComplete="off"
            className="w-full h-14 pl-4 pr-28 text-base rounded-xl bg-zinc-50 dark:bg-[#151922] border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-blue-500 dark:focus:border-blue-500/80 focus:ring-2 focus:ring-blue-500/15 transition-all"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            className="absolute right-2.5 inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-700 dark:hover:bg-white disabled:opacity-35 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            <span>添加</span>
            <CornerDownLeft className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>

      {/* Live Dumped Tasks Stream */}
      <div className="mt-5 flex-1 overflow-y-auto pr-1 min-h-[240px] max-h-[380px]">
        <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 mb-2.5">
          <span>
            待分拣新事项（<span className="font-mono-tabular">{unassignedTasks.length}</span>）
            <span className="mx-2 text-zinc-300 dark:text-zinc-700">·</span>
            事项池总计（<span className="font-mono-tabular">{activeTotalCount}</span>）
          </span>
          <span>按 Enter 连续录入，零阻力清空大脑</span>
        </div>

        {tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800">
            <p className="text-sm font-medium text-zinc-600 dark:text-zinc-300">
              当前大脑已清空
            </p>
            <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">
              在上方输入框中用动词开头写下让你分心的事项，按回车即可快速记录
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/70 border border-zinc-200/90 dark:border-zinc-800/80 rounded-xl bg-white dark:bg-[#12161F]/60">
            <AnimatePresence initial={false}>
              {tasks.map((task) => {
                const isUnassigned = task.quadrant === 'UNASSIGNED';
                const quadMeta =
                  task.quadrant !== 'UNASSIGNED'
                    ? QUADRANT_META[task.quadrant]
                    : null;

                return (
                  <motion.li
                    key={task.id}
                    layout
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -16 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="group flex items-center justify-between gap-3 px-4 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`text-sm truncate ${
                          task.status === 'DROPPED' || task.status === 'COMPLETED'
                            ? 'line-through text-zinc-400 dark:text-zinc-500'
                            : 'text-zinc-800 dark:text-zinc-100'
                        }`}
                      >
                        {task.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className="text-xs font-mono-tabular font-medium"
                        style={{
                          color: quadMeta ? quadMeta.colorHex : undefined,
                        }}
                      >
                        {isUnassigned ? (
                          <span className="text-zinc-400 dark:text-zinc-500">
                            待分拣
                          </span>
                        ) : quadMeta ? (
                          quadMeta.key
                        ) : (
                          ''
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteTask(task.id)}
                        aria-label={`删除任务 ${task.title}`}
                        className="p-1.5 rounded-md text-zinc-400 opacity-60 group-hover:opacity-100 hover:text-red-500 hover:bg-red-500/10 transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </div>

      {/* Footer CTA */}
      <div className="mt-5 pt-4 border-t border-zinc-200 dark:border-zinc-800/80 flex items-center justify-between gap-4">
        <div className="text-xs text-zinc-500 dark:text-zinc-400">
          已倾倒{' '}
          <span className="font-mono-tabular font-semibold text-zinc-800 dark:text-zinc-200">
            {tasks.length}
          </span>{' '}
          项任务 · 其中{' '}
          <span className="font-mono-tabular font-semibold text-zinc-800 dark:text-zinc-200">
            {unassignedTasks.length}
          </span>{' '}
          项待四象限分拣
        </div>
        <button
          type="button"
          onClick={() => setFunnelStage(2)}
          disabled={tasks.length === 0}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
        >
          <span>下一步：进入四象限分拣</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
