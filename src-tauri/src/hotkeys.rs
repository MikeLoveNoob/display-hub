//! Display Hub — Windows Native Global Hotkey Manager
//!
//! Permite o registro de atalhos de teclado globais no Windows via RegisterHotKey,
//! funcionando mesmo quando a janela principal está em segundo plano, minimizada ou durante jogos.
//!
//! ### Arquitetura de Thread-Affinity do Win32
//! Na API Win32, quando `RegisterHotKey` é invocado com `hWnd = NULL`, as mensagens
//! `WM_HOTKEY` são postadas na fila de mensagens da thread que fez a chamada.
//! Para garantir que todas as mensagens sejam capturadas sem perdas ou condições de corrida,
//! todas as operações de registro e o message loop (`PeekMessageW` / `GetMessageW`)
//! são executados exclusivamente em uma thread dedicada através de um canal de comandos.

use serde::{Deserialize, Serialize};
use std::sync::mpsc::{channel, Receiver, Sender};
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Emitter};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HotkeyEventPayload {
    pub id: String,
    pub shortcut: String,
}

pub enum HotkeyCommand {
    Register {
        numeric_id: i32,
        modifiers: u32,
        vk: u32,
        macro_id: String,
        shortcut: String,
        response: Sender<Result<(), String>>,
    },
    Unregister {
        numeric_id: i32,
        response: Sender<Result<(), String>>,
    },
    UnregisterAll {
        response: Sender<()>,
    },
    Shutdown,
}

#[derive(Clone)]
pub struct HotkeyClient {
    tx: Sender<HotkeyCommand>,
}

impl HotkeyClient {
    pub fn new(tx: Sender<HotkeyCommand>) -> Self {
        Self { tx }
    }

    pub fn register(&self, numeric_id: i32, modifiers: u32, vk: u32, macro_id: String, shortcut: String) -> Result<(), String> {
        let (resp_tx, resp_rx) = channel();
        self.tx
            .send(HotkeyCommand::Register {
                numeric_id,
                modifiers,
                vk,
                macro_id,
                shortcut,
                response: resp_tx,
            })
            .map_err(|e| format!("Falha ao comunicar com a thread de atalhos: {}", e))?;
        resp_rx
            .recv()
            .map_err(|e| format!("Falha ao aguardar confirmação do registro do atalho: {}", e))?
    }

    pub fn unregister(&self, numeric_id: i32) -> Result<(), String> {
        let (resp_tx, resp_rx) = channel();
        self.tx
            .send(HotkeyCommand::Unregister {
                numeric_id,
                response: resp_tx,
            })
            .map_err(|e| format!("Falha ao comunicar com a thread de atalhos: {}", e))?;
        resp_rx
            .recv()
            .map_err(|e| format!("Falha ao aguardar confirmação do cancelamento: {}", e))?
    }

    pub fn unregister_all(&self) -> Result<(), String> {
        let (resp_tx, resp_rx) = channel();
        self.tx
            .send(HotkeyCommand::UnregisterAll {
                response: resp_tx,
            })
            .map_err(|e| format!("Falha ao comunicar com a thread de atalhos: {}", e))?;
        let _ = resp_rx.recv();
        Ok(())
    }

    pub fn shutdown(&self) {
        let _ = self.tx.send(HotkeyCommand::Shutdown);
    }
}

// ============================================================================
// Implementação para Windows
// ============================================================================
#[cfg(target_os = "windows")]
pub mod native_hotkey {
    use super::*;
    use std::collections::HashMap;
    use std::time::Duration;
    use windows::Win32::Foundation::{GetLastError, HWND};
    use windows::Win32::UI::Input::KeyboardAndMouse::*;
    use windows::Win32::UI::WindowsAndMessaging::{
        DispatchMessageW, PeekMessageW, TranslateMessage, MSG, PM_REMOVE, WM_HOTKEY,
    };

    pub fn parse_shortcut(shortcut: &str) -> Result<(u32, u32), String> {
        let parts: Vec<String> = shortcut.split('+').map(|s| s.trim().to_uppercase()).collect();
        let mut modifiers: u32 = MOD_NOREPEAT.0;
        let mut vk: Option<u32> = None;

        for part in parts {
            match part.as_str() {
                "CTRL" | "CONTROL" => modifiers |= MOD_CONTROL.0,
                "ALT" => modifiers |= MOD_ALT.0,
                "SHIFT" => modifiers |= MOD_SHIFT.0,
                "WIN" | "SUPER" | "META" => modifiers |= MOD_WIN.0,
                "F1" => vk = Some(VK_F1.0 as u32),
                "F2" => vk = Some(VK_F2.0 as u32),
                "F3" => vk = Some(VK_F3.0 as u32),
                "F4" => vk = Some(VK_F4.0 as u32),
                "F5" => vk = Some(VK_F5.0 as u32),
                "F6" => vk = Some(VK_F6.0 as u32),
                "F7" => vk = Some(VK_F7.0 as u32),
                "F8" => vk = Some(VK_F8.0 as u32),
                "F9" => vk = Some(VK_F9.0 as u32),
                "F10" => vk = Some(VK_F10.0 as u32),
                "F11" => vk = Some(VK_F11.0 as u32),
                "F12" => vk = Some(VK_F12.0 as u32),
                key if key.len() == 1 => {
                    let ch = key.chars().next().unwrap();
                    if ch.is_ascii_alphanumeric() {
                        vk = Some(ch as u32);
                    } else {
                        return Err(format!("Caractere de tecla não suportado: '{}'", ch));
                    }
                }
                other => return Err(format!("Tecla desconhecida no atalho: '{}'", other)),
            }
        }

        match vk {
            Some(v) => Ok((modifiers, v)),
            None => Err("O atalho precisa incluir uma tecla principal (ex: T, G, F1..F12).".into()),
        }
    }

    pub fn spawn_hotkey_thread(app_handle: AppHandle) -> HotkeyClient {
        let (tx, rx) = channel::<HotkeyCommand>();
        let client = HotkeyClient::new(tx);

        std::thread::spawn(move || {
            let mut registered_map: HashMap<i32, (String, String)> = HashMap::new();

            loop {
                // 1. Processa todos os comandos pendentes no canal
                while let Ok(cmd) = rx.try_recv() {
                    match cmd {
                        HotkeyCommand::Register {
                            numeric_id,
                            modifiers,
                            vk,
                            macro_id,
                            shortcut,
                            response,
                        } => {
                            unsafe {
                                let res = RegisterHotKey(
                                    HWND(std::ptr::null_mut()),
                                    numeric_id,
                                    HOT_KEY_MODIFIERS(modifiers),
                                    vk,
                                );
                                if res.is_err() {
                                    let err = GetLastError();
                                    let _ = response.send(Err(format!(
                                        "O atalho '{}' já está em uso por outro aplicativo no Windows ou pelo sistema (código Win32: {:?}).",
                                        shortcut, err
                                    )));
                                } else {
                                    registered_map.insert(numeric_id, (macro_id, shortcut));
                                    let _ = response.send(Ok(()));
                                }
                            }
                        }
                        HotkeyCommand::Unregister { numeric_id, response } => {
                            unsafe {
                                let _ = UnregisterHotKey(HWND(std::ptr::null_mut()), numeric_id);
                            }
                            registered_map.remove(&numeric_id);
                            let _ = response.send(Ok(()));
                        }
                        HotkeyCommand::UnregisterAll { response } => {
                            for (id, _) in registered_map.drain() {
                                unsafe {
                                    let _ = UnregisterHotKey(HWND(std::ptr::null_mut()), id);
                                }
                            }
                            let _ = response.send(());
                        }
                        HotkeyCommand::Shutdown => {
                            for (id, _) in registered_map.drain() {
                                unsafe {
                                    let _ = UnregisterHotKey(HWND(std::ptr::null_mut()), id);
                                }
                            }
                            return;
                        }
                    }
                }

                // 2. Processa mensagens da fila do Windows nesta mesma thread
                unsafe {
                    let mut msg: MSG = std::mem::zeroed();
                    while PeekMessageW(&mut msg, HWND(std::ptr::null_mut()), 0, 0, PM_REMOVE).as_bool() {
                        if msg.message == WM_HOTKEY {
                            let hotkey_id = msg.wParam.0 as i32;
                            if let Some((macro_id, shortcut)) = registered_map.get(&hotkey_id) {
                                let _ = app_handle.emit(
                                    "global-shortcut-triggered",
                                    HotkeyEventPayload {
                                        id: macro_id.clone(),
                                        shortcut: shortcut.clone(),
                                    },
                                );
                            }
                        }
                        let _ = TranslateMessage(&msg);
                        DispatchMessageW(&msg);
                    }
                }

                std::thread::sleep(Duration::from_millis(15));
            }
        });

        client
    }
}

// ============================================================================
// Fallback Multiplataforma (Linux / macOS / Web Dev)
// ============================================================================
#[cfg(not(target_os = "windows"))]
pub mod native_hotkey {
    use super::*;

    pub fn parse_shortcut(_shortcut: &str) -> Result<(u32, u32), String> {
        Ok((0, 0))
    }

    pub fn spawn_hotkey_thread(_app_handle: AppHandle) -> HotkeyClient {
        let (tx, _rx) = channel::<HotkeyCommand>();
        HotkeyClient::new(tx)
    }
}
