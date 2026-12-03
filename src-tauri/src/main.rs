#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::sync::Mutex;
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    LogicalSize, Manager, Size, WindowEvent,
};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

struct CloseBehaviorState {
    behavior: Mutex<String>,
}

fn show_main_window(app: &tauri::AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

#[tauri::command]
fn apply_window_morphology(
    app: tauri::AppHandle,
    width: f64,
    height: f64,
    always_on_top: bool,
) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("main") {
        window
            .set_size(Size::Logical(LogicalSize { width, height }))
            .map_err(|e| e.to_string())?;
        window
            .set_always_on_top(always_on_top)
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn start_window_drag(app: tauri::AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("main") {
        window.start_dragging().map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn minimize_window(app: tauri::AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("main") {
        window.minimize().map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn set_close_behavior(
    state: tauri::State<'_, CloseBehaviorState>,
    behavior: String,
) -> Result<(), String> {
    let normalized = if behavior == "QUIT" {
        "QUIT".to_string()
    } else {
        "HIDE_TO_TRAY".to_string()
    };
    let mut guard = state.behavior.lock().map_err(|e| e.to_string())?;
    *guard = normalized;
    Ok(())
}

#[tauri::command]
fn close_window(
    app: tauri::AppHandle,
    state: tauri::State<'_, CloseBehaviorState>,
    behavior: Option<String>,
) -> Result<(), String> {
    let effective = match behavior {
        Some(b) if b == "QUIT" || b == "HIDE_TO_TRAY" => {
            if let Ok(mut guard) = state.behavior.lock() {
                *guard = b.clone();
            }
            b
        }
        _ => state
            .behavior
            .lock()
            .map(|g| g.clone())
            .unwrap_or_else(|_| "HIDE_TO_TRAY".to_string()),
    };

    if effective == "QUIT" {
        app.exit(0);
    } else if let Some(window) = app.get_webview_window("main") {
        window.hide().map_err(|e| e.to_string())?;
    }
    Ok(())
}

fn main() {
    tauri::Builder::default()
        .manage(CloseBehaviorState {
            behavior: Mutex::new("HIDE_TO_TRAY".to_string()),
        })
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .setup(|app| {
            // 1. Setup Windows System Tray Icon (bottom-right notification area)
            let show_item = MenuItem::with_id(app, "show", "打开 ClearMind", true, None::<&str>)?;
            let quit_item = MenuItem::with_id(app, "quit", "退出程序", true, None::<&str>)?;
            let tray_menu = Menu::with_items(app, &[&show_item, &quit_item])?;

            let mut tray_builder = TrayIconBuilder::with_id("clearmind-tray")
                .tooltip("ClearMind — 点击打开窗口")
                .menu(&tray_menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "show" => show_main_window(app),
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| match event {
                    TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    }
                    | TrayIconEvent::DoubleClick {
                        button: MouseButton::Left,
                        ..
                    } => {
                        show_main_window(tray.app_handle());
                    }
                    _ => {}
                });

            if let Some(icon) = app.default_window_icon() {
                tray_builder = tray_builder.icon(icon.clone());
            }
            tray_builder.build(app)?;

            // 2. Register Alt+Space global summon/hide shortcut
            let shortcut = Shortcut::new(Some(Modifiers::ALT), Code::Space);
            let app_handle = app.handle().clone();
            let _ = app
                .global_shortcut()
                .on_shortcut(shortcut, move |_app, _shortcut, event| {
                    if event.state() == ShortcutState::Pressed {
                        if let Some(window) = app_handle.get_webview_window("main") {
                            if window.is_visible().unwrap_or(false) {
                                let _ = window.hide();
                            } else {
                                show_main_window(&app_handle);
                            }
                        }
                    }
                });

            Ok(())
        })
        .on_window_event(|window, event| {
            // Intercept OS-level close (Alt+F4 / taskbar close) according to user preference
            if let WindowEvent::CloseRequested { api, .. } = event {
                let state = window.app_handle().state::<CloseBehaviorState>();
                let hide_to_tray = state
                    .behavior
                    .lock()
                    .map(|b| *b != "QUIT")
                    .unwrap_or(true);
                if hide_to_tray {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            apply_window_morphology,
            start_window_drag,
            minimize_window,
            set_close_behavior,
            close_window
        ])
        .run(tauri::generate_context!())
        .expect("error while running ClearMind desktop application");
}
