/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Preview Display Adapter (Ambiente Web / Simulado)
 * 
 * Implementa a interface DisplayServiceAdapter para execução no navegador/ambiente de desenvolvimento.
 * Identifica explicitamente o modo simulado em memória/localStorage para testes visuais.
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

const STORAGE_KEY = 'display_hub_simulated_devices_v1';
const PROFILES_STORAGE_KEY = 'display_hub_custom_profiles_v1';

const INITIAL_DISPLAYS: DisplayDevice[] = [
  {
    id: '\\\\.\\DISPLAY1',
    name: 'LG UltraGear 27GP850',
    deviceType: 'monitor',
    isPrimary: true,
    isEnabled: true,
    color: 'sky',
    resolution: { width: 2560, height: 1440 },
    refreshRate: 165,
    orientation: 0,
    position: { x: 0, y: 0 },
    aspectRatio: '16:9',
    scalePercent: 100,
    hdrSupported: true,
    hdrEnabled: true,
    connectionType: 'DisplayPort',
    diagonalInches: 27,
    supportedResolutions: [
      { width: 2560, height: 1440, label: '2560 × 1440 (QHD Recomendado)', aspectRatio: '16:9' },
      { width: 1920, height: 1080, label: '1920 × 1080 (FHD)', aspectRatio: '16:9' },
      { width: 1280, height: 720, label: '1280 × 720 (HD)', aspectRatio: '16:9' },
    ],
    supportedRefreshRates: [60, 100, 120, 144, 165],
  },
  {
    id: '\\\\.\\DISPLAY2',
    name: 'Dell UltraSharp U2723QE',
    deviceType: 'monitor',
    isPrimary: false,
    isEnabled: true,
    color: 'purple',
    resolution: { width: 3840, height: 2160 },
    refreshRate: 60,
    orientation: 0,
    position: { x: 2560, y: 0 },
    aspectRatio: '16:9',
    scalePercent: 150,
    hdrSupported: true,
    hdrEnabled: false,
    connectionType: 'USB-C / Thunderbolt',
    diagonalInches: 27,
    supportedResolutions: [
      { width: 3840, height: 2160, label: '3840 × 2160 (4K UHD Nativo)', aspectRatio: '16:9' },
      { width: 2560, height: 1440, label: '2560 × 1440 (QHD)', aspectRatio: '16:9' },
      { width: 1920, height: 1080, label: '1920 × 1080 (FHD)', aspectRatio: '16:9' },
    ],
    supportedRefreshRates: [30, 50, 59.94, 60],
  },
  {
    id: '\\\\.\\DISPLAY3',
    name: 'Samsung Neo QLED 55" (TV Sala)',
    deviceType: 'tv',
    isPrimary: false,
    isEnabled: false,
    color: 'emerald',
    resolution: { width: 3840, height: 2160 },
    refreshRate: 120,
    orientation: 0,
    position: { x: 0, y: -2160 },
    aspectRatio: '16:9',
    scalePercent: 200,
    hdrSupported: true,
    hdrEnabled: true,
    connectionType: 'HDMI',
    diagonalInches: 55,
    supportedResolutions: [
      { width: 3840, height: 2160, label: '3840 × 2160 (4K UHD 120Hz)', aspectRatio: '16:9' },
      { width: 2560, height: 1440, label: '2560 × 1440', aspectRatio: '16:9' },
      { width: 1920, height: 1080, label: '1920 × 1080', aspectRatio: '16:9' },
    ],
    supportedRefreshRates: [24, 30, 60, 100, 120],
  },
];

export class PreviewDisplayAdapter implements DisplayServiceAdapter {
  private displays: DisplayDevice[];

  constructor() {
    this.displays = this.loadFromStorage();
  }

  private loadFromStorage(): DisplayDevice[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed: DisplayDevice[] = JSON.parse(stored);
        const storedColors = getStoredDisplayColors();
        return parsed.map((d, idx) => ({
          ...d,
          color: storedColors[d.id] || d.color || (idx === 0 ? 'sky' : idx === 1 ? 'purple' : 'emerald'),
        }));
      }
    } catch (e) {
      console.warn('Erro ao ler cache do preview:', e);
    }
    const defaults = JSON.parse(JSON.stringify(INITIAL_DISPLAYS));
    const storedColors = getStoredDisplayColors();
    return defaults.map((d: DisplayDevice, idx: number) => ({
      ...d,
      color: storedColors[d.id] || d.color || (idx === 0 ? 'sky' : idx === 1 ? 'purple' : 'emerald'),
    }));
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.displays));
    } catch (e) {
      console.warn('Erro ao salvar cache do preview:', e);
    }
  }

  async getRuntimeStatus(): Promise<DisplayServiceStatus> {
    return {
      runtime: 'web-preview',
      isNative: false,
      backendVersion: 'v0.1.0-simulated-preview',
      message: 'Executando em modo de simulação visual (Navegador). No aplicativo Tauri compilado para Windows, as chamadas utilizam a API nativa Win32 (EnumDisplaySettings / ChangeDisplaySettingsEx).',
      lastSyncTimestamp: Date.now(),
    };
  }

  async getDisplays(): Promise<DisplayDevice[]> {
    return JSON.parse(JSON.stringify(this.displays));
  }

  async setDisplayEnabled(id: string, enabled: boolean): Promise<{ success: boolean; message: string }> {
    const display = this.displays.find((d) => d.id === id);
    if (!display) {
      return { success: false, message: `Dispositivo ${id} não encontrado.` };
    }

    // Se estiver desativando o monitor primário, deve definir outro como primário primeiro
    if (!enabled && display.isPrimary) {
      const anotherActive = this.displays.find((d) => d.id !== id && d.isEnabled);
      if (anotherActive) {
        anotherActive.isPrimary = true;
      } else {
        return {
          success: false,
          message: 'Não é possível desativar o único monitor ativo.',
        };
      }
      display.isPrimary = false;
    }

    display.isEnabled = enabled;
    this.saveToStorage();

    return {
      success: true,
      message: `[Simulação] Display "${display.name}" foi ${enabled ? 'ativado' : 'desativado'}.`,
    };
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
    const display = this.displays.find((d) => d.id === id);
    if (!display) {
      return { success: false, message: `Dispositivo ${id} não encontrado.` };
    }

    if (config.resolution) {
      display.resolution = { ...config.resolution };
      // Ajustar aspectRatio aproximado
      const ratio = config.resolution.width / config.resolution.height;
      if (Math.abs(ratio - 16 / 9) < 0.05) display.aspectRatio = '16:9';
      else if (Math.abs(ratio - 16 / 10) < 0.05) display.aspectRatio = '16:10';
      else if (Math.abs(ratio - 21 / 9) < 0.1) display.aspectRatio = '21:9';
      else if (Math.abs(ratio - 32 / 9) < 0.1) display.aspectRatio = '32:9';
      else if (Math.abs(ratio - 4 / 3) < 0.05) display.aspectRatio = '4:3';
    }

    if (config.refreshRate !== undefined) {
      display.refreshRate = config.refreshRate;
    }

    if (config.orientation !== undefined) {
      display.orientation = config.orientation;
    }

    if (config.scalePercent !== undefined) {
      display.scalePercent = config.scalePercent;
    }

    if (config.hdrEnabled !== undefined) {
      display.hdrEnabled = config.hdrEnabled;
    }

    this.saveToStorage();

    return {
      success: true,
      message: `[Simulação] Configurações de "${display.name}" atualizadas.`,
    };
  }

  async setPrimaryDisplay(id: string): Promise<{ success: boolean; message: string }> {
    const target = this.displays.find((d) => d.id === id);
    if (!target) {
      return { success: false, message: `Display ${id} não encontrado.` };
    }

    if (!target.isEnabled) {
      target.isEnabled = true;
    }

    this.displays.forEach((d) => {
      d.isPrimary = d.id === id;
    });

    this.saveToStorage();
    return {
      success: true,
      message: `[Simulação] "${target.name}" agora é o monitor principal.`,
    };
  }

  async setDisplayPositions(
    positions: Record<string, { x: number; y: number }>
  ): Promise<{ success: boolean; message: string }> {
    for (const [id, pos] of Object.entries(positions)) {
      const display = this.displays.find((d) => d.id === id);
      if (display) {
        display.position = { ...pos };
      }
    }
    this.saveToStorage();
    return {
      success: true,
      message: '[Simulação] Posições relativas salvas.',
    };
  }

  async setDisplayColor(
    id: string,
    color: DisplayColorId
  ): Promise<{ success: boolean; message: string }> {
    const display = this.displays.find((d) => d.id === id);
    if (!display) {
      return { success: false, message: `Display ${id} não encontrado.` };
    }
    display.color = color;
    saveStoredDisplayColor(id, color);
    this.saveToStorage();
    return {
      success: true,
      message: `Cor de identificação de "${display.name}" atualizada.`,
    };
  }

  async applyProfile(profile: DisplayProfile): Promise<{ success: boolean; message: string }> {
    for (const pSetting of profile.displays) {
      const target = this.displays.find((d) => d.id === pSetting.id);
      if (target) {
        target.isEnabled = pSetting.isEnabled;
        target.isPrimary = pSetting.isPrimary;
        target.resolution = { ...pSetting.resolution };
        target.refreshRate = pSetting.refreshRate;
        target.orientation = pSetting.orientation;
        target.position = { ...pSetting.position };
        if (pSetting.hdrEnabled !== undefined) {
          target.hdrEnabled = pSetting.hdrEnabled;
        }
      }
    }
    this.saveToStorage();
    return {
      success: true,
      message: `[Simulação] Perfil "${profile.name}" aplicado com sucesso.`,
    };
  }

  async identifyDisplays(): Promise<{ success: boolean; count: number }> {
    return {
      success: true,
      count: this.displays.filter((d) => d.isEnabled).length,
    };
  }

  resetToDefault(): DisplayDevice[] {
    this.displays = JSON.parse(JSON.stringify(INITIAL_DISPLAYS));
    this.saveToStorage();
    return this.displays;
  }
}
