/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Type Definitions
 * Tipos e interfaces estritas para o gerenciamento de displays no Windows
 */

export type DisplayColorId =
  | 'sky'
  | 'purple'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'orange'
  | 'cyan'
  | 'indigo';

export type DeviceKind = 'monitor' | 'tv' | 'projector' | 'virtual';

export type DisplayOrientation = 0 | 90 | 180 | 270;

export interface Resolution {
  width: number;
  height: number;
  label?: string;
  aspectRatio: string;
}

export interface DisplayDevice {
  /** Identificador único do dispositivo no Windows (ex: \\.\DISPLAY1) */
  id: string;
  /** Identificador de hardware persistente PnP (ex: MONITOR\GSM5B12\...) */
  hardwareId?: string;
  /** Nome amigável do modelo (ex: LG UltraGear 27GP850, Samsung Neo QLED 55") */
  name: string;
  /** Tipo de equipamento */
  deviceType: DeviceKind;
  /** Se este monitor é a tela primária do Windows */
  isPrimary: boolean;
  /** Se o monitor está ativo/ligado no espaço de trabalho */
  isEnabled: boolean;
  /** Resolução atualmente ativa */
  resolution: {
    width: number;
    height: number;
  };
  /** Taxa de atualização ativa em Hertz */
  refreshRate: number;
  /** Orientação do display em graus (0 = Paisagem, 90 = Retrato, 180 = Invertido, 270 = Retrato Invertido) */
  orientation: DisplayOrientation;
  /** Coordenadas relativas no desktop virtual do Windows */
  position: {
    x: number;
    y: number;
  };
  /** Proporção da tela (ex: 16:9, 21:9, 16:10, 32:9) */
  aspectRatio: string;
  /** Escala do Windows (DPI scaling, ex: 100, 125, 150, 200) */
  scalePercent: number;
  /** Suporte a HDR */
  hdrSupported: boolean;
  /** Estado atual do HDR */
  hdrEnabled: boolean;
  /** Cor personalizada de identificação visual da tela */
  color?: DisplayColorId;
  /** Tipo de conexão física (DisplayPort, HDMI, USB-C, etc.) */
  connectionType: 'DisplayPort' | 'HDMI' | 'USB-C / Thunderbolt' | 'Wireless';
  /** Tamanho físico aproximado em polegadas */
  diagonalInches?: number;
  /** Lista de resoluções suportadas pelo driver EDID */
  supportedResolutions: Resolution[];
  /** Lista de frequências suportadas em Hz */
  supportedRefreshRates: number[];
}

export interface ProfileDisplaySetting {
  id: string;
  isEnabled: boolean;
  isPrimary: boolean;
  resolution: {
    width: number;
    height: number;
  };
  refreshRate: number;
  orientation: DisplayOrientation;
  position: {
    x: number;
    y: number;
  };
  hdrEnabled?: boolean;
}

export interface DisplayProfile {
  id: string;
  name: string;
  description: string;
  iconName: 'briefcase' | 'gamepad' | 'tv' | 'sliders';
  isBuiltIn: boolean;
  displays: ProfileDisplaySetting[];
}

export type BackendRuntime = 'tauri-native' | 'web-preview';

export interface DisplayServiceStatus {
  runtime: BackendRuntime;
  isNative: boolean;
  backendVersion: string;
  message: string;
  lastSyncTimestamp: number;
}

export interface DisplayServiceAdapter {
  getRuntimeStatus(): Promise<DisplayServiceStatus>;
  getDisplays(): Promise<DisplayDevice[]>;
  setDisplayEnabled(id: string, enabled: boolean): Promise<{ success: boolean; message: string }>;
  setDisplayMode(
    id: string,
    config: {
      resolution?: { width: number; height: number };
      refreshRate?: number;
      orientation?: DisplayOrientation;
      scalePercent?: number;
      hdrEnabled?: boolean;
    }
  ): Promise<{ success: boolean; message: string }>;
  setPrimaryDisplay(id: string): Promise<{ success: boolean; message: string }>;
  setDisplayPositions(
    positions: Record<string, { x: number; y: number }>
  ): Promise<{ success: boolean; message: string }>;
  setDisplayColor(
    id: string,
    color: DisplayColorId
  ): Promise<{ success: boolean; message: string }>;
  applyProfile(profile: DisplayProfile): Promise<{ success: boolean; message: string }>;
  identifyDisplays(): Promise<{ success: boolean; count: number }>;
}
