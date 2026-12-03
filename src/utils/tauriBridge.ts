import type React from 'react';
import type { CloseBehavior, WindowMode } from '../types/task';

interface TauriInternalsWindow extends Window {
  __TAURI_INTERNALS__?: {
    invoke?: (cmd: string, args?: Record<string, unknown>) => Promise<unknown>;
  };
}

export const WINDOW_DIMENSIONS: Record<
  WindowMode,
  { width: number; height: number; label: string }
> = {
  STANDARD: { width: 960, height: 680, label: '标准整理窗口 (960×680)' },
  QUADRANT_WIDGET: {
    width: 520,
    height: 460,
    label: '桌面常驻挂件 (520×460)',
  },
  FOCUS_MINI_BAR: { width: 580, height: 64, label: '专注迷你条 (580×64)' },
};

export function isTauriRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean((window as TauriInternalsWindow).__TAURI_INTERNALS__);
}

/**
 * Returns true when running inside the Tauri Windows binary, or when
 * explicitly previewing edge-to-edge desktop layout via ?desktop=1.
 */
export function isDesktopEdgeToEdge(): boolean {
  if (typeof window === 'undefined') return false;
  if (isTauriRuntime()) return true;
  try {
    return new URLSearchParams(window.location.search).get('desktop') === '1';
  } catch {
    return false;
  }
}

async function invokeTauri(
  cmd: string,
  args?: Record<string, unknown>
): Promise<boolean> {
  if (!isTauriRuntime()) return false;
  const invoke = (window as TauriInternalsWindow).__TAURI_INTERNALS__?.invoke;
  if (!invoke) return false;
  try {
    await invoke(cmd, args);
    return true;
  } catch {
    return false;
  }
}

/**
 * Syncs window dimensions & always-on-top state inside Tauri v2.
 */
export async function syncNativeWindowMode(
  mode: WindowMode,
  alwaysOnTop: boolean,
  heightOverride?: number
): Promise<void> {
  const { width, height } = WINDOW_DIMENSIONS[mode];
  await invokeTauri('apply_window_morphology', {
    width,
    height: heightOverride ?? height,
    alwaysOnTop:
      mode === 'FOCUS_MINI_BAR'
        ? true
        : mode === 'QUADRANT_WIDGET'
          ? alwaysOnTop
          : false,
  });
}

/**
 * Syncs the user's preferred close button action (QUIT vs HIDE_TO_TRAY) to the Rust backend
 * so OS-level closes (Alt+F4 / taskbar close) and tray behavior stay synchronized.
 */
export async function syncNativeCloseBehavior(
  behavior: CloseBehavior
): Promise<void> {
  await invokeTauri('set_close_behavior', { behavior });
}

/**
 * Triggers native frameless window dragging when clicking non-interactive header areas.
 */
export function handleTitleBarDragMouseDown(
  e: React.MouseEvent<HTMLElement>
): void {
  if (e.button !== 0) return;
  const target = e.target as HTMLElement | null;
  if (
    target &&
    target.closest(
      'button, a, input, textarea, select, label, [role="button"], [data-no-drag="true"]'
    )
  ) {
    return;
  }
  void invokeTauri('start_window_drag');
}

export async function minimizeNativeWindow(
  fallback?: () => void
): Promise<void> {
  const handled = await invokeTauri('minimize_window');
  if (!handled && fallback) fallback();
}

export async function closeNativeWindow(
  behavior: CloseBehavior,
  onHideToTrayFallback?: () => void,
  onQuitFallback?: () => void
): Promise<void> {
  const handled = await invokeTauri('close_window', { behavior });
  if (handled) return;
  if (behavior === 'QUIT') {
    onQuitFallback?.();
  } else {
    onHideToTrayFallback?.();
  }
}
