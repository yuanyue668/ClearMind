import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Keyboard,
  LogOut,
  Monitor,
  PanelBottomClose,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useTaskStore } from '../store/useTaskStore';
import type { CloseBehavior } from '../types/task';

const SHORTCUT_PRESETS = [
  'Alt+Space',
  'Ctrl+Space',
  'Alt+Q',
  'Ctrl+Shift+M',
];

const DURATION_OPTIONS = [15, 25, 45];

export const SettingsModal: React.FC = () => {
  const isSettingsOpen = useTaskStore((s) => s.isSettingsOpen);
  const setSettingsOpen = useTaskStore((s) => s.setSettingsOpen);
  const summonShortcut = useTaskStore((s) => s.summonShortcut);
  const setSummonShortcut = useTaskStore((s) => s.setSummonShortcut);
  const focusDurationMinutes = useTaskStore((s) => s.focusDurationMinutes);
  const setFocusDurationMinutes = useTaskStore(
    (s) => s.setFocusDurationMinutes
  );
  const alwaysOnTop = useTaskStore((s) => s.alwaysOnTop);
  const setAlwaysOnTop = useTaskStore((s) => s.setAlwaysOnTop);
  const widgetOpacity = useTaskStore((s) => s.widgetOpacity);
  const setWidgetOpacity = useTaskStore((s) => s.setWidgetOpacity);
  const closeBehavior = useTaskStore((s) => s.closeBehavior);
  const setCloseBehavior = useTaskStore((s) => s.setCloseBehavior);
  const resetDemoData = useTaskStore((s) => s.resetDemoData);
  const clearAllTasks = useTaskStore((s) => s.clearAllTasks);

  const [tab, setTab] = useState<'general' | 'packaging'>('general');

  return (
    <AnimatePresence>
      {isSettingsOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#131722] border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200 dark:border-zinc-800">
              <h2
                id="settings-modal-title"
                className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
              >
                偏好设置与桌面配置
              </h2>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="关闭设置窗口"
                className="p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Segmented Tabs */}
            <div className="px-6 pt-4">
              <div className="inline-flex items-center p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setTab('general')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    tab === 'general'
                      ? 'bg-white dark:bg-[#1B2130] text-zinc-900 dark:text-zinc-100 shadow-xs'
                      : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                  }`}
                >
                  <Keyboard className="w-3.5 h-3.5" />
                  快捷键与窗口
                </button>
                <button
                  type="button"
                  onClick={() => setTab('packaging')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    tab === 'packaging'
                      ? 'bg-white dark:bg-[#1B2130] text-zinc-900 dark:text-zinc-100 shadow-xs'
                      : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  Windows Tauri 打包
                </button>
              </div>
            </div>

            {/* Tab Content */}
            <div className="p-6 space-y-5 max-h-[65vh] overflow-y-auto">
              {tab === 'general' ? (
                <>
                  {/* Global Summon Shortcut */}
                  <div>
                    <span className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      全局呼出 / 隐藏快捷键
                    </span>
                    <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                      随时呼出或隐藏 ClearMind 主窗口，不打断桌面工作流
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {SHORTCUT_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setSummonShortcut(preset)}
                          className={`px-3 py-1.5 text-xs font-mono-tabular rounded-lg border transition-colors ${
                            summonShortcut === preset
                              ? 'border-blue-500 bg-blue-500/12 text-blue-600 dark:text-blue-400'
                              : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:border-zinc-400'
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Pomodoro Duration */}
                  <div>
                    <span className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      单线程专注时长
                    </span>
                    <div className="mt-2 flex gap-2">
                      {DURATION_OPTIONS.map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => setFocusDurationMinutes(mins)}
                          className={`px-3.5 py-1.5 text-xs font-mono-tabular rounded-lg border transition-colors ${
                            focusDurationMinutes === mins
                              ? 'border-blue-500 bg-blue-500/12 text-blue-600 dark:text-blue-400'
                              : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
                          }`}
                        >
                          {mins} 分钟
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Widget Opacity & Always on Top */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                    <div>
                      <label
                        htmlFor="settings-opacity"
                        className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                      >
                        桌面挂件透明度（
                        <span className="font-mono-tabular">
                          {Math.round(widgetOpacity * 100)}%
                        </span>
                        ）
                      </label>
                      <input
                        id="settings-opacity"
                        type="range"
                        min={0.7}
                        max={1}
                        step={0.02}
                        value={widgetOpacity}
                        onChange={(e) =>
                          setWidgetOpacity(Number(e.target.value))
                        }
                        className="mt-2 w-full accent-blue-500"
                      />
                    </div>

                    <div className="flex items-center justify-between sm:justify-start sm:gap-4">
                      <div>
                        <span className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                          窗口置顶 (Always on Top)
                        </span>
                        <span className="text-[11px] text-zinc-500">
                          挂件与迷你条保持置顶
                        </span>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={alwaysOnTop}
                        onClick={() => setAlwaysOnTop(!alwaysOnTop)}
                        className={`w-10 h-6 rounded-full transition-colors p-0.5 ${
                          alwaysOnTop
                            ? 'bg-blue-600'
                            : 'bg-zinc-300 dark:bg-zinc-700'
                        }`}
                      >
                        <span
                          className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                            alwaysOnTop ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Close Button Behavior (Quit vs Hide to System Tray) */}
                  <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800">
                    <span
                      id="close-behavior-label"
                      className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                    >
                      点击关闭按钮时
                    </span>
                    <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                      自定义点击右上角关闭（×）时的窗口行为
                    </p>
                    <div
                      role="radiogroup"
                      aria-labelledby="close-behavior-label"
                      className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                    >
                      {(
                        [
                          {
                            value: 'HIDE_TO_TRAY' as CloseBehavior,
                            title: '仅关闭窗口，后台运行',
                            desc: '最小化至右下角托盘，点击托盘图标可重新打开',
                            Icon: PanelBottomClose,
                          },
                          {
                            value: 'QUIT' as CloseBehavior,
                            title: '直接退出程序',
                            desc: '完全结束 ClearMind 进程，不保留后台驻留',
                            Icon: LogOut,
                          },
                        ] as const
                      ).map(({ value, title, desc, Icon }) => {
                        const selected = closeBehavior === value;
                        return (
                          <button
                            key={value}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => setCloseBehavior(value)}
                            className={`text-left p-3 rounded-xl border transition-colors ${
                              selected
                                ? 'border-blue-500 bg-blue-500/10 text-zinc-900 dark:text-zinc-100'
                                : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#0D1018] text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <Icon
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  selected
                                    ? 'text-blue-600 dark:text-blue-400'
                                    : 'text-zinc-400'
                                }`}
                              />
                              <span className="text-xs font-semibold">
                                {title}
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                              {desc}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Built-in Shortcuts Overview */}
                  <div className="rounded-xl bg-zinc-50 dark:bg-[#0D1018] border border-zinc-200 dark:border-zinc-800 p-3.5 text-xs space-y-1.5">
                    <div className="flex justify-between text-zinc-600 dark:text-zinc-300">
                      <span>切换漏斗流 / 四象限全盘视图</span>
                      <kbd className="font-mono-tabular text-zinc-500">
                        Ctrl + Tab
                      </kbd>
                    </div>
                    <div className="flex justify-between text-zinc-600 dark:text-zinc-300">
                      <span>阶段二极速四象限分拣</span>
                      <kbd className="font-mono-tabular text-zinc-500">
                        1 / 2 / 3 / 4 或 Delete
                      </kbd>
                    </div>
                    <div className="flex justify-between text-zinc-600 dark:text-zinc-300">
                      <span>阶段四快速聚焦防乱收集箱</span>
                      <kbd className="font-mono-tabular text-zinc-500">
                        Ctrl + I
                      </kbd>
                    </div>
                  </div>

                  {/* Data Management */}
                  <div className="flex items-center justify-between pt-2 border-t border-zinc-200 dark:border-zinc-800">
                    <button
                      type="button"
                      onClick={() => {
                        resetDemoData();
                        setSettingsOpen(false);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      恢复示例任务
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        clearAllTasks();
                        setSettingsOpen(false);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg text-red-600 dark:text-red-400 hover:bg-red-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      清空全部数据
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-3 text-xs text-zinc-600 dark:text-zinc-300">
                  <p className="leading-relaxed">
                    项目已内置 GitHub Actions 自动化构建流水线（
                    <code className="font-mono-tabular">
                      .github/workflows/release-windows.yml
                    </code>
                    ）及完整 <code className="font-mono-tabular">src-tauri/</code>{' '}
                    配置，推送版本标签或手动触发即可自动产出 Windows x64{' '}
                    <code className="font-mono-tabular">.exe</code> 产物：
                  </p>
                  <pre className="p-3.5 rounded-xl bg-zinc-950 text-zinc-200 font-mono-tabular text-[11px] overflow-x-auto leading-relaxed">
{`# 方式 A：推送 v* 标签自动构建并发布 GitHub Release (.exe + .msi)
git tag v1.1.0
git push origin v1.1.0

# 方式 B：在 GitHub 仓库 Actions -> Build & Release Windows EXE
#         点击 "Run workflow" 手动触发并下载 EXE 产物`}
                  </pre>
                  <p className="text-zinc-500 dark:text-zinc-400">
                    流水线将同时输出便携单文件{' '}
                    <code className="font-mono-tabular">
                      ClearMind-x64-portable.exe
                    </code>
                    、NSIS 安装版{' '}
                    <code className="font-mono-tabular">*-setup.exe</code> 及{' '}
                    <code className="font-mono-tabular">.msi</code> 安装包。
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
