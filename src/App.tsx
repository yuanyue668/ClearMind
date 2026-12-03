import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Grid2x2,
  Layers,
  LayoutGrid,
  Minimize2,
  Minus,
  Moon,
  SlidersHorizontal,
  Square,
  Sun,
  X,
} from 'lucide-react';
import { useTaskStore } from './store/useTaskStore';
import type { FunnelStage, WindowMode } from './types/task';
import { BrainDump } from './components/BrainDump';
import { QuadrantMatrix } from './components/QuadrantMatrix';
import { TwoMinuteTimer } from './components/TwoMinuteTimer';
import { LockInBoard } from './components/LockInBoard';
import { FocusTimer } from './components/FocusTimer';
import { MiniBar } from './components/MiniBar';
import { DesktopWidgetMode } from './components/DesktopWidgetMode';
import { SettingsModal } from './components/SettingsModal';
import {
  closeNativeWindow,
  handleTitleBarDragMouseDown,
  isDesktopEdgeToEdge,
  minimizeNativeWindow,
  syncNativeCloseBehavior,
  syncNativeWindowMode,
} from './utils/tauriBridge';

const FUNNEL_STEPS: { stage: FunnelStage; label: string }[] = [
  { stage: 1, label: '1. 倾倒' },
  { stage: 2, label: '2. 四象限分拣' },
  { stage: 3, label: '3. 锁定 1+2' },
  { stage: 4, label: '4. 专注' },
];

const WINDOW_MODES: {
  mode: WindowMode;
  label: string;
  title: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  { mode: 'STANDARD', label: '标准', title: '标准整理窗口 (960×680)', Icon: Square },
  {
    mode: 'QUADRANT_WIDGET',
    label: '挂件',
    title: '桌面常驻四象限挂件 (520×460)',
    Icon: Grid2x2,
  },
  {
    mode: 'FOCUS_MINI_BAR',
    label: '迷你条',
    title: '专注迷你置顶条 (580×64)',
    Icon: Minimize2,
  },
];

function matchesCustomShortcut(e: KeyboardEvent, shortcut: string): boolean {
  const parts = shortcut.split('+').map((p) => p.trim().toLowerCase());
  const needsAlt = parts.includes('alt');
  const needsCtrl = parts.includes('ctrl');
  const needsShift = parts.includes('shift');
  const mainKey = parts[parts.length - 1];

  if (e.altKey !== needsAlt) return false;
  if ((e.ctrlKey || e.metaKey) !== needsCtrl) return false;
  if (e.shiftKey !== needsShift) return false;

  if (mainKey === 'space') {
    return e.code === 'Space' || e.key === ' ';
  }
  return e.key.toLowerCase() === mainKey;
}

export default function App() {
  const activeView = useTaskStore((s) => s.activeView);
  const funnelStage = useTaskStore((s) => s.funnelStage);
  const windowMode = useTaskStore((s) => s.windowMode);
  const isWindowHidden = useTaskStore((s) => s.isWindowHidden);
  const isAppExited = useTaskStore((s) => s.isAppExited);
  const theme = useTaskStore((s) => s.theme);
  const summonShortcut = useTaskStore((s) => s.summonShortcut);
  const alwaysOnTop = useTaskStore((s) => s.alwaysOnTop);
  const closeBehavior = useTaskStore((s) => s.closeBehavior);
  const isFocusRunning = useTaskStore((s) => s.isFocusRunning);

  const setActiveView = useTaskStore((s) => s.setActiveView);
  const toggleActiveView = useTaskStore((s) => s.toggleActiveView);
  const setFunnelStage = useTaskStore((s) => s.setFunnelStage);
  const setWindowMode = useTaskStore((s) => s.setWindowMode);
  const toggleWindowHidden = useTaskStore((s) => s.toggleWindowHidden);
  const setWindowHidden = useTaskStore((s) => s.setWindowHidden);
  const setAppExited = useTaskStore((s) => s.setAppExited);
  const toggleTheme = useTaskStore((s) => s.toggleTheme);
  const setSettingsOpen = useTaskStore((s) => s.setSettingsOpen);
  const tickFocusTimer = useTaskStore((s) => s.tickFocusTimer);

  const isDesktop = isDesktopEdgeToEdge();

  // Sync Tailwind dark class & body background to eliminate black border/flash
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      document.body.style.backgroundColor = '#11141B';
    } else {
      root.classList.remove('dark');
      document.body.style.backgroundColor = '#FFFFFF';
    }
  }, [theme]);

  // Sync Tauri native window size & pin state when running as desktop binary
  useEffect(() => {
    void syncNativeWindowMode(windowMode, alwaysOnTop);
  }, [windowMode, alwaysOnTop]);

  // Sync preferred close button behavior (QUIT vs HIDE_TO_TRAY) to Tauri backend
  useEffect(() => {
    void syncNativeCloseBehavior(closeBehavior);
  }, [closeBehavior]);

  // Global 1-second focus timer tick (persists seamlessly across window modes)
  useEffect(() => {
    if (!isFocusRunning) return;
    const id = window.setInterval(() => {
      tickFocusTimer();
    }, 1000);
    return () => window.clearInterval(id);
  }, [isFocusRunning, tickFocusTimer]);

  // Global Hotkeys: Alt+Space (summon/hide) and Ctrl+Tab (Funnel <-> Global Quadrant)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (matchesCustomShortcut(e, summonShortcut)) {
        e.preventDefault();
        toggleWindowHidden();
        return;
      }
      if (e.ctrlKey && e.key === 'Tab') {
        e.preventDefault();
        toggleActiveView();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [summonShortcut, toggleWindowHidden, toggleActiveView]);

  const handleMinimize = () => {
    void minimizeNativeWindow(() => setWindowHidden(true));
  };

  const handleClose = () => {
    void closeNativeWindow(
      closeBehavior,
      () => setWindowHidden(true),
      () => setAppExited(true)
    );
  };

  return (
    <div
      className={
        isDesktop
          ? 'h-screen w-screen overflow-hidden bg-white dark:bg-[#11141B] text-zinc-900 dark:text-zinc-100 flex flex-col'
          : 'min-h-screen w-full bg-[#F3F4F6] dark:bg-[#090B0F] text-zinc-900 dark:text-zinc-100 transition-colors duration-200 flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 relative'
      }
    >
      {/* Subtle architectural desktop grid backdrop (Web preview only) */}
      {!isDesktop && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 opacity-[0.035] dark:opacity-[0.045]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
            backgroundSize: '24px 24px',
          }}
        />
      )}

      {/* Exited State (Web preview simulation when closeBehavior === 'QUIT') */}
      {isAppExited ? (
        <div
          data-testid="app-exited-state"
          className="relative z-10 flex-1 flex flex-col items-center justify-center text-center max-w-md mx-auto"
        >
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-200">
            ClearMind 已退出运行
          </p>
          <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            在 Windows 桌面端该模式会直接结束进程；如需关闭后后台托盘驻留，可在设置中切换。
          </p>
          <button
            type="button"
            onClick={() => setAppExited(false)}
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white transition-colors"
          >
            重新启动 ClearMind
          </button>
        </div>
      ) : isWindowHidden ? (
        <>
          <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center max-w-md mx-auto">
            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-200">
              ClearMind 正在后台运行
            </p>
            <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              点击右下角托盘图标或按 <kbd className="font-mono-tabular">{summonShortcut}</kbd> 即可重新打开窗口
            </p>
            <button
              type="button"
              onClick={() => setWindowHidden(false)}
              className="mt-4 inline-flex items-center gap-2.5 px-5 py-2.5 rounded-xl bg-white dark:bg-[#141822] border border-zinc-200 dark:border-zinc-800 shadow-lg text-sm font-medium text-zinc-900 dark:text-zinc-100 hover:border-blue-500 transition-colors"
            >
              <span>重新打开窗口</span>
              <kbd className="px-1.5 py-0.5 text-[11px] font-mono-tabular rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400">
                {summonShortcut}
              </kbd>
            </button>
          </div>

          {/* Simulated Windows bottom-right system tray icon in browser preview */}
          <button
            type="button"
            data-testid="simulated-tray-icon"
            onClick={() => setWindowHidden(false)}
            aria-label="点击右下角托盘图标重新打开 ClearMind"
            title="ClearMind 正在后台运行 — 点击重新打开窗口"
            className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-[#141822] border border-zinc-200 dark:border-zinc-700 shadow-xl hover:border-blue-500 transition-colors"
          >
            <span
              aria-hidden="true"
              className="grid grid-cols-2 gap-0.5 w-4 h-4 p-0.5 rounded bg-[#11141B]"
            >
              <span className="rounded-[1px] bg-[#EF4444]" />
              <span className="rounded-[1px] bg-[#3B82F6]" />
              <span className="rounded-[1px] bg-[#F59E0B]" />
              <span className="rounded-[1px] bg-[#6B7280]" />
            </span>
            <span className="text-xs font-medium text-zinc-800 dark:text-zinc-100 whitespace-nowrap">
              ClearMind
            </span>
          </button>
        </>
      ) : windowMode === 'FOCUS_MINI_BAR' ? (
        isDesktop ? (
          <MiniBar isDesktop />
        ) : (
          <>
            <MiniBar isDesktop={false} />
            <div className="relative z-10 text-center max-w-md px-4 mt-16">
              <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                已进入桌面边缘迷你置顶模式
              </p>
              <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                上方迷你条始终置顶且不遮挡你的工作区。点击右上角展开图标或下方按钮可随时恢复标准窗口。
              </p>
              <div className="mt-5 flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setWindowMode('STANDARD')}
                  className="px-4 py-2 text-xs font-medium rounded-lg bg-white dark:bg-[#151A24] border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors"
                >
                  返回标准窗口
                </button>
                <button
                  type="button"
                  onClick={() => setWindowMode('QUADRANT_WIDGET')}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
                >
                  切至四象限挂件
                </button>
              </div>
            </div>
          </>
        )
      ) : windowMode === 'QUADRANT_WIDGET' ? (
        isDesktop ? (
          <DesktopWidgetMode isDesktop />
        ) : (
          <div className="relative z-10 flex flex-col items-center gap-4 w-full">
            <DesktopWidgetMode isDesktop={false} />
            <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <span>桌面常驻四象限挂件模式</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setWindowMode('STANDARD')}
                className="text-blue-600 dark:text-blue-400 hover:underline"
              >
                恢复标准窗口 (960×680)
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setWindowMode('FOCUS_MINI_BAR')}
                className="hover:text-zinc-800 dark:hover:text-zinc-200"
              >
                切至专注迷你条
              </button>
            </div>
          </div>
        )
      ) : (
        /* STANDARD DESKTOP LAUNCHER WINDOW */
        <main
          className={
            isDesktop
              ? 'relative z-10 w-full h-full bg-white dark:bg-[#11141B] overflow-hidden flex flex-col'
              : 'relative z-10 w-full max-w-[1040px] rounded-2xl bg-white dark:bg-[#11141B] border border-zinc-200/90 dark:border-zinc-800/90 shadow-xl dark:shadow-2xl overflow-hidden flex flex-col min-h-[660px]'
          }
        >
          {/* Draggable 3-Zone Top Title Bar with Window Controls */}
          <header
            data-tauri-drag-region
            onMouseDown={handleTitleBarDragMouseDown}
            className="select-none flex items-center justify-between gap-4 sm:gap-6 px-4 sm:px-5 h-13 border-b border-zinc-200 dark:border-zinc-800/90 bg-zinc-50/80 dark:bg-[#141822] shrink-0"
          >
            {/* Zone 1: Single-line Brand Wordmark (draggable area) */}
            <span
              data-tauri-drag-region
              className="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-50 whitespace-nowrap shrink-0 cursor-move"
              title="按住拖动窗口"
            >
              ClearMind
            </span>

            {/* Zone 2: Dual Mode Segmented Switch (Ctrl + Tab) */}
            <nav
              aria-label="主视图切换"
              className="flex items-center gap-1 p-1 rounded-lg bg-zinc-200/70 dark:bg-[#0D1017] border border-zinc-200/80 dark:border-zinc-800"
            >
              <button
                type="button"
                onClick={() => setActiveView('FUNNEL')}
                aria-current={activeView === 'FUNNEL' ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeView === 'FUNNEL'
                    ? 'bg-white dark:bg-[#1A202E] text-zinc-900 dark:text-zinc-50 shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                漏斗启动流
              </button>
              <button
                type="button"
                onClick={() => setActiveView('GLOBAL_QUADRANT')}
                aria-current={
                  activeView === 'GLOBAL_QUADRANT' ? 'page' : undefined
                }
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeView === 'GLOBAL_QUADRANT'
                    ? 'bg-white dark:bg-[#1A202E] text-zinc-900 dark:text-zinc-50 shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                四象限全盘视图
              </button>
            </nav>

            {/* Zone 3: Window Morphology + Theme + Settings + Native Minimize/Close */}
            <div className="flex items-center gap-1 shrink-0">
              <div
                role="group"
                aria-label="窗口形态切换"
                className="hidden sm:flex items-center gap-0.5 p-0.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0D1017]"
              >
                {WINDOW_MODES.map(({ mode, label, title, Icon }) => (
                  <button
                    key={mode}
                    type="button"
                    title={title}
                    onClick={() => setWindowMode(mode)}
                    aria-label={title}
                    aria-pressed={windowMode === mode}
                    className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      windowMode === mode
                        ? 'bg-zinc-900 dark:bg-zinc-200 text-white dark:text-zinc-950'
                        : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    <span className="hidden md:inline">{label}</span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={
                  theme === 'dark' ? '切换为浅色模式' : '切换为深色模式'
                }
                className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors"
                title={theme === 'dark' ? '切换浅色模式' : '切换深色模式'}
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                aria-label="打开偏好设置与打包说明"
                className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors"
                title="偏好设置与快捷键"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>

              {/* Native Window Minimize & Close Controls */}
              <div className="flex items-center gap-0.5 pl-1.5 ml-1 border-l border-zinc-200 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={handleMinimize}
                  aria-label="最小化窗口"
                  title="最小化窗口"
                  className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="关闭窗口"
                  title={
                    closeBehavior === 'QUIT'
                      ? '关闭并退出程序'
                      : '关闭窗口（最小化至右下角托盘）'
                  }
                  className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/12 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </header>

          {/* Funnel 4-Stage Stepper Sub-bar (shown in Funnel view) */}
          {activeView === 'FUNNEL' && (
            <div className="px-5 sm:px-6 py-2.5 border-b border-zinc-200/80 dark:border-zinc-800/70 bg-white dark:bg-[#11141B] flex flex-wrap items-center justify-between gap-3 shrink-0">
              <ol
                aria-label="漏斗四阶段进度"
                className="flex items-center gap-1 sm:gap-2 overflow-x-auto"
              >
                {FUNNEL_STEPS.map((step, index) => {
                  const isCurrent = funnelStage === step.stage;
                  const isCompleted = funnelStage > step.stage;
                  return (
                    <li
                      key={step.stage}
                      className="flex items-center gap-1 sm:gap-2 shrink-0"
                    >
                      <button
                        type="button"
                        onClick={() => setFunnelStage(step.stage)}
                        aria-current={isCurrent ? 'step' : undefined}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          isCurrent
                            ? 'bg-blue-600/12 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400'
                            : isCompleted
                              ? 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/70'
                              : 'text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
                        }`}
                      >
                        {step.label}
                      </button>
                      {index < FUNNEL_STEPS.length - 1 && (
                        <span
                          aria-hidden="true"
                          className="text-zinc-300 dark:text-zinc-700 text-xs"
                        >
                          →
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>

              <div className="hidden lg:flex items-center gap-3 text-[11px] text-zinc-400 dark:text-zinc-500">
                <span>
                  <kbd className="font-mono-tabular">{summonShortcut}</kbd> 隐藏/唤醒
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <kbd className="font-mono-tabular">Ctrl+Tab</kbd> 切全盘矩阵
                </span>
              </div>
            </div>
          )}

          {/* Main Workspace Content */}
          <div className="flex-1 min-h-0 p-5 sm:p-6 flex flex-col overflow-y-auto">
            <AnimatePresence mode="wait">
              {activeView === 'GLOBAL_QUADRANT' ? (
                <motion.div
                  key="global-quadrant"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
                  className="flex-1 min-h-0 flex flex-col"
                >
                  <QuadrantMatrix mode="GLOBAL_VIEW" />
                </motion.div>
              ) : (
                <motion.div
                  key={`funnel-stage-${funnelStage}`}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
                  className="flex-1 min-h-0 flex flex-col"
                >
                  {funnelStage === 1 && <BrainDump />}
                  {funnelStage === 2 && <QuadrantMatrix mode="FUNNEL_TRIAGE" />}
                  {funnelStage === 3 && <LockInBoard />}
                  {funnelStage === 4 && <FocusTimer />}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </main>
      )}

      {/* Global Overlays */}
      <TwoMinuteTimer />
      <SettingsModal />
    </div>
  );
}
