import type { WindowMode } from '../types/task';

interface TauriInternalsWindow extends Window {
  __TAURI_INTERNALS__?: {
    invoke?: (cmd: string, args?: Record<string, unknown>) => Promise<unknown>;
  };
}

export const WINDOW_DIMENSIONS: Record<
  WindowMode,
  { width: number; height: number; label: string }
> = {
  STANDARD: { width: 840, height: 620, label: '标准整理窗口 (840×620)' },
  QUADRANT_WIDGET: {
    width: 480,
    height: 420,
    label: '桌面常驻挂件 (480×420)',
  },
  FOCUS_MINI_BAR: { width: 360, height: 64, label: '专注迷你条 (360×64)' },
};

export function isTauriRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean((window as TauriInternalsWindow).__TAURI_INTERNALS__);
}

/**
 * Safely syncs window dimensions & always-on-top state when running inside Tauri v2,
 * while remaining a clean no-op in standard browser environments.
 */
export async function syncNativeWindowMode(
  mode: WindowMode,
  alwaysOnTop: boolean
): Promise<void> {
  if (!isTauriRuntime()) return;
  const invoke = (window as TauriInternalsWindow).__TAURI_INTERNALS__?.invoke;
  if (!invoke) return;

  const { width, height } = WINDOW_DIMENSIONS[mode];
  try {
    await invoke('apply_window_morphology', {
      mode,
      width,
      height,
      alwaysOnTop: mode === 'FOCUS_MINI_BAR' ? true : alwaysOnTop,
    });
  } catch {
    // Graceful fallback when native command is unavailable
  }
}
