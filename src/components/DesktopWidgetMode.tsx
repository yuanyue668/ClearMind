import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Maximize2, Minus, Pin, Plus, Target, X } from 'lucide-react';
import { useTaskStore } from '../store/useTaskStore';
import type { QuadrantType, TaskItem } from '../types/task';
import { QUADRANT_META } from '../utils/funnelRules';
import {
  closeNativeWindow,
  handleTitleBarDragMouseDown,
  minimizeNativeWindow,
} from '../utils/tauriBridge';

type AssignedQuadrant = Exclude<QuadrantType, 'UNASSIGNED'>;
const QUADRANTS: AssignedQuadrant[] = ['Q1', 'Q2', 'Q3', 'Q4'];

interface DesktopWidgetModeProps {
  isDesktop?: boolean;
}

export const DesktopWidgetMode: React.FC<DesktopWidgetModeProps> = ({
  isDesktop = false,
}) => {
  const tasks = useTaskStore((s) => s.tasks);
  const widgetOpacity = useTaskStore((s) => s.widgetOpacity);
  const alwaysOnTop = useTaskStore((s) => s.alwaysOnTop);
  const setWidgetOpacity = useTaskStore((s) => s.setWidgetOpacity);
  const setAlwaysOnTop = useTaskStore((s) => s.setAlwaysOnTop);
  const setWindowMode = useTaskStore((s) => s.setWindowMode);
  const toggleTaskCompleted = useTaskStore((s) => s.toggleTaskCompleted);
  const startImmediateFocus = useTaskStore((s) => s.startImmediateFocus);
  const closeBehavior = useTaskStore((s) => s.closeBehavior);
  const setWindowHidden = useTaskStore((s) => s.setWindowHidden);
  const setAppExited = useTaskStore((s) => s.setAppExited);
  const addTask = useTaskStore((s) => s.addTask);

  const [quickAddQuad, setQuickAddQuad] = useState<AssignedQuadrant | null>(
    null
  );
  const [quickTitle, setQuickTitle] = useState('');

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

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickAddQuad || !quickTitle.trim()) return;
    addTask(quickTitle, quickAddQuad);
    setQuickTitle('');
    setQuickAddQuad(null);
  };

  return (
    <motion.div
      data-testid="desktop-quadrant-widget"
      initial={{ opacity: 0, scale: isDesktop ? 1 : 0.97 }}
      animate={{ opacity: widgetOpacity, scale: 1 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      className={
        isDesktop
          ? 'w-full h-full bg-white dark:bg-[#11151E] flex flex-col overflow-hidden'
          : 'w-full max-w-[520px] min-h-[440px] rounded-2xl bg-white dark:bg-[#11151E] border border-zinc-200 dark:border-zinc-700/80 shadow-2xl flex flex-col overflow-hidden'
      }
    >
      {/* Draggable Compact Widget Chrome */}
      <div
        data-tauri-drag-region
        onMouseDown={handleTitleBarDragMouseDown}
        className="select-none flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-[#151A25] shrink-0"
      >
        <div className="flex items-center gap-2 min-w-0 cursor-move" data-tauri-drag-region>
          <span
            data-tauri-drag-region
            className="text-xs font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 whitespace-nowrap"
          >
            ClearMind 挂件
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Opacity Slider (0.7 ~ 1.0) */}
          <label className="flex items-center gap-1 text-[11px] text-zinc-500 dark:text-zinc-400">
            <span>透明</span>
            <input
              type="range"
              min={0.7}
              max={1}
              step={0.02}
              value={widgetOpacity}
              onChange={(e) => setWidgetOpacity(Number(e.target.value))}
              aria-label="挂件窗口透明度"
              className="w-14 accent-blue-500 cursor-pointer"
            />
            <span className="font-mono-tabular w-7 text-right">
              {Math.round(widgetOpacity * 100)}%
            </span>
          </label>

          {/* Always on Top Toggle */}
          <button
            type="button"
            onClick={() => setAlwaysOnTop(!alwaysOnTop)}
            aria-pressed={alwaysOnTop}
            aria-label={alwaysOnTop ? '取消窗口置顶' : '开启窗口置顶'}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              alwaysOnTop
                ? 'border-blue-500/50 bg-blue-500/12 text-blue-600 dark:text-blue-400'
                : 'border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
            }`}
          >
            <Pin className="w-3 h-3" />
            置顶
          </button>

          {/* Expand to Standard Window */}
          <button
            type="button"
            onClick={() => setWindowMode('STANDARD')}
            aria-label="展开标准窗口"
            className="p-1 rounded-md border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
            title="切换回标准整理窗口"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>

          {/* Minimize & Close */}
          <button
            type="button"
            onClick={() => void minimizeNativeWindow(() => setWindowHidden(true))}
            aria-label="最小化窗口"
            className="p-1 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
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
            className="p-1 rounded-md text-zinc-500 hover:text-red-500 hover:bg-red-500/12 transition-colors"
            title={
              closeBehavior === 'QUIT'
                ? '关闭并退出程序'
                : '关闭窗口（最小化至右下角托盘）'
            }
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Compact 2x2 Quadrant Grid */}
      <div className="grid grid-cols-2 gap-2.5 p-3 flex-1">
        {QUADRANTS.map((q) => {
          const meta = QUADRANT_META[q];
          const items = grouped[q];
          return (
            <div
              key={q}
              className="flex flex-col rounded-xl bg-zinc-50/80 dark:bg-[#0D1119] border border-zinc-200/80 dark:border-zinc-800/80 overflow-hidden min-h-[168px] max-h-[190px]"
            >
              <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-zinc-200/70 dark:border-zinc-800/80">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: meta.colorHex }}
                  />
                  <span className="text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 truncate">
                    {meta.key} {meta.shortTitle}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setQuickAddQuad(quickAddQuad === q ? null : q)
                  }
                  aria-label={`挂件内向 ${q} 快速添加`}
                  className="p-0.5 rounded text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-100"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              {quickAddQuad === q && (
                <form onSubmit={handleQuickAdd} className="p-1.5 flex gap-1">
                  <input
                    type="text"
                    autoFocus
                    value={quickTitle}
                    onChange={(e) => setQuickTitle(e.target.value)}
                    placeholder="回车添加..."
                    className="flex-1 min-w-0 h-7 px-2 text-[11px] rounded bg-white dark:bg-[#151A25] border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-blue-500"
                  />
                </form>
              )}

              <ul className="flex-1 overflow-y-auto p-1.5 space-y-1">
                {items.length === 0 ? (
                  <li className="text-[11px] text-zinc-400 dark:text-zinc-600 text-center py-4">
                    暂无事项
                  </li>
                ) : (
                  items.map((item) => {
                    const done =
                      item.status === 'COMPLETED' ||
                      item.status === 'DONE_2MIN' ||
                      item.status === 'DROPPED';
                    return (
                      <li
                        key={item.id}
                        className="group flex items-center justify-between gap-1.5 px-2 py-1 rounded-md hover:bg-zinc-200/50 dark:hover:bg-zinc-800/60 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => toggleTaskCompleted(item.id)}
                          aria-label={`切换完成状态 ${item.title}`}
                          className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${
                            done
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-zinc-300 dark:border-zinc-600'
                          }`}
                        >
                          {done && <Check className="w-2.5 h-2.5" />}
                        </button>
                        <span
                          className={`flex-1 text-[11px] truncate ${
                            done
                              ? 'line-through text-zinc-400 dark:text-zinc-600'
                              : 'text-zinc-800 dark:text-zinc-200'
                          }`}
                        >
                          {item.title}
                        </span>
                        {!done && (q === 'Q1' || q === 'Q2') && (
                          <button
                            type="button"
                            onClick={() => startImmediateFocus(item.id)}
                            aria-label={`从挂件专注 ${item.title}`}
                            className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-0.5 rounded text-blue-500 hover:bg-blue-500/15 transition-opacity"
                            title="立即专注"
                          >
                            <Target className="w-3 h-3" />
                          </button>
                        )}
                      </li>
                    );
                  })
                )}
              </ul>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
};
