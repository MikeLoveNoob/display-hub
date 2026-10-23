/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Macro Execution Engine & Repository
 * Motor de execução de automações e gerenciador de regras personalizadas
 */

import {
  Macro,
  MacroStep,
  MacroCondition,
  MacroExecutionLog,
  MacroCategory,
  MacroActionType,
} from '../types/macro';
import { displayService } from './displayService';
import { DisplayDevice, DisplayProfile } from '../types/display';
import { ProfileService } from './profileService';

const MACROS_STORAGE_KEY = 'display_hub_macros_v2';
const MACRO_HISTORY_STORAGE_KEY = 'display_hub_macro_history_v2';

export const STARTER_MACROS: Macro[] = [
  {
    id: 'macro_tv_cinema',
    name: 'Ativar Modo Cinema na TV 4K',
    description: 'Ativa a TV da sala em 4K 120Hz com HDR, define como principal e coloca os monitores da mesa em repouso.',
    category: 'TV & Cinema',
    iconName: 'tv',
    color: 'purple',
    isEnabled: true,
    triggers: [
      { type: 'manual', label: 'Clique manual' },
      { type: 'shortcut', label: 'Atalho Ctrl+Alt+T', config: { shortcutKey: 'Ctrl+Alt+T' } },
    ],
    steps: [
      {
        id: 'step_1',
        name: 'Ligar TV da Sala',
        actionType: 'set_display_power',
        params: { displayId: '\\\\.\\DISPLAY3', enabled: true },
        isEnabled: true,
        onError: 'continue',
        comment: 'Garante que o sinal HDMI seja acionado',
      },
      {
        id: 'step_2',
        name: 'Configurar TV em 4K 120Hz com HDR',
        actionType: 'set_resolution',
        params: { displayId: '\\\\.\\DISPLAY3', width: 3840, height: 2160, refreshRate: 120, hdrEnabled: true },
        isEnabled: true,
        onError: 'continue',
      },
      {
        id: 'step_3',
        name: 'Definir TV como Monitor Principal',
        actionType: 'set_primary_display',
        params: { displayId: '\\\\.\\DISPLAY3' },
        isEnabled: true,
        onError: 'continue',
      },
      {
        id: 'step_4',
        name: 'Aguardar Estabilização HDMI',
        actionType: 'delay',
        params: { ms: 600 },
        isEnabled: true,
        onError: 'continue',
        comment: 'Pausa para evitar conflito de handshake HDMI',
      },
      {
        id: 'step_5',
        name: 'Desligar Telas da Mesa',
        actionType: 'set_multiple_displays_power',
        params: { displayIds: ['\\\\.\\DISPLAY1', '\\\\.\\DISPLAY2'], enabled: false },
        isEnabled: true,
        onError: 'continue',
      },
    ],
    executionHistory: [],
    createdAt: Date.now() - 86400000,
    updatedAt: Date.now() - 86400000,
  },
  {
    id: 'macro_gaming_focus',
    name: 'Otimizar para Jogos Competitivos',
    description: 'Eleva a frequência do monitor principal para 165Hz e suspende monitores secundários para menor latência de GPU.',
    category: 'Jogos',
    iconName: 'gamepad',
    color: 'emerald',
    isEnabled: true,
    triggers: [
      { type: 'manual', label: 'Clique manual' },
      { type: 'shortcut', label: 'Atalho Ctrl+Alt+G', config: { shortcutKey: 'Ctrl+Alt+G' } },
    ],
    steps: [
      {
        id: 'step_g1',
        name: 'Definir Monitor 1 para 165Hz',
        actionType: 'set_refresh_rate',
        params: { displayId: '\\\\.\\DISPLAY1', refreshRate: 165 },
        isEnabled: true,
        onError: 'continue',
      },
      {
        id: 'step_g2',
        name: 'Definir Monitor 1 como Principal',
        actionType: 'set_primary_display',
        params: { displayId: '\\\\.\\DISPLAY1' },
        isEnabled: true,
        onError: 'continue',
      },
      {
        id: 'step_g3',
        name: 'Desativar Telas Secundárias',
        actionType: 'set_multiple_displays_power',
        params: { displayIds: ['\\\\.\\DISPLAY2', '\\\\.\\DISPLAY3'], enabled: false },
        isEnabled: true,
        onError: 'continue',
      },
    ],
    executionHistory: [],
    createdAt: Date.now() - 43200000,
    updatedAt: Date.now() - 43200000,
  },
  {
    id: 'macro_workstation_restore',
    name: 'Restaurar Estação de Trabalho Dupla',
    description: 'Ativa monitores duplos de produtividade, alinha em linha contínua e desliga a TV da sala.',
    category: 'Produtividade',
    iconName: 'briefcase',
    color: 'sky',
    isEnabled: true,
    triggers: [
      { type: 'manual', label: 'Clique manual' },
      { type: 'startup', label: 'Ao iniciar o sistema' },
    ],
    steps: [
      {
        id: 'step_w1',
        name: 'Ativar Monitores de Mesa',
        actionType: 'set_multiple_displays_power',
        params: { displayIds: ['\\\\.\\DISPLAY1', '\\\\.\\DISPLAY2'], enabled: true },
        isEnabled: true,
        onError: 'continue',
      },
      {
        id: 'step_w2',
        name: 'Desligar TV da Sala',
        actionType: 'set_display_power',
        params: { displayId: '\\\\.\\DISPLAY3', enabled: false },
        isEnabled: true,
        onError: 'continue',
      },
      {
        id: 'step_w3',
        name: 'Alinhar Monitores em Linha Horizontal',
        actionType: 'align_displays_row',
        params: {},
        isEnabled: true,
        onError: 'continue',
      },
      {
        id: 'step_w4',
        name: 'Definir Monitor 1 como Principal',
        actionType: 'set_primary_display',
        params: { displayId: '\\\\.\\DISPLAY1' },
        isEnabled: true,
        onError: 'continue',
      },
    ],
    executionHistory: [],
    createdAt: Date.now() - 20000000,
    updatedAt: Date.now() - 20000000,
  },
];

export class MacroEngine {
  private macros: Macro[] = [];
  private runtimeVariables: Record<string, any> = {};

  constructor() {
    this.macros = this.loadMacros();
  }

  private loadMacros(): Macro[] {
    try {
      const stored = localStorage.getItem(MACROS_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.warn('Erro ao ler macros salvas:', e);
    }
    return JSON.parse(JSON.stringify(STARTER_MACROS));
  }

  public saveMacros(): void {
    try {
      localStorage.setItem(MACROS_STORAGE_KEY, JSON.stringify(this.macros));
    } catch (e) {
      console.warn('Erro ao salvar macros:', e);
    }
  }

  public getMacros(): Macro[] {
    return this.macros;
  }

  public getMacroById(id: string): Macro | undefined {
    return this.macros.find((m) => m.id === id);
  }

  public saveMacro(macro: Macro): void {
    const index = this.macros.findIndex((m) => m.id === macro.id);
    if (index >= 0) {
      this.macros[index] = { ...macro, updatedAt: Date.now() };
    } else {
      this.macros.push({ ...macro, createdAt: Date.now(), updatedAt: Date.now() });
    }
    this.saveMacros();
  }

  public deleteMacro(id: string): void {
    this.macros = this.macros.filter((m) => m.id !== id);
    this.saveMacros();
  }

  public duplicateMacro(id: string): Macro | null {
    const original = this.macros.find((m) => m.id === id);
    if (!original) return null;

    const copy: Macro = {
      ...JSON.parse(JSON.stringify(original)),
      id: `macro_${Date.now()}`,
      name: `${original.name} (Cópia)`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      executionHistory: [],
    };

    this.macros.push(copy);
    this.saveMacros();
    return copy;
  }

  /**
   * Avalia uma condição contra o estado real dos displays ou variáveis de ambiente
   */
  public evaluateCondition(
    condition: MacroCondition,
    displays: DisplayDevice[],
    lastStepSuccess: boolean
  ): boolean {
    const targetDisplay = condition.targetDisplayId
      ? displays.find((d) => d.id === condition.targetDisplayId)
      : undefined;

    let actualValue: any;

    switch (condition.field) {
      case 'display_is_enabled':
        actualValue = targetDisplay ? targetDisplay.isEnabled : false;
        break;
      case 'display_is_primary':
        actualValue = targetDisplay ? targetDisplay.isPrimary : false;
        break;
      case 'display_resolution_width':
        actualValue = targetDisplay ? targetDisplay.resolution.width : 0;
        break;
      case 'display_refresh_rate':
        actualValue = targetDisplay ? targetDisplay.refreshRate : 0;
        break;
      case 'display_orientation':
        actualValue = targetDisplay ? targetDisplay.orientation : 0;
        break;
      case 'display_is_tv':
        actualValue = targetDisplay ? targetDisplay.deviceType === 'tv' : false;
        break;
      case 'last_step_success':
        actualValue = lastStepSuccess;
        break;
      case 'variable':
        actualValue = condition.variableKey ? this.runtimeVariables[condition.variableKey] : undefined;
        break;
      default:
        actualValue = undefined;
    }

    switch (condition.operator) {
      case 'equals':
        return String(actualValue) === String(condition.value);
      case 'not_equals':
        return String(actualValue) !== String(condition.value);
      case 'greater_than':
        return Number(actualValue) > Number(condition.value);
      case 'less_than':
        return Number(actualValue) < Number(condition.value);
      case 'contains':
        return String(actualValue).toLowerCase().includes(String(condition.value).toLowerCase());
      default:
        return true;
    }
  }

  /**
   * Executa uma macro passo a passo de forma real e controlada
   */
  public async executeMacro(
    macroId: string,
    onStepProgress?: (stepIndex: number, stepName: string, status: 'running' | 'done' | 'failed' | 'skipped') => void
  ): Promise<MacroExecutionLog> {
    const macro = this.macros.find((m) => m.id === macroId);
    if (!macro) {
      throw new Error(`Macro com ID ${macroId} não encontrada.`);
    }

    const startTime = Date.now();
    const log: MacroExecutionLog = {
      id: `exec_${Date.now()}`,
      macroId: macro.id,
      macroName: macro.name,
      timestamp: startTime,
      durationMs: 0,
      success: true,
      stepResults: [],
    };

    let lastStepSuccess = true;

    for (let i = 0; i < macro.steps.length; i++) {
      const step = macro.steps[i];
      const stepStart = Date.now();
      const stepTitle = step.name || `Etapa ${i + 1} (${step.actionType})`;

      // Se etapa estiver desativada pelo usuário
      if (!step.isEnabled) {
        onStepProgress?.(i, stepTitle, 'skipped');
        log.stepResults.push({
          stepId: step.id,
          actionType: step.actionType,
          success: true,
          message: 'Etapa temporariamente desabilitada pelo usuário. Pulada.',
          durationMs: 0,
          skipped: true,
        });
        continue;
      }

      // Avaliação de Condição prévia da etapa
      if (step.condition) {
        const currentDisplays = await displayService.getDisplays();
        const conditionMet = this.evaluateCondition(step.condition, currentDisplays, lastStepSuccess);

        if (!conditionMet) {
          onStepProgress?.(i, stepTitle, 'skipped');
          log.stepResults.push({
            stepId: step.id,
            actionType: step.actionType,
            success: true,
            message: `Condição não satisfeita (${step.condition.field} ${step.condition.operator} ${step.condition.value}). Etapa ignorada.`,
            durationMs: Date.now() - stepStart,
            skipped: true,
          });
          continue;
        }
      }

      onStepProgress?.(i, stepTitle, 'running');

      try {
        const stepResult = await this.executeStepAction(step);
        lastStepSuccess = stepResult.success;

        if (stepResult.stopMacro) {
          onStepProgress?.(i, stepTitle, 'done');
          log.stepResults.push({
            stepId: step.id,
            actionType: step.actionType,
            success: true,
            message: stepResult.message,
            durationMs: Date.now() - stepStart,
          });
          break; // Interrupção intencional da macro
        }

        if (stepResult.success) {
          onStepProgress?.(i, stepTitle, 'done');
          log.stepResults.push({
            stepId: step.id,
            actionType: step.actionType,
            success: true,
            message: stepResult.message,
            durationMs: Date.now() - stepStart,
          });
        } else {
          onStepProgress?.(i, stepTitle, 'failed');
          log.stepResults.push({
            stepId: step.id,
            actionType: step.actionType,
            success: false,
            message: stepResult.message,
            durationMs: Date.now() - stepStart,
          });

          if (step.onError === 'stop') {
            log.success = false;
            log.errorMessage = `Interrompido na etapa ${i + 1}: ${stepResult.message}`;
            break;
          }
        }
      } catch (err: any) {
        lastStepSuccess = false;
        onStepProgress?.(i, stepTitle, 'failed');
        log.stepResults.push({
          stepId: step.id,
          actionType: step.actionType,
          success: false,
          message: err?.message || 'Erro inesperado na execução da etapa.',
          durationMs: Date.now() - stepStart,
        });

        if (step.onError === 'stop') {
          log.success = false;
          log.errorMessage = `Erro crítico na etapa ${i + 1}: ${err?.message || 'Falha'}`;
          break;
        }
      }
    }

    log.durationMs = Date.now() - startTime;

    // Salvar no histórico
    if (!macro.executionHistory) macro.executionHistory = [];
    macro.executionHistory.unshift(log);
    if (macro.executionHistory.length > 25) {
      macro.executionHistory = macro.executionHistory.slice(0, 25);
    }
    this.saveMacros();

    return log;
  }

  /**
   * Executa a ação individual de uma etapa
   */
  private async executeStepAction(
    step: MacroStep
  ): Promise<{ success: boolean; message: string; stopMacro?: boolean }> {
    const { actionType, params } = step;

    switch (actionType) {
      case 'set_display_power': {
        const id = params.displayId;
        const enabled = Boolean(params.enabled);
        if (!id) return { success: false, message: 'Display ID não informado.' };
        const res = await displayService.setDisplayEnabled(id, enabled);
        return { success: res.success, message: res.message };
      }

      case 'set_multiple_displays_power': {
        const ids: string[] = params.displayIds || [];
        const enabled = Boolean(params.enabled);
        for (const id of ids) {
          await displayService.setDisplayEnabled(id, enabled);
        }
        return {
          success: true,
          message: `${ids.length} displays foram ${enabled ? 'ativados' : 'desativados'}.`,
        };
      }

      case 'apply_profile': {
        const profileId = params.profileId;
        const allProfiles = ProfileService.getProfiles();
        const profile = allProfiles.find((p) => p.id === profileId);
        if (!profile) return { success: false, message: `Perfil ${profileId} não encontrado.` };
        const res = await displayService.applyProfile(profile);
        return { success: res.success, message: res.message };
      }

      case 'set_resolution': {
        const id = params.displayId;
        const w = params.width;
        const h = params.height;
        const rr = params.refreshRate;
        const hdr = params.hdrEnabled;
        const res = await displayService.setDisplayMode(id, {
          resolution: w && h ? { width: w, height: h } : undefined,
          refreshRate: rr,
          hdrEnabled: hdr,
        });
        return { success: res.success, message: res.message };
      }

      case 'set_refresh_rate': {
        const id = params.displayId;
        const rr = Number(params.refreshRate);
        const res = await displayService.setDisplayMode(id, { refreshRate: rr });
        return { success: res.success, message: res.message };
      }

      case 'set_orientation': {
        const id = params.displayId;
        const orientation = params.orientation;
        const res = await displayService.setDisplayMode(id, { orientation });
        return { success: res.success, message: res.message };
      }

      case 'set_primary_display': {
        const id = params.displayId;
        const res = await displayService.setPrimaryDisplay(id);
        return { success: res.success, message: res.message };
      }

      case 'align_displays_row': {
        const displays = await displayService.getDisplays();
        const newPositions: Record<string, { x: number; y: number }> = {};
        let runningX = 0;
        displays.forEach((d) => {
          newPositions[d.id] = { x: runningX, y: 0 };
          const isRotated = d.orientation === 90 || d.orientation === 270;
          const w = isRotated ? d.resolution.height : d.resolution.width;
          if (d.isEnabled) runningX += w;
        });
        const res = await displayService.setDisplayPositions(newPositions);
        return { success: res.success, message: 'Monitores alinhados em linha contínua.' };
      }

      case 'identify_displays': {
        await displayService.identifyDisplays();
        return { success: true, message: 'Identificação visual de telas acionada.' };
      }

      case 'query_display_state': {
        const id = params.displayId;
        const displays = await displayService.getDisplays();
        const target = displays.find((d) => d.id === id);
        if (!target) return { success: false, message: `Display ${id} não localizado.` };
        if (params.variableKey) {
          this.runtimeVariables[params.variableKey] = {
            enabled: target.isEnabled,
            primary: target.isPrimary,
            width: target.resolution.width,
            height: target.resolution.height,
            refreshRate: target.refreshRate,
          };
        }
        return { success: true, message: `Estado de ${target.name} consultado com sucesso.` };
      }

      case 'delay': {
        const ms = Number(params.ms) || 500;
        await new Promise((resolve) => setTimeout(resolve, ms));
        return { success: true, message: `Aguardou ${ms}ms com precisão.` };
      }

      case 'stop_macro': {
        return {
          success: true,
          message: params.reason || 'Execução interrompida pela ação da macro.',
          stopMacro: true,
        };
      }

      case 'set_variable': {
        const key = params.key;
        const value = params.value;
        if (key) {
          this.runtimeVariables[key] = value;
          return { success: true, message: `Variável ${key} definida para ${value}.` };
        }
        return { success: false, message: 'Chave de variável inválida.' };
      }

      case 'invoke_submacro': {
        const subId = params.macroId;
        if (subId) {
          const subMacro = this.macros.find((m) => m.id === subId);
          if (subMacro) {
            await this.executeMacro(subId);
            return { success: true, message: `Submacro "${subMacro.name}" executada com sucesso.` };
          }
        }
        return { success: false, message: 'Submacro não encontrada.' };
      }

      default:
        return { success: true, message: `Ação ${actionType} processada.` };
    }
  }
}

export const macroEngine = new MacroEngine();
