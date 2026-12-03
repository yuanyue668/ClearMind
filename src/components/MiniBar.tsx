import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Flame,
  Maximize2,
  Minus,
  NotebookPen,
  Pause,
  Play,
  Pin,
  X,
} from 'lucide-react';
import { useTaskStore } from '../store/useTaskStore';
import { formatTimerMMSS, resolvePrimaryFocusTask } from '../utils/funnelRules';
import {
  closeNativeWindow,
  handleTitleBarDragMouseDown,
  minimizeNativeWindow,
  syncNativeWindowMode,
} from '../utils/tauriBridge';

interface MiniBarProps {
  isDesktop?: boolean;
}

export const MiniBar: React.FC<MiniBarProps> = ({ isDesktop = false }) => {
  const tasks = useTaskStore((s) => s.tasks);
  const activeFocusTaskId = useTaskStore((s) => s.activeFocusTaskId);
  const focusRemainingSeconds = useTaskStore((s) => s.focusRemainingSeconds);
  const isFocusRunning = useTaskStore((s) => s.isFocusRunning);
  const alwaysOnTop = useTaskStore((s) => s.alwaysOnTop);

  const setFocusRunning = useTaskStore((s) => s.setFocusRunning);
  const addDistraction = useTaskStore((s) => s.addDistraction);
  const setWindowMode = useTaskStore((s) => s.setWindowMode);
  const closeBehavior = useTaskStore((s) => s.closeBehavior);
  const setWindowHidden = useTaskStore((s) => s.setWindowHidden);
  const setAppExited = useTaskStore((s) => s.setAppExited);
  const completeCurrentFocusAction = useTaskStore(
    (s) => s.completeCurrentFocusAction
  );

  const [showNoteInput, setShowNoteInput] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [savedPing, setSavedPing] = useState(false);

  // Dynamically expand native mini-bar window height when note input drawer opens
  useEffect(() => {
    if (!isDesktop) return;
    void syncNativeWindowMode('FOCUS_MINI_BAR', true, showNoteInput ? 124 : 64);
  }, [isDesktop, showNoteInput]);

  const activeTask =
    tasks.find((t) => t.id === activeFocusTaskId && t.status === 'ACTIVE') ??
    resolvePrimaryFocusTask(tasks);

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    addDistraction(noteText);
    setNoteText('');
    setShowNoteInput(false);
    setSavedPing(true);
    window.setTimeout(() => setSavedPing(false), 1500);
  };

  return (
    <div
      data-testid="focus-mini-bar"
      className={
        isDesktop
          ? 'w-full h-full flex flex-col bg-white dark:bg-[#11151E]'
          : 'fixed top-6 left-1/2 -translate-x-1/2 z-40 w-[min(94vw,640px)]'
      }
    >
      <motion.div
        data-tauri-drag-region
        onMouseDown={handleTitleBarDragMouseDown}
        initial={{ opacity: 0, y: isDesktop ? 0 : -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className={
          isDesktop
            ? 'select-none h-16 px-3.5 bg-white dark:bg-[#11151E] flex items-center justify-between gap-2.5 shrink-0'
            : 'select-none h-16 px-4 rounded-2xl bg-white/95 dark:bg-[#11151E]/95 backdrop-blur-md border border-zinc-200 dark:border-zinc-700/80 shadow-2xl flex items-center justify-between gap-3'
        }
      >
        {/* Left: Current sole physical action (draggable region) */}
        <div
          data-tauri-drag-region
          className="flex items-center gap-2 min-w-0 flex-1 cursor-move"
          title="按住拖动迷你条"
        >
          <Flame className="w-4 h-4 text-red-500 shrink-0 pointer-events-none" />
          <div className="min-w-0 pointer-events-none">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-zinc-400 dark:text-zinc-500 whitespace-nowrap">
                当前动作
              </span>
              {alwaysOnTop && (
                <Pin
                  className="w-2.5 h-2.5 text-blue-500 shrink-0"
                  aria-label="已置顶"
                />
              )}
              {savedPing && (
                <span className="text-[10px] text-emerald-500">· 已记杂念</span>
              )}
            </div>
            <p className="text-xs sm:text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
              {activeTask
                ? activeTask.firstPhysicalAction || activeTask.title
                : '暂无专注任务'}
            </p>
          </div>
        </div>

        {/* Center: Tabular Countdown */}
        <div className="flex items-center gap-1 shrink-0 pl-2 border-l border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => setFocusRunning(!isFocusRunning)}
            aria-label={isFocusRunning ? '暂停专注计时' : '开始专注计时'}
            className="p-1.5 rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            {isFocusRunning ? (
              <Pause className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
          </button>
          <span
            className="font-mono-tabular text-base font-semibold text-zinc-900 dark:text-white min-w-[48px] text-center"
            data-testid="mini-bar-countdown"
          >
            {formatTimerMMSS(focusRemainingSeconds)}
          </span>
        </div>

        {/* Right: Complete, Quick Distraction, Expand, Minimize, Close */}
        <div className="flex items-center gap-1 shrink-0 pl-2 border-l border-zinc-200 dark:border-zinc-800">
          {activeTask && (
            <button
              type="button"
              onClick={() => completeCurrentFocusAction(undefined, true)}
              aria-label="完成当前专注任务"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Check className="w-3.5 h-3.5" />
              完成
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowNoteInput((v) => !v)}
            aria-label="记录突发杂念"
            className={`inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              showNoteInput
                ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                : 'border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            <NotebookPen className="w-3.5 h-3.5" />
            杂念
          </button>
          <button
            type="button"
            onClick={() => setWindowMode('STANDARD')}
            aria-label="展开标准窗口"
            className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            title="展开至标准窗口"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void minimizeNativeWindow(() => setWindowHidden(true))}
            aria-label="最小化窗口"
            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            title="最小化窗口"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() =>
              void closeNativeWindow(
                closeBehavior,
                () => setWindowHidden(true),
                () => setAppExited(true)
              )
            }
            aria-label="关闭窗口"
            className="p-1.5 rounded-lg text-zinc-500 hover:text-red-500 hover:bg-red-500/12 transition-colors"
            title={
              closeBehavior === 'QUIT'
                ? '关闭并退出程序'
                : '关闭窗口（最小化至右下角托盘）'
            }
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </motion.div>

      {/* Inline Drop-down Distraction Input */}
      <AnimatePresence>
        {showNoteInput && (
          <motion.form
            onSubmit={handleSaveNote}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.14 }}
            className={
              isDesktop
                ? 'px-3.5 py-2.5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#131722] flex items-center gap-2'
                : 'mt-2 p-2.5 rounded-xl bg-white dark:bg-[#131722] border border-zinc-200 dark:border-zinc-700 shadow-xl flex items-center gap-2'
            }
          >
            <label htmlFor="mini-bar-distraction" className="sr-only">
              迷你条快速记杂念
            </label>
            <input
              id="mini-bar-distraction"
              type="text"
              autoFocus
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="快速记下突发念头，按回车静默存入..."
              className="flex-1 h-9 px-3 text-xs rounded-lg bg-white dark:bg-[#0D1017] border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={!noteText.trim()}
              className="px-3 h-9 text-xs font-medium rounded-lg bg-blue-600 text-white disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              存入
            </button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
};
