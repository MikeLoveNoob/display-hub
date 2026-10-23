/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Tauri 2 Native Display Adapter
 * 
 * Conecta a interface React aos comandos Rust nativos (Win32 CCD / GDI e RegisterHotKey)
 * via invoke e event listener do Tauri 2.
 */

import {
  DisplayDevice,
  DisplayProfile,
  DisplayServiceAdapter,
  DisplayServiceStatus,
  DisplayOrientation,
  DisplayColorId,
} from '../types/display';
import { saveStoredDisplayColor, getStoredDisplayColors } from '../utils/displayColors';

// Tipagem segura para a janela do Tauri
declare global {
  interface Window {
    __TAURI_INTERNALS__?: unknown;
    __TAURI__?: unknown;
  }
}

export class TauriDisplayAdapter implements DisplayServiceAdapter {
  private async getInvoke() {
    if (typeof window === 'undefined' || (!window.__TAURI_INTERNALS__ && !window.__TAURI__)) {
      throw new Error('Ambiente Tauri 2 não detectado.');
    }
    const { invoke } = await import('@tauri-apps/api/core');
    return invoke;
  }

  async getRuntimeStatus(): Promise<DisplayServiceStatus> {
    try {
      const invoke = await this.getInvoke();
      const info = await invoke<{ version: string; is_windows: boolean }>('get_system_info');
      return {
        runtime: 'tauri-native',
        isNative: true,
        backendVersion: info.version || 'Tauri 2 (Rust)',
        message: 'Conectado diretamente ao subsistema de vídeo nativo do Windows (Win32 GDI / CCD) com suporte a atalhos globais.',
        lastSyncTimestamp: Date.now(),
      };
    } catch {
      return {
        runtime: 'web-preview',
        isNative: false,
        backendVersion: 'Nativo não conectado',
        message: 'Aplicativo executando em modo visual simulado (Web). Exporte e compile via Tauri para controle real do Windows.',
        lastSyncTimestamp: Date.now(),
      };
    }
  }

  async getDisplays(): Promise<DisplayDevice[]> {
    const invoke = await this.getInvoke();
    const list = await invoke<DisplayDevice[]>('get_displays');
    const storedColors = getStoredDisplayColors();
    return list.map((d, idx) => ({
      ...d,
      color: storedColors[d.id] || d.color || (idx === 0 ? 'sky' : idx === 1 ? 'purple' : 'emerald'),
    }));
  }

  async setDisplayColor(
    id: string,
    color: DisplayColorId
  ): Promise<{ success: boolean; message: string }> {
    saveStoredDisplayColor(id, color);
    return {
      success: true,
      message: 'Cor de identificação atualizada.',
    };
  }

  async setDisplayEnabled(id: string, enabled: boolean): Promise<{ success: boolean; message: string }> {
    const invoke = await this.getInvoke();
    return await invoke<{ success: boolean; message: string }>('set_display_enabled', { id, enabled });
  }

  async setDisplayMode(
    id: string,
    config: {
      resolution?: { width: number; height: number };
      refreshRate?: number;
      orientation?: DisplayOrientation;
      scalePercent?: number;
      hdrEnabled?: boolean;
    }
  ): Promise<{ success: boolean; message: string }> {
    const invoke = await this.getInvoke();
    return await invoke<{ success: boolean; message: string }>('set_display_mode', {
      id,
      width: config.resolution?.width,
      height: config.resolution?.height,
      refreshRate: config.refreshRate,
      orientation: config.orientation,
      scalePercent: config.scalePercent,
      hdrEnabled: config.hdrEnabled,
    });
  }

  async setPrimaryDisplay(id: string): Promise<{ success: boolean; message: string }> {
    const invoke = await this.getInvoke();
    return await invoke<{ success: boolean; message: string }>('set_primary_display', { id });
  }

  async setDisplayPositions(
    positions: Record<string, { x: number; y: number }>
  ): Promise<{ success: boolean; message: string }> {
    const invoke = await this.getInvoke();
    return await invoke<{ success: boolean; message: string }>('set_display_positions', { positions });
  }

  async applyProfile(profile: DisplayProfile): Promise<{ success: boolean; message: string }> {
    const invoke = await this.getInvoke();
    return await invoke<{ success: boolean; message: string }>('apply_profile', { profile });
  }

  async identifyDisplays(): Promise<{ success: boolean; count: number }> {
    const invoke = await this.getInvoke();
    return await invoke<{ success: boolean; count: number }>('identify_displays');
  }

  // Atalhos Globais Nativo do Windows (Win32 RegisterHotKey)
  async registerGlobalShortcut(id: string, shortcut: string): Promise<{ success: boolean; message: string }> {
    try {
      const invoke = await this.getInvoke();
      return await invoke<{ success: boolean; message: string }>('register_global_shortcut', { id, shortcut });
    } catch (err: any) {
      return { success: false, message: err?.message || 'Falha ao registrar atalho global no backend.' };
    }
  }

  async unregisterGlobalShortcut(id: string): Promise<{ success: boolean; message: string }> {
    try {
      const invoke = await this.getInvoke();
      return await invoke<{ success: boolean; message: string }>('unregister_global_shortcut', { id });
    } catch (err: any) {
      return { success: false, message: err?.message || 'Falha ao liberar atalho no backend.' };
    }
  }

  async unregisterAllShortcuts(): Promise<{ success: boolean; message: string }> {
    try {
      const invoke = await this.getInvoke();
      return await invoke<{ success: boolean; message: string }>('unregister_all_shortcuts');
    } catch (err: any) {
      return { success: false, message: err?.message || 'Falha ao liberar atalhos no backend.' };
    }
  }

  async listenGlobalShortcut(
    callback: (payload: { id: string; shortcut: string }) => void
  ): Promise<() => void> {
    if (typeof window === 'undefined' || (!window.__TAURI_INTERNALS__ && !window.__TAURI__)) {
      return () => {};
    }
    try {
      const { listen } = await import('@tauri-apps/api/event');
      const unlisten = await listen<{ id: string; shortcut: string }>('global-shortcut-triggered', (event) => {
        callback(event.payload);
      });
      return unlisten;
    } catch (e) {
      console.warn('Não foi possível registrar listener de eventos Tauri:', e);
      return () => {};
    }
  }

  // Persistência em disco nativo (%APPDATA% no Windows)
  async saveAppData(content: string): Promise<{ success: boolean; message: string }> {
    try {
      const invoke = await this.getInvoke();
      return await invoke<{ success: boolean; message: string }>('save_app_data', { content });
    } catch (err: any) {
      return { success: false, message: err?.message || 'Falha ao salvar dados no disco nativo.' };
    }
  }

  async loadAppData(): Promise<string> {
    try {
      const invoke = await this.getInvoke();
      return await invoke<string>('load_app_data');
    } catch {
      return '';
    }
  }
}
