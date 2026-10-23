/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Backup, Persistence & Migration Service
 * 
 * Exportação, importação e validação estrita de Cenas, Macros, Perfis e Configurações em JSON,
 * com persistência nativa em disco (%APPDATA%\com.displayhub.app) e proteção contra corrupção.
 */

import { Scene } from '../types/scene';
import { Macro } from '../types/macro';
import { DisplayProfile } from '../types/display';
import { sceneService } from './sceneService';
import { macroEngine } from './macroEngine';
import { ProfileService } from './profileService';
import { getStoredDisplayColors } from '../utils/displayColors';
import { displayService } from './displayService';

export interface DisplayHubBackupData {
  version: string;
  timestamp: number;
  appName: string;
  scenes: Scene[];
  macros: Macro[];
  customProfiles: DisplayProfile[];
  displayColors: Record<string, string>;
}

export class BackupService {
  /**
   * Coleta todos os dados do Display Hub em um objeto JSON serializável
   */
  static createBackup(): DisplayHubBackupData {
    return {
      version: '1.0.0',
      timestamp: Date.now(),
      appName: 'Display Hub',
      scenes: sceneService.getScenes(),
      macros: macroEngine.getMacros(),
      customProfiles: ProfileService.getCustomProfiles(),
      displayColors: getStoredDisplayColors(),
    };
  }

  /**
   * Dispara o download do arquivo de backup no navegador
   */
  static downloadBackupFile(): void {
    const backup = this.createBackup();
    const jsonStr = JSON.stringify(backup, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const dateStr = new Date().toISOString().slice(0, 10);
    const link = document.createElement('a');
    link.href = url;
    link.download = `display-hub-backup-${dateStr}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  /**
   * Validação estrita e restauração segura de dados de um arquivo JSON
   */
  static restoreBackup(jsonString: string): { success: boolean; message: string; summary?: string } {
    try {
      if (!jsonString || typeof jsonString !== 'string') {
        return { success: false, message: 'Arquivo de backup vazio ou inválido.' };
      }

      const data = JSON.parse(jsonString);

      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        return { success: false, message: 'Formato do arquivo de backup incorreto (esperado objeto raiz).' };
      }

      // Validação estrita de cada seção antes de aplicar qualquer alteração
      const validScenes: Scene[] = [];
      if (Array.isArray(data.scenes)) {
        for (const s of data.scenes) {
          if (s && typeof s === 'object' && typeof s.id === 'string' && typeof s.name === 'string' && Array.isArray(s.monitors)) {
            validScenes.push(s);
          }
        }
      }

      const validMacros: Macro[] = [];
      if (Array.isArray(data.macros)) {
        for (const m of data.macros) {
          if (m && typeof m === 'object' && typeof m.id === 'string' && typeof m.name === 'string' && Array.isArray(m.actions)) {
            validMacros.push(m);
          }
        }
      }

      const validProfiles: DisplayProfile[] = [];
      if (Array.isArray(data.customProfiles)) {
        for (const p of data.customProfiles) {
          if (p && typeof p === 'object' && typeof p.id === 'string' && typeof p.name === 'string') {
            validProfiles.push(p);
          }
        }
      }

      const validColors: Record<string, string> = {};
      if (data.displayColors && typeof data.displayColors === 'object' && !Array.isArray(data.displayColors)) {
        for (const [k, v] of Object.entries(data.displayColors)) {
          if (typeof k === 'string' && typeof v === 'string') {
            validColors[k] = v;
          }
        }
      }

      if (validScenes.length === 0 && validMacros.length === 0 && validProfiles.length === 0) {
        return {
          success: false,
          message: 'O arquivo não contém configurações válidas do Display Hub (nenhuma cena ou macro reconhecida).',
        };
      }

      // 1. Restaurar Cenas validadas
      if (validScenes.length > 0) {
        localStorage.setItem('display_hub_scenes_v2', JSON.stringify(validScenes));
      }

      // 2. Restaurar Macros validadas
      if (validMacros.length > 0) {
        localStorage.setItem('display_hub_macros_v2', JSON.stringify(validMacros));
      }

      // 3. Restaurar Perfis Customizados validados
      if (validProfiles.length > 0) {
        localStorage.setItem('display_hub_saved_profiles_v1', JSON.stringify(validProfiles));
      }

      // 4. Restaurar Cores validadas
      if (Object.keys(validColors).length > 0) {
        localStorage.setItem('display_hub_custom_display_colors_v1', JSON.stringify(validColors));
      }

      // Sincronizar com armazenamento nativo em disco (%APPDATA%) se em ambiente nativo
      this.syncToNativeDisk().catch((err) => console.warn('Erro ao sincronizar backup com disco nativo:', err));

      return {
        success: true,
        message: 'Backup validado e restaurado com segurança!',
        summary: `${validScenes.length} cenas, ${validMacros.length} macros e ${validProfiles.length} perfis restaurados.`,
      };
    } catch (e: any) {
      return {
        success: false,
        message: `Falha ao processar arquivo de backup: ${e?.message || 'Erro de sintaxe JSON'}`,
      };
    }
  }

  /**
   * Grava os dados completos no disco rígido do Windows (%APPDATA%) via backend Rust
   */
  static async syncToNativeDisk(): Promise<void> {
    if (displayService.isNative()) {
      try {
        const backup = this.createBackup();
        await displayService.saveAppData(JSON.stringify(backup, null, 2));
      } catch (e) {
        console.warn('Não foi possível gravar no disco nativo:', e);
      }
    }
  }

  /**
   * Lê do disco rígido nativo se o cache do navegador estiver vazio
   */
  static async syncFromNativeDisk(): Promise<boolean> {
    if (!displayService.isNative()) return false;
    try {
      const content = await displayService.loadAppData();
      if (content && content.trim().length > 0) {
        // Se o localStorage local estiver vazio ou com defaults, restaura do disco
        const hasLocalScenes = Boolean(localStorage.getItem('display_hub_scenes_v2'));
        if (!hasLocalScenes) {
          const res = this.restoreBackup(content);
          return res.success;
        }
      }
    } catch (e) {
      console.warn('Erro ao ler dados do disco nativo:', e);
    }
    return false;
  }
}
