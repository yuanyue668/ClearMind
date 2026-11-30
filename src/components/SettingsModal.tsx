import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Keyboard,
  Monitor,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useTaskStore } from '../store/useTaskStore';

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
                    项目已内置完整的 <code className="font-mono-tabular">src-tauri/</code>{' '}
                    配置（无边框窗口、Always on Top、LogicalSize 动态形态与全局快捷键插件）。在 Windows 10/11 本地构建原生安装包：
                  </p>
                  <pre className="p-3.5 rounded-xl bg-zinc-950 text-zinc-200 font-mono-tabular text-[11px] overflow-x-auto leading-relaxed">
{`# 1. 安装前端依赖与 Tauri CLI
npm install
npm install -D @tauri-apps/cli

# 2. 本地启动桌面开发预览
npx tauri dev

# 3. 打包 Windows .msi 与便携版 .exe 安装包
npx tauri build`}
                  </pre>
                  <p className="text-zinc-500 dark:text-zinc-400">
                    产物输出位于{' '}
                    <code className="font-mono-tabular">
                      src-tauri/target/release/bundle/msi/
                    </code>{' '}
                    与{' '}
                    <code className="font-mono-tabular">
                      src-tauri/target/release/clearmind.exe
                    </code>
                    。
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
