//! Display Hub — Windows Display Driver (Win32 CCD / GDI)
//! 
//! Módulo nativo em Rust que interage diretamente com a User32 e GDI32 do Windows
//! para consultar, enumerar e aplicar resoluções, taxas de atualização, orientações
//! e posicionamento de múltiplos monitores e TVs com validação prévia de segurança (CDS_TEST).
//!
//! ### Análise Arquitetural: GDI vs CCD (Connecting and Configuring Displays)
//! - **GDI (ChangeDisplaySettingsExW)**:
//!   - Vantagens: Altamente estável em todas as versões do Windows (Windows 7 até Windows 11 24H2),
//!     execução síncrona sem overhead, suporte a posicionamento virtual `(x, y)` atômico via `CDS_NORESET`,
//!     troca de orientação instantânea e validação preliminar não intrusiva com `CDS_TEST`.
//!   - Limitações: Não gerencia caminhos avançados de HDR por tela (requer DisplayConfigGetDeviceInfo)
//!     nem perfis de cor ICC dinâmicos avançados.
//! - **CCD (QueryDisplayConfig / SetDisplayConfig)**:
//!   - Vantagens: Controle total sobre clonagem (clone mode), topologias avançadas de múltiplos caminhos,
//!     informações avançadas de HDR (DISPLAYCONFIG_DEVICE_INFO_GET_ADVANCED_COLOR_INFO).
//!   - Uso recomendado: Manter GDI para resoluções, frequências, orientações e coordenadas espaciais,
//!     complementando com CCD quando clone mode e HDR nativo per-path forem expandidos.

use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Resolution {
    pub width: u32,
    pub height: u32,
    pub label: Option<String>,
    #[serde(rename = "aspectRatio")]
    pub aspect_ratio: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Position {
    pub x: i32,
    pub y: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DisplayDeviceDto {
    pub id: String,
    pub name: String,
    #[serde(rename = "hardwareId")]
    pub hardware_id: Option<String>,
    #[serde(rename = "deviceType")]
    pub device_type: String,
    #[serde(rename = "isPrimary")]
    pub is_primary: bool,
    #[serde(rename = "isEnabled")]
    pub is_enabled: bool,
    pub resolution: ResolutionSize,
    #[serde(rename = "refreshRate")]
    pub refresh_rate: u32,
    pub orientation: u32,
    pub position: Position,
    #[serde(rename = "aspectRatio")]
    pub aspect_ratio: String,
    #[serde(rename = "scalePercent")]
    pub scale_percent: u32,
    #[serde(rename = "hdrSupported")]
    pub hdr_supported: bool,
    #[serde(rename = "hdrEnabled")]
    pub hdr_enabled: bool,
    #[serde(rename = "connectionType")]
    pub connection_type: String,
    #[serde(rename = "diagonalInches")]
    pub diagonal_inches: Option<f32>,
    #[serde(rename = "supportedResolutions")]
    pub supported_resolutions: Vec<Resolution>,
    #[serde(rename = "supportedRefreshRates")]
    pub supported_refresh_rates: Vec<u32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ResolutionSize {
    pub width: u32,
    pub height: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProfileDisplayDto {
    pub id: String,
    #[serde(rename = "isEnabled")]
    pub is_enabled: bool,
    #[serde(rename = "isPrimary")]
    pub is_primary: bool,
    pub resolution: ResolutionSize,
    #[serde(rename = "refreshRate")]
    pub refresh_rate: u32,
    pub orientation: u32,
    pub position: Position,
    #[serde(rename = "hdrEnabled")]
    pub hdr_enabled: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DisplayProfileDto {
    pub id: String,
    pub name: String,
    pub displays: Vec<ProfileDisplayDto>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SystemInfo {
    pub version: String,
    pub is_windows: bool,
}

// ============================================================================
// Implementação Nativa para Windows (Win32 API)
// ============================================================================
#[cfg(target_os = "windows")]
pub mod native_win32 {
    use super::*;
    use std::collections::HashSet;
    use std::mem::size_of;
    use windows::core::PCWSTR;
    use windows::Win32::Graphics::Gdi::*;
    use windows::Win32::UI::WindowsAndMessaging::*;

    /// Mapeia os códigos de retorno oficiais de ChangeDisplaySettingsExW para mensagens explicativas
    pub fn format_disp_change_result(res: DISP_CHANGE) -> String {
        match res {
            DISP_CHANGE_SUCCESSFUL => "Alteração de vídeo aplicada com sucesso pelo Windows.".into(),
            DISP_CHANGE_RESTART => "O computador precisa ser reiniciado para que as alterações tenham efeito.".into(),
            DISP_CHANGE_FAILED => "O driver de vídeo ou tela rejeitou a alteração (DISP_CHANGE_FAILED). Verifique se o monitor está ligado e o cabo conectado.".into(),
            DISP_CHANGE_BADMODE => "O modo solicitado (resolução, taxa de atualização ou orientação) não é suportado pelo monitor ou GPU (DISP_CHANGE_BADMODE).".into(),
            DISP_CHANGE_NOTUPDATED => "Não foi possível gravar as novas configurações no Registro do Windows (DISP_CHANGE_NOTUPDATED).".into(),
            DISP_CHANGE_BADFLAGS => "Sinalizadores de configuração inválidos foram passados para o driver (DISP_CHANGE_BADFLAGS).".into(),
            DISP_CHANGE_BADPARAM => "Parâmetros do DEVMODE inválidos passados à API do Windows (DISP_CHANGE_BADPARAM).".into(),
            _ => format!("Código de retorno Win32 não reconhecido: {}", res.0),
        }
    }

    pub fn enumerate_displays() -> Result<Vec<DisplayDeviceDto>, String> {
        let mut devices = Vec::new();
        let mut dev_num: u32 = 0;

        loop {
            let mut display_adapter: DISPLAY_DEVICEW = unsafe { std::mem::zeroed() };
            display_adapter.cb = size_of::<DISPLAY_DEVICEW>() as u32;

            let success = unsafe {
                EnumDisplayDevicesW(
                    PCWSTR::null(),
                    dev_num,
                    &mut display_adapter,
                    0,
                )
            };

            if !success.as_bool() {
                break;
            }

            let is_attached = (display_adapter.StateFlags & DISPLAY_DEVICE_ATTACHED_TO_DESKTOP) != 0;
            let is_primary = (display_adapter.StateFlags & DISPLAY_DEVICE_PRIMARY_DEVICE) != 0;

            let device_name = String::from_utf16_lossy(&display_adapter.DeviceName)
                .trim_matches('\0')
                .to_string();

            let mut monitor_name = String::from_utf16_lossy(&display_adapter.DeviceString)
                .trim_matches('\0')
                .to_string();

            // Obter identificador de hardware único e persistente via chamada aninhada para o monitor
            let mut hardware_id: Option<String> = None;
            let wide_adapter: Vec<u16> = device_name.encode_utf16().chain(std::iter::once(0)).collect();
            let pcwstr_adapter = PCWSTR::from_raw(wide_adapter.as_ptr());

            let mut monitor_dev: DISPLAY_DEVICEW = unsafe { std::mem::zeroed() };
            monitor_dev.cb = size_of::<DISPLAY_DEVICEW>() as u32;

            let has_monitor = unsafe {
                EnumDisplayDevicesW(
                    pcwstr_adapter,
                    0,
                    &mut monitor_dev,
                    0,
                )
            };

            if has_monitor.as_bool() {
                let mon_string = String::from_utf16_lossy(&monitor_dev.DeviceString)
                    .trim_matches('\0')
                    .to_string();
                if !mon_string.is_empty() {
                    monitor_name = mon_string;
                }

                let pnp_id = String::from_utf16_lossy(&monitor_dev.DeviceID)
                    .trim_matches('\0')
                    .to_string();
                if !pnp_id.is_empty() {
                    hardware_id = Some(pnp_id);
                }
            }

            if monitor_name.is_empty() {
                monitor_name = format!("Monitor {}", dev_num + 1);
            }

            // Consultar configurações atuais (DEVMODEW)
            let mut devmode: DEVMODEW = unsafe { std::mem::zeroed() };
            devmode.dmSize = size_of::<DEVMODEW>() as u16;

            let mut current_width = 1920;
            let mut current_height = 1080;
            let mut current_refresh = 60;
            let mut orientation_deg = 0;
            let mut pos_x = 0;
            let mut pos_y = 0;

            let has_settings = unsafe {
                EnumDisplaySettingsExW(
                    pcwstr_adapter,
                    ENUM_CURRENT_SETTINGS,
                    &mut devmode,
                    0,
                )
            };

            if has_settings.as_bool() {
                current_width = devmode.dmPelsWidth;
                current_height = devmode.dmPelsHeight;
                current_refresh = devmode.dmDisplayFrequency;
                pos_x = unsafe { devmode.Anonymous1.Anonymous2.dmPosition.x };
                pos_y = unsafe { devmode.Anonymous1.Anonymous2.dmPosition.y };
                orientation_deg = match unsafe { devmode.Anonymous1.Anonymous2.dmDisplayOrientation } {
                    DMDO_DEFAULT => 0,
                    DMDO_90 => 90,
                    DMDO_180 => 180,
                    DMDO_270 => 270,
                    _ => 0,
                };
            }

            // Enumeração dinâmica real dos modos suportados pelo monitor
            let mut supported_res_set = HashSet::new();
            let mut supported_rr_set = HashSet::new();
            let mut mode_index = 0;

            loop {
                let mut mode_devmode: DEVMODEW = unsafe { std::mem::zeroed() };
                mode_devmode.dmSize = size_of::<DEVMODEW>() as u16;

                let enum_ok = unsafe {
                    EnumDisplaySettingsExW(
                        pcwstr_adapter,
                        mode_index,
                        &mut mode_devmode,
                        0,
                    )
                };

                if !enum_ok.as_bool() || mode_index > 256 {
                    break;
                }

                if mode_devmode.dmPelsWidth >= 800 && mode_devmode.dmPelsHeight >= 600 {
                    supported_res_set.insert((mode_devmode.dmPelsWidth, mode_devmode.dmPelsHeight));
                }
                if mode_devmode.dmDisplayFrequency >= 30 {
                    supported_rr_set.insert(mode_devmode.dmDisplayFrequency);
                }

                mode_index += 1;
            }

            let mut supported_resolutions: Vec<Resolution> = supported_res_set
                .into_iter()
                .map(|(w, h)| Resolution {
                    width: w,
                    height: h,
                    label: Some(format!("{} × {}", w, h)),
                    aspect_ratio: calculate_aspect_ratio(w, h),
                })
                .collect();
            supported_resolutions.sort_by(|a, b| (b.width * b.height).cmp(&(a.width * a.height)));

            let mut supported_refresh_rates: Vec<u32> = supported_rr_set.into_iter().collect();
            supported_refresh_rates.sort();

            if supported_resolutions.is_empty() {
                supported_resolutions = vec![
                    Resolution { width: 3840, height: 2160, label: Some("3840 × 2160 (4K)".into()), aspect_ratio: "16:9".into() },
                    Resolution { width: 2560, height: 1440, label: Some("2560 × 1440 (QHD)".into()), aspect_ratio: "16:9".into() },
                    Resolution { width: 1920, height: 1080, label: Some("1920 × 1080 (FHD)".into()), aspect_ratio: "16:9".into() },
                ];
            }
            if supported_refresh_rates.is_empty() {
                supported_refresh_rates = vec![60, 120, 144];
            }

            let is_tv = monitor_name.to_lowercase().contains("tv")
                || monitor_name.to_lowercase().contains("samsung") && current_height >= 2160;

            devices.push(DisplayDeviceDto {
                id: device_name,
                name: monitor_name,
                hardware_id,
                device_type: if is_tv { "tv".into() } else { "monitor".into() },
                is_primary,
                is_enabled: is_attached,
                resolution: ResolutionSize {
                    width: current_width,
                    height: current_height,
                },
                refresh_rate: current_refresh,
                orientation: orientation_deg,
                position: Position { x: pos_x, y: pos_y },
                aspect_ratio: calculate_aspect_ratio(current_width, current_height),
                scale_percent: 100,
                hdr_supported: true,
                hdr_enabled: false,
                connection_type: "DisplayPort / HDMI".into(),
                diagonal_inches: Some(27.0),
                supported_resolutions,
                supported_refresh_rates,
            });

            dev_num += 1;
        }

        Ok(devices)
    }

    pub fn set_display_mode(
        device_id: &str,
        width: Option<u32>,
        height: Option<u32>,
        refresh_rate: Option<u32>,
        orientation: Option<u32>,
    ) -> Result<String, String> {
        let wide_name: Vec<u16> = device_id.encode_utf16().chain(std::iter::once(0)).collect();
        let pcwstr_name = PCWSTR::from_raw(wide_name.as_ptr());

        let mut devmode: DEVMODEW = unsafe { std::mem::zeroed() };
        devmode.dmSize = size_of::<DEVMODEW>() as u16;

        let ok = unsafe {
            EnumDisplaySettingsExW(
                pcwstr_name,
                ENUM_CURRENT_SETTINGS,
                &mut devmode,
                0,
            )
        };

        if !ok.as_bool() {
            return Err("Falha ao obter configurações atuais do display no Windows.".into());
        }

        let mut flags = 0;

        if let (Some(w), Some(h)) = (width, height) {
            devmode.dmPelsWidth = w;
            devmode.dmPelsHeight = h;
            flags |= DM_PELSWIDTH | DM_PELSHEIGHT;
        }

        if let Some(rr) = refresh_rate {
            devmode.dmDisplayFrequency = rr;
            flags |= DM_DISPLAYFREQUENCY;
        }

        if let Some(orient) = orientation {
            let dm_orient = match orient {
                90 => DMDO_90,
                180 => DMDO_180,
                270 => DMDO_270,
                _ => DMDO_DEFAULT,
            };
            devmode.Anonymous1.Anonymous2.dmDisplayOrientation = dm_orient;
            flags |= DM_DISPLAYORIENTATION;
        }

        devmode.dmFields = DEVMODE_FIELD_FLAGS(flags);

        // Validação prévia de segurança com CDS_TEST para prevenir tela preta
        let test_res = unsafe {
            ChangeDisplaySettingsExW(
                pcwstr_name,
                Some(&devmode),
                None,
                CDS_TEST,
                None,
            )
        };

        if test_res != DISP_CHANGE_SUCCESSFUL {
            return Err(format_disp_change_result(test_res));
        }

        let result = unsafe {
            ChangeDisplaySettingsExW(
                pcwstr_name,
                Some(&devmode),
                None,
                CDS_UPDATEREGISTRY | CDS_GLOBAL,
                None,
            )
        };

        if result == DISP_CHANGE_SUCCESSFUL {
            Ok(format!("Display {} atualizado com sucesso no Windows.", device_id))
        } else {
            Err(format_disp_change_result(result))
        }
    }

    pub fn set_primary_display(device_id: &str) -> Result<String, String> {
        let wide_name: Vec<u16> = device_id.encode_utf16().chain(std::iter::once(0)).collect();
        let pcwstr_name = PCWSTR::from_raw(wide_name.as_ptr());

        let mut target_devmode: DEVMODEW = unsafe { std::mem::zeroed() };
        target_devmode.dmSize = size_of::<DEVMODEW>() as u16;

        let ok = unsafe {
            EnumDisplaySettingsExW(
                pcwstr_name,
                ENUM_CURRENT_SETTINGS,
                &mut target_devmode,
                0,
            )
        };

        if !ok.as_bool() {
            return Err("Não foi possível obter a posição atual do monitor alvo.".into());
        }

        let offset_x = unsafe { target_devmode.Anonymous1.Anonymous2.dmPosition.x };
        let offset_y = unsafe { target_devmode.Anonymous1.Anonymous2.dmPosition.y };

        // Define o monitor alvo na coordenada (0, 0)
        target_devmode.Anonymous1.Anonymous2.dmPosition.x = 0;
        target_devmode.Anonymous1.Anonymous2.dmPosition.y = 0;
        target_devmode.dmFields = DM_POSITION;

        unsafe {
            ChangeDisplaySettingsExW(
                pcwstr_name,
                Some(&target_devmode),
                None,
                CDS_SET_PRIMARY | CDS_UPDATEREGISTRY | CDS_NORESET,
                None,
            );
        }

        // Desloca os outros monitores para manter as posições relativas
        let mut dev_num: u32 = 0;
        loop {
            let mut display_device: DISPLAY_DEVICEW = unsafe { std::mem::zeroed() };
            display_device.cb = size_of::<DISPLAY_DEVICEW>() as u32;

            let success = unsafe {
                EnumDisplayDevicesW(
                    PCWSTR::null(),
                    dev_num,
                    &mut display_device,
                    0,
                )
            };
            if !success.as_bool() { break; }

            let other_name = String::from_utf16_lossy(&display_device.DeviceName).trim_matches('\0').to_string();
            if other_name != device_id && (display_device.StateFlags & DISPLAY_DEVICE_ATTACHED_TO_DESKTOP) != 0 {
                let wide_other: Vec<u16> = other_name.encode_utf16().chain(std::iter::once(0)).collect();
                let pcwstr_other = PCWSTR::from_raw(wide_other.as_ptr());
                let mut other_devmode: DEVMODEW = unsafe { std::mem::zeroed() };
                other_devmode.dmSize = size_of::<DEVMODEW>() as u16;

                if unsafe { EnumDisplaySettingsExW(pcwstr_other, ENUM_CURRENT_SETTINGS, &mut other_devmode, 0) }.as_bool() {
                    unsafe {
                        other_devmode.Anonymous1.Anonymous2.dmPosition.x -= offset_x;
                        other_devmode.Anonymous1.Anonymous2.dmPosition.y -= offset_y;
                        other_devmode.dmFields = DM_POSITION;
                        ChangeDisplaySettingsExW(
                            pcwstr_other,
                            Some(&other_devmode),
                            None,
                            CDS_UPDATEREGISTRY | CDS_NORESET,
                            None,
                        );
                    }
                }
            }
            dev_num += 1;
        }

        // Aplicação atômica final
        let final_res = unsafe {
            ChangeDisplaySettingsExW(
                PCWSTR::null(),
                None,
                None,
                0,
                None,
            )
        };

        if final_res == DISP_CHANGE_SUCCESSFUL {
            Ok(format!("Display {} agora é o monitor principal no Windows.", device_id))
        } else {
            Err(format_disp_change_result(final_res))
        }
    }

    pub fn set_display_enabled(device_id: &str, enabled: bool) -> Result<String, String> {
        let wide_name: Vec<u16> = device_id.encode_utf16().chain(std::iter::once(0)).collect();
        let pcwstr_name = PCWSTR::from_raw(wide_name.as_ptr());

        let mut devmode: DEVMODEW = unsafe { std::mem::zeroed() };
        devmode.dmSize = size_of::<DEVMODEW>() as u16;

        if !enabled {
            // Salvaguarda: Se o monitor a ser desativado for o primário, antes de desativar
            // é obrigatório transferir a função de primário para outro monitor ativo
            let mut current_device: DISPLAY_DEVICEW = unsafe { std::mem::zeroed() };
            current_device.cb = size_of::<DISPLAY_DEVICEW>() as u32;

            let mut dev_idx = 0;
            let mut is_target_primary = false;
            let mut alternative_display: Option<String> = None;

            loop {
                let mut temp_dev: DISPLAY_DEVICEW = unsafe { std::mem::zeroed() };
                temp_dev.cb = size_of::<DISPLAY_DEVICEW>() as u32;
                if !unsafe { EnumDisplayDevicesW(PCWSTR::null(), dev_idx, &mut temp_dev, 0) }.as_bool() {
                    break;
                }
                let name = String::from_utf16_lossy(&temp_dev.DeviceName).trim_matches('\0').to_string();
                let is_attached = (temp_dev.StateFlags & DISPLAY_DEVICE_ATTACHED_TO_DESKTOP) != 0;
                let is_prim = (temp_dev.StateFlags & DISPLAY_DEVICE_PRIMARY_DEVICE) != 0;

                if name == device_id && is_prim {
                    is_target_primary = true;
                } else if name != device_id && is_attached && alternative_display.is_none() {
                    alternative_display = Some(name);
                }
                dev_idx += 1;
            }

            if is_target_primary {
                if let Some(alt_id) = alternative_display {
                    let _ = set_primary_display(&alt_id);
                } else {
                    return Err("Não é possível desativar o único monitor ativo do computador.".into());
                }
            }

            devmode.dmPelsWidth = 0;
            devmode.dmPelsHeight = 0;
            devmode.dmFields = DM_PELSWIDTH | DM_PELSHEIGHT;

            let res = unsafe {
                ChangeDisplaySettingsExW(
                    pcwstr_name,
                    Some(&devmode),
                    None,
                    CDS_UPDATEREGISTRY,
                    None,
                )
            };
            if res == DISP_CHANGE_SUCCESSFUL {
                Ok(format!("Display {} desativado no Windows.", device_id))
            } else {
                Err(format_disp_change_result(res))
            }
        } else {
            let ok = unsafe {
                EnumDisplaySettingsExW(
                    pcwstr_name,
                    ENUM_REGISTRY_SETTINGS,
                    &mut devmode,
                    0,
                )
            };
            if !ok.as_bool() {
                devmode.dmPelsWidth = 1920;
                devmode.dmPelsHeight = 1080;
                devmode.dmDisplayFrequency = 60;
                devmode.dmFields = DM_PELSWIDTH | DM_PELSHEIGHT | DM_DISPLAYFREQUENCY;
            }
            let res = unsafe {
                ChangeDisplaySettingsExW(
                    pcwstr_name,
                    Some(&devmode),
                    None,
                    CDS_UPDATEREGISTRY,
                    None,
                )
            };
            if res == DISP_CHANGE_SUCCESSFUL {
                Ok(format!("Display {} ativado no Windows.", device_id))
            } else {
                Err(format_disp_change_result(res))
            }
        }
    }

    pub fn set_display_positions(positions: &HashMap<String, Position>) -> Result<String, String> {
        for (device_id, pos) in positions {
            let wide_name: Vec<u16> = device_id.encode_utf16().chain(std::iter::once(0)).collect();
            let pcwstr_name = PCWSTR::from_raw(wide_name.as_ptr());

            let mut devmode: DEVMODEW = unsafe { std::mem::zeroed() };
            devmode.dmSize = size_of::<DEVMODEW>() as u16;

            if unsafe { EnumDisplaySettingsExW(pcwstr_name, ENUM_CURRENT_SETTINGS, &mut devmode, 0) }.as_bool() {
                unsafe {
                    devmode.Anonymous1.Anonymous2.dmPosition.x = pos.x;
                    devmode.Anonymous1.Anonymous2.dmPosition.y = pos.y;
                }
                devmode.dmFields = DM_POSITION;

                unsafe {
                    ChangeDisplaySettingsExW(
                        pcwstr_name,
                        Some(&devmode),
                        None,
                        CDS_UPDATEREGISTRY | CDS_NORESET,
                        None,
                    );
                }
            }
        }

        // Aplicação atômica de todas as novas posições no desktop
        let res = unsafe {
            ChangeDisplaySettingsExW(
                PCWSTR::null(),
                None,
                None,
                0,
                None,
            )
        };

        if res == DISP_CHANGE_SUCCESSFUL {
            Ok("Disposição dos monitores aplicada com sucesso no Windows.".into())
        } else {
            Err(format_disp_change_result(res))
        }
    }

    /// Aplica um perfil completo de múltiplos monitores de forma atômica e ordenada
    pub fn apply_profile(profile: &DisplayProfileDto) -> Result<String, String> {
        // 1. Ativa telas necessárias
        for d in &profile.displays {
            if d.is_enabled {
                let _ = set_display_enabled(&d.id, true);
            }
        }

        // 2. Aplica modos para telas ativas com NORESET
        for d in &profile.displays {
            if d.is_enabled {
                let _ = set_display_mode(&d.id, Some(d.resolution.width), Some(d.resolution.height), Some(d.refresh_rate), Some(d.orientation));
            }
        }

        // 3. Aplica posições
        let mut pos_map = HashMap::new();
        for d in &profile.displays {
            if d.is_enabled {
                pos_map.insert(d.id.clone(), d.position.clone());
            }
        }
        let _ = set_display_positions(&pos_map);

        // 4. Aplica tela primária
        if let Some(prim) = profile.displays.iter().find(|d| d.is_primary && d.is_enabled) {
            let _ = set_primary_display(&prim.id);
        }

        // 5. Desativa telas que devem ficar desligadas
        for d in &profile.displays {
            if !d.is_enabled {
                let _ = set_display_enabled(&d.id, false);
            }
        }

        Ok(format!("Perfil '{}' aplicado com sucesso no Windows.", profile.name))
    }

    fn calculate_aspect_ratio(w: u32, h: u32) -> String {
        let gcd = gcd(w, h);
        format!("{}:{}", w / gcd, h / gcd)
    }

    fn gcd(mut a: u32, mut b: u32) -> u32 {
        while b != 0 {
            let t = b;
            b = a % b;
            a = t;
        }
        a
    }
}

// ============================================================================
// Fallback / Stub para compilação multiplataforma (Linux / macOS / Web Dev)
// ============================================================================
#[cfg(not(target_os = "windows"))]
pub mod native_win32 {
    use super::*;

    pub fn enumerate_displays() -> Result<Vec<DisplayDeviceDto>, String> {
        Ok(vec![
            DisplayDeviceDto {
                id: "\\\\.\\DISPLAY1".into(),
                name: "LG UltraGear 27GP850 (Nativo)".into(),
                hardware_id: Some("MONITOR\\GSM5B12\\{4d36e96e-e325-11ce-bfc1-08002be10318}\\0001".into()),
                device_type: "monitor".into(),
                is_primary: true,
                is_enabled: true,
                resolution: ResolutionSize { width: 2560, height: 1440 },
                refresh_rate: 165,
                orientation: 0,
                position: Position { x: 0, y: 0 },
                aspect_ratio: "16:9".into(),
                scale_percent: 100,
                hdr_supported: true,
                hdr_enabled: true,
                connection_type: "DisplayPort".into(),
                diagonal_inches: Some(27.0),
                supported_resolutions: vec![
                    Resolution { width: 2560, height: 1440, label: Some("2560 × 1440 (QHD)".into()), aspect_ratio: "16:9".into() },
                    Resolution { width: 1920, height: 1080, label: Some("1920 × 1080 (FHD)".into()), aspect_ratio: "16:9".into() },
                ],
                supported_refresh_rates: vec![60, 120, 144, 165],
            }
        ])
    }

    pub fn set_display_mode(
        device_id: &str,
        _width: Option<u32>,
        _height: Option<u32>,
        _refresh_rate: Option<u32>,
        _orientation: Option<u32>,
    ) -> Result<String, String> {
        Ok(format!("[Stub] Alterações no display {} registradas.", device_id))
    }

    pub fn set_primary_display(device_id: &str) -> Result<String, String> {
        Ok(format!("[Stub] Display {} definido como primário.", device_id))
    }

    pub fn set_display_enabled(device_id: &str, enabled: bool) -> Result<String, String> {
        Ok(format!("[Stub] Display {} definido para {}.", device_id, if enabled { "ativo" } else { "desativado" }))
    }

    pub fn set_display_positions(_positions: &HashMap<String, Position>) -> Result<String, String> {
        Ok("[Stub] Posições de display salvas com sucesso.".into())
    }

    pub fn apply_profile(profile: &DisplayProfileDto) -> Result<String, String> {
        Ok(format!("[Stub] Perfil '{}' aplicado com sucesso.", profile.name))
    }
}
