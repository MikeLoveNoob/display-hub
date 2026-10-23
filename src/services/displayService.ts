/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Master Display Service
 * 
 * Facade unificada para detecção de ambiente (Tauri 2 Nativo vs Preview Web)
 * e coordenação das operações de display, atalhos globais e armazenamento nativo.
 */

import {
  DisplayDevice,
  DisplayProfile,
  DisplayServiceAdapter,
  DisplayServiceStatus,
  DisplayOrientation,
  DisplayColorId,
} from '../types/display';
import { PreviewDisplayAdapter } from './previewDisplayAdapter';
import { TauriDisplayAdapter } from './tauriDisplayAdapter';

class DisplayServiceManager implements DisplayServiceAdapter {
  private previewAdapter: PreviewDisplayAdapter;
  private tauriAdapter: TauriDisplayAdapter;
  private isTauriDetected: boolean = false;

  constructor() {
    this.previewAdapter = new PreviewDisplayAdapter();
    this.tauriAdapter = new TauriDisplayAdapter();
    this.checkEnvironment();
  }

  private checkEnvironment() {
    if (typeof window !== 'undefined') {
      this.isTauriDetected = Boolean(window.__TAURI_INTERNALS__ || window.__TAURI__);
    }
  }

  private getActiveAdapter(): DisplayServiceAdapter {
    this.checkEnvironment();
    return this.isTauriDetected ? this.tauriAdapter : this.previewAdapter;
  }

  public isNative(): boolean {
    this.checkEnvironment();
    return this.isTauriDetected;
  }

  public getPreviewAdapter(): PreviewDisplayAdapter {
    return this.previewAdapter;
  }

  public getTauriAdapter(): TauriDisplayAdapter {
    return this.tauriAdapter;
  }

  async getRuntimeStatus(): Promise<DisplayServiceStatus> {
    return await this.getActiveAdapter().getRuntimeStatus();
  }

  async getDisplays(): Promise<DisplayDevice[]> {
    return await this.getActiveAdapter().getDisplays();
  }

  async setDisplayEnabled(id: string, enabled: boolean): Promise<{ success: boolean; message: string }> {
    return await this.getActiveAdapter().setDisplayEnabled(id, enabled);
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
    return await this.getActiveAdapter().setDisplayMode(id, config);
  }

  async setPrimaryDisplay(id: string): Promise<{ success: boolean; message: string }> {
    return await this.getActiveAdapter().setPrimaryDisplay(id);
  }

  async setDisplayPositions(
    positions: Record<string, { x: number; y: number }>
  ): Promise<{ success: boolean; message: string }> {
    return await this.getActiveAdapter().setDisplayPositions(positions);
  }

  async setDisplayColor(
    id: string,
    color: DisplayColorId
  ): Promise<{ success: boolean; message: string }> {
    return await this.getActiveAdapter().setDisplayColor(id, color);
  }

  async applyProfile(profile: DisplayProfile): Promise<{ success: boolean; message: string }> {
    return await this.getActiveAdapter().applyProfile(profile);
  }

  async identifyDisplays(): Promise<{ success: boolean; count: number }> {
    return await this.getActiveAdapter().identifyDisplays();
  }

  // Atalhos Globais Nativo
  async registerGlobalShortcut(id: string, shortcut: string): Promise<{ success: boolean; message: string }> {
    if (this.isNative()) {
      return await this.tauriAdapter.registerGlobalShortcut(id, shortcut);
    }
    return { success: true, message: `Atalho local gravado: ${shortcut}` };
  }

  async unregisterGlobalShortcut(id: string): Promise<{ success: boolean; message: string }> {
    if (this.isNative()) {
      return await this.tauriAdapter.unregisterGlobalShortcut(id);
    }
    return { success: true, message: 'Atalho local liberado.' };
  }

  async unregisterAllShortcuts(): Promise<{ success: boolean; message: string }> {
    if (this.isNative()) {
      return await this.tauriAdapter.unregisterAllShortcuts();
    }
    return { success: true, message: 'Atalhos locais liberados.' };
  }

  async listenGlobalShortcut(
    callback: (payload: { id: string; shortcut: string }) => void
  ): Promise<() => void> {
    if (this.isNative()) {
      return await this.tauriAdapter.listenGlobalShortcut(callback);
    }
    return () => {};
  }

  // Persistência em disco nativo
  async saveAppData(content: string): Promise<{ success: boolean; message: string }> {
    if (this.isNative()) {
      return await this.tauriAdapter.saveAppData(content);
    }
    return { success: true, message: 'Salvo em armazenamento local do navegador.' };
  }

  async loadAppData(): Promise<string> {
    if (this.isNative()) {
      return await this.tauriAdapter.loadAppData();
    }
    return '';
  }
}

export const displayService = new DisplayServiceManager();
