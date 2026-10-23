// Prevents additional console window on Windows in release
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod display_win32;
mod hotkeys;

use display_win32::{DisplayDeviceDto, DisplayProfileDto, Position, SystemInfo};
use hotkeys::HotkeyClient;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::{AppHandle, Manager, State};

#[derive(Debug, Serialize, Deserialize)]
pub struct CommandResult {
    pub success: bool,
    pub message: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct IdentifyResult {
    pub success: bool,
    pub count: usize,
}

pub struct AppState {
    pub hotkey_client: Mutex<Option<HotkeyClient>>,
    pub shortcuts: Mutex<HashMap<String, (i32, String)>>,
    pub next_id: Mutex<i32>,
}

impl Default for AppState {
    fn default() -> Self {
        Self {
            hotkey_client: Mutex::new(None),
            shortcuts: Mutex::new(HashMap::new()),
            next_id: Mutex::new(1001),
        }
    }
}

fn get_app_data_dir() -> PathBuf {
    if let Ok(app_data) = std::env::var("APPDATA") {
        PathBuf::from(app_data).join("com.displayhub.app")
    } else if let Ok(home) = std::env::var("HOME") {
        PathBuf::from(home).join(".config").join("com.displayhub.app")
    } else {
        PathBuf::from("./displayhub_data")
    }
}

#[tauri::command]
fn get_system_info() -> SystemInfo {
    SystemInfo {
        version: "Tauri 2.0 (Win32 GDI / CCD Display Driver & RegisterHotKey)".into(),
        is_windows: cfg!(target_os = "windows"),
    }
}

#[tauri::command]
fn get_displays() -> Result<Vec<DisplayDeviceDto>, String> {
    display_win32::native_win32::enumerate_displays()
}

#[tauri::command]
fn set_display_mode(
    id: String,
    width: Option<u32>,
    height: Option<u32>,
    refresh_rate: Option<u32>,
    refreshRate: Option<u32>,
    orientation: Option<u32>,
) -> CommandResult {
    let effective_rr = refresh_rate.or(refreshRate);
    match display_win32::native_win32::set_display_mode(&id, width, height, effective_rr, orientation) {
        Ok(msg) => CommandResult {
            success: true,
            message: msg,
        },
        Err(err) => CommandResult {
            success: false,
            message: err,
        },
    }
}

#[tauri::command]
fn set_primary_display(id: String) -> CommandResult {
    match display_win32::native_win32::set_primary_display(&id) {
        Ok(msg) => CommandResult {
            success: true,
            message: msg,
        },
        Err(err) => CommandResult {
            success: false,
            message: err,
        },
    }
}

#[tauri::command]
fn set_display_enabled(id: String, enabled: bool) -> CommandResult {
    match display_win32::native_win32::set_display_enabled(&id, enabled) {
        Ok(msg) => CommandResult {
            success: true,
            message: msg,
        },
        Err(err) => CommandResult {
            success: false,
            message: err,
        },
    }
}

#[tauri::command]
fn set_display_positions(positions: HashMap<String, Position>) -> CommandResult {
    match display_win32::native_win32::set_display_positions(&positions) {
        Ok(msg) => CommandResult {
            success: true,
            message: msg,
        },
        Err(err) => CommandResult {
            success: false,
            message: err,
        },
    }
}

#[tauri::command]
fn apply_profile(profile: DisplayProfileDto) -> CommandResult {
    match display_win32::native_win32::apply_profile(&profile) {
        Ok(msg) => CommandResult {
            success: true,
            message: msg,
        },
        Err(err) => CommandResult {
            success: false,
            message: err,
        },
    }
}

#[tauri::command]
fn identify_displays() -> IdentifyResult {
    let displays = display_win32::native_win32::enumerate_displays().unwrap_or_default();
    IdentifyResult {
        success: true,
        count: displays.len(),
    }
}

// ============================================================================
// Comandos de Atalhos Globais Nativo (Win32 RegisterHotKey)
// ============================================================================
#[tauri::command]
fn register_global_shortcut(
    id: String,
    shortcut: String,
    state: State<'_, AppState>,
) -> CommandResult {
    let (modifiers, vk) = match hotkeys::native_hotkey::parse_shortcut(&shortcut) {
        Ok(parsed) => parsed,
        Err(err) => {
            return CommandResult {
                success: false,
                message: format!("Atalho inválido: {}", err),
            }
        }
    };

    let client_opt = state.hotkey_client.lock().unwrap();
    let client = match client_opt.as_ref() {
        Some(c) => c.clone(),
        None => {
            return CommandResult {
                success: false,
                message: "Subsistema de atalhos globais não inicializado.".into(),
            }
        }
    };

    let mut shortcuts = state.shortcuts.lock().unwrap();
    let mut next_id = state.next_id.lock().unwrap();

    // Se já havia um atalho para este macro, desregistre antes
    if let Some((old_numeric, _)) = shortcuts.remove(&id) {
        let _ = client.unregister(old_numeric);
    }

    let numeric_id = *next_id;
    *next_id += 1;

    match client.register(numeric_id, modifiers, vk, id.clone(), shortcut.clone()) {
        Ok(_) => {
            shortcuts.insert(id, (numeric_id, shortcut.clone()));
            CommandResult {
                success: true,
                message: format!("Atalho global '{}' registrado com sucesso no Windows.", shortcut),
            }
        }
        Err(err) => CommandResult {
            success: false,
            message: err,
        },
    }
}

#[tauri::command]
fn unregister_global_shortcut(
    id: String,
    state: State<'_, AppState>,
) -> CommandResult {
    let client_opt = state.hotkey_client.lock().unwrap();
    let client = match client_opt.as_ref() {
        Some(c) => c.clone(),
        None => {
            return CommandResult {
                success: false,
                message: "Subsistema de atalhos globais não inicializado.".into(),
            }
        }
    };

    let mut shortcuts = state.shortcuts.lock().unwrap();

    if let Some((numeric_id, shortcut)) = shortcuts.remove(&id) {
        let _ = client.unregister(numeric_id);
        CommandResult {
            success: true,
            message: format!("Atalho global '{}' liberado.", shortcut),
        }
    } else {
        CommandResult {
            success: true,
            message: "Nenhum atalho ativo para este identificador.".into(),
        }
    }
}

#[tauri::command]
fn unregister_all_shortcuts(state: State<'_, AppState>) -> CommandResult {
    let client_opt = state.hotkey_client.lock().unwrap();
    let client = match client_opt.as_ref() {
        Some(c) => c.clone(),
        None => {
            return CommandResult {
                success: false,
                message: "Subsistema de atalhos globais não inicializado.".into(),
            }
        }
    };

    let mut shortcuts = state.shortcuts.lock().unwrap();
    let _ = client.unregister_all();
    shortcuts.clear();

    CommandResult {
        success: true,
        message: "Todos os atalhos globais foram liberados.".into(),
    }
}

// ============================================================================
// Persistência Nativa de Dados (%APPDATA% no Windows)
// ============================================================================
#[tauri::command]
fn save_app_data(content: String) -> CommandResult {
    let dir = get_app_data_dir();
    if let Err(e) = std::fs::create_dir_all(&dir) {
        return CommandResult {
            success: false,
            message: format!("Falha ao criar diretório local em {}: {}", dir.display(), e),
        };
    }

    let target_file = dir.join("storage.json");
    let temp_file = dir.join("storage.json.tmp");

    if let Err(e) = std::fs::write(&temp_file, content.as_bytes()) {
        return CommandResult {
            success: false,
            message: format!("Falha ao salvar dados temporários: {}", e),
        };
    }

    if let Err(e) = std::fs::rename(&temp_file, &target_file) {
        return CommandResult {
            success: false,
            message: format!("Falha ao persistir arquivo de configuração: {}", e),
        };
    }

    CommandResult {
        success: true,
        message: format!("Configurações persistidas com segurança em {}", target_file.display()),
    }
}

#[tauri::command]
fn load_app_data() -> Result<String, String> {
    let target_file = get_app_data_dir().join("storage.json");
    if !target_file.exists() {
        return Ok("".into());
    }
    std::fs::read_to_string(&target_file)
        .map_err(|e| format!("Falha ao ler arquivo {}: {}", target_file.display(), e))
}

fn main() {
    let app_state = AppState::default();

    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .manage(app_state)
        .setup(|app| {
            let client = hotkeys::native_hotkey::spawn_hotkey_thread(app.handle().clone());
            let state = app.state::<AppState>();
            let mut client_lock = state.hotkey_client.lock().unwrap();
            *client_lock = Some(client);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_system_info,
            get_displays,
            set_display_mode,
            set_primary_display,
            set_display_enabled,
            set_display_positions,
            apply_profile,
            identify_displays,
            register_global_shortcut,
            unregister_global_shortcut,
            unregister_all_shortcuts,
            save_app_data,
            load_app_data,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
