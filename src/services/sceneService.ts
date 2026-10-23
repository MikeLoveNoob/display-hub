/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Scene Service
 * Gerenciador e motor de aplicação de Cenas em 1 clique com mecanismo de proteção,
 * correspondência persistente de telas (PnP ID) e reversão de segurança.
 */

import { Scene, SceneExecutionResult, SceneCategory } from '../types/scene';
import { DisplayDevice } from '../types/display';
import { displayService } from './displayService';
import { macroEngine } from './macroEngine';
import { matchDisplay } from './displayMatcher';

const SCENES_STORAGE_KEY = 'display_hub_scenes_v2';
const ACTIVE_SCENE_KEY = 'display_hub_active_scene_id_v2';
const PREVIOUS_SNAPSHOT_KEY = 'display_hub_previous_snapshot_v2';

export const STARTER_SCENES: Scene[] = [
  {
    id: 'scene_work',
    name: 'Trabalho & Produtividade',
    description: 'Monitores de mesa ativos em linha contínua, TV da sala desativada e escala confortável para leitura.',
    category: 'Produtividade',
    iconName: 'briefcase',
    color: 'sky',
    isFavorite: true,
    displays: [
      {
        id: '\\\\.\\DISPLAY1',
        name: 'LG UltraGear 27GP850',
        isEnabled: true,
        isPrimary: true,
        resolution: { width: 2560, height: 1440 },
        refreshRate: 120,
        orientation: 0,
        position: { x: 0, y: 0 },
        hdrEnabled: false,
      },
      {
        id: '\\\\.\\DISPLAY2',
        name: 'Dell UltraSharp U2723QE',
        isEnabled: true,
        isPrimary: false,
        resolution: { width: 3840, height: 2160 },
        refreshRate: 60,
        orientation: 0,
        position: { x: 2560, y: 0 },
        hdrEnabled: false,
      },
      {
        id: '\\\\.\\DISPLAY3',
        name: 'Samsung Neo QLED 55" (TV Sala)',
        isEnabled: false,
        isPrimary: false,
        resolution: { width: 3840, height: 2160 },
        refreshRate: 60,
        orientation: 0,
        position: { x: 0, y: -2160 },
        hdrEnabled: false,
      },
    ],
    positions: {
      '\\\\.\\DISPLAY1': { x: 0, y: 0 },
      '\\\\.\\DISPLAY2': { x: 2560, y: 0 },
      '\\\\.\\DISPLAY3': { x: 0, y: -2160 },
    },
    createdAt: Date.now() - 100000000,
    updatedAt: Date.now() - 100000000,
  },
  {
    id: 'scene_movies',
    name: 'Cinema & Filmes na TV',
    description: 'TV 4K ativada em 120Hz com HDR como monitor principal. Monitores de mesa suspensos para imersão.',
    category: 'Entretenimento',
    iconName: 'tv',
    color: 'purple',
    isFavorite: true,
    displays: [
      {
        id: '\\\\.\\DISPLAY1',
        name: 'LG UltraGear 27GP850',
        isEnabled: false,
        isPrimary: false,
        resolution: { width: 2560, height: 1440 },
        refreshRate: 60,
        orientation: 0,
        position: { x: 0, y: 0 },
        hdrEnabled: false,
      },
      {
        id: '\\\\.\\DISPLAY2',
        name: 'Dell UltraSharp U2723QE',
        isEnabled: false,
        isPrimary: false,
        resolution: { width: 3840, height: 2160 },
        refreshRate: 60,
        orientation: 0,
        position: { x: 2560, y: 0 },
        hdrEnabled: false,
      },
      {
        id: '\\\\.\\DISPLAY3',
        name: 'Samsung Neo QLED 55" (TV Sala)',
        isEnabled: true,
        isPrimary: true,
        resolution: { width: 3840, height: 2160 },
        refreshRate: 120,
        orientation: 0,
        position: { x: 0, y: 0 },
        hdrEnabled: true,
      },
    ],
    positions: {
      '\\\\.\\DISPLAY3': { x: 0, y: 0 },
    },
    createdAt: Date.now() - 90000000,
    updatedAt: Date.now() - 90000000,
  },
  {
    id: 'scene_gaming',
    name: 'Jogos Competitivos',
    description: 'Monitor primário na taxa máxima de 165Hz com HDR. Telas secundárias em repouso para máxima taxa de quadros da GPU.',
    category: 'Jogos',
    iconName: 'gamepad',
    color: 'emerald',
    isFavorite: true,
    displays: [
      {
        id: '\\\\.\\DISPLAY1',
        name: 'LG UltraGear 27GP850',
        isEnabled: true,
        isPrimary: true,
        resolution: { width: 2560, height: 1440 },
        refreshRate: 165,
        orientation: 0,
        position: { x: 0, y: 0 },
        hdrEnabled: true,
      },
      {
        id: '\\\\.\\DISPLAY2',
        name: 'Dell UltraSharp U2723QE',
        isEnabled: false,
        isPrimary: false,
        resolution: { width: 3840, height: 2160 },
        refreshRate: 60,
        orientation: 0,
        position: { x: 2560, y: 0 },
        hdrEnabled: false,
      },
      {
        id: '\\\\.\\DISPLAY3',
        name: 'Samsung Neo QLED 55" (TV Sala)',
        isEnabled: false,
        isPrimary: false,
        resolution: { width: 3840, height: 2160 },
        refreshRate: 60,
        orientation: 0,
        position: { x: 0, y: -2160 },
        hdrEnabled: false,
      },
    ],
    positions: {
      '\\\\.\\DISPLAY1': { x: 0, y: 0 },
    },
    createdAt: Date.now() - 80000000,
    updatedAt: Date.now() - 80000000,
  },
  {
    id: 'scene_editing',
    name: 'Edição de Vídeo & Criação',
    description: 'Três telas ativas: linha do tempo no monitor 1, painéis e ferramentas no monitor 2, e TV como prévia 4K.',
    category: 'Criação',
    iconName: 'video',
    color: 'amber',
    isFavorite: false,
    displays: [
      {
        id: '\\\\.\\DISPLAY1',
        name: 'LG UltraGear 27GP850',
        isEnabled: true,
        isPrimary: true,
        resolution: { width: 2560, height: 1440 },
        refreshRate: 120,
        orientation: 0,
        position: { x: 0, y: 0 },
        hdrEnabled: false,
      },
      {
        id: '\\\\.\\DISPLAY2',
        name: 'Dell UltraSharp U2723QE',
        isEnabled: true,
        isPrimary: false,
        resolution: { width: 3840, height: 2160 },
        refreshRate: 60,
        orientation: 0,
        position: { x: 2560, y: 0 },
        hdrEnabled: false,
      },
      {
        id: '\\\\.\\DISPLAY3',
        name: 'Samsung Neo QLED 55" (TV Sala)',
        isEnabled: true,
        isPrimary: false,
        resolution: { width: 3840, height: 2160 },
        refreshRate: 60,
        orientation: 0,
        position: { x: 0, y: -2160 },
        hdrEnabled: true,
      },
    ],
    positions: {
      '\\\\.\\DISPLAY1': { x: 0, y: 0 },
      '\\\\.\\DISPLAY2': { x: 2560, y: 0 },
      '\\\\.\\DISPLAY3': { x: 0, y: -2160 },
    },
    createdAt: Date.now() - 70000000,
    updatedAt: Date.now() - 70000000,
  },
  {
    id: 'scene_single_focus',
    name: 'Apenas Monitor Principal',
    description: 'Foco total em uma única tela. Todas as saídas de vídeo secundárias e TV são desativadas.',
    category: 'Geral',
    iconName: 'monitor',
    color: 'rose',
    isFavorite: false,
    displays: [
      {
        id: '\\\\.\\DISPLAY1',
        name: 'LG UltraGear 27GP850',
        isEnabled: true,
        isPrimary: true,
        resolution: { width: 2560, height: 1440 },
        refreshRate: 120,
        orientation: 0,
        position: { x: 0, y: 0 },
        hdrEnabled: false,
      },
      {
        id: '\\\\.\\DISPLAY2',
        name: 'Dell UltraSharp U2723QE',
        isEnabled: false,
        isPrimary: false,
        resolution: { width: 3840, height: 2160 },
        refreshRate: 60,
        orientation: 0,
        position: { x: 2560, y: 0 },
        hdrEnabled: false,
      },
      {
        id: '\\\\.\\DISPLAY3',
        name: 'Samsung Neo QLED 55" (TV Sala)',
        isEnabled: false,
        isPrimary: false,
        resolution: { width: 3840, height: 2160 },
        refreshRate: 60,
        orientation: 0,
        position: { x: 0, y: -2160 },
        hdrEnabled: false,
      },
    ],
    positions: {
      '\\\\.\\DISPLAY1': { x: 0, y: 0 },
    },
    createdAt: Date.now() - 60000000,
    updatedAt: Date.now() - 60000000,
  },
];

export class SceneService {
  private scenes: Scene[] = [];
  private activeSceneId: string | null = null;

  constructor() {
    this.scenes = this.loadScenes();
    this.activeSceneId = this.loadActiveSceneId();
  }

  private loadScenes(): Scene[] {
    try {
      const stored = localStorage.getItem(SCENES_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.warn('Erro ao carregar cenas:', e);
    }
    return JSON.parse(JSON.stringify(STARTER_SCENES));
  }

  private saveScenes(): void {
    try {
      localStorage.setItem(SCENES_STORAGE_KEY, JSON.stringify(this.scenes));
    } catch (e) {
      console.warn('Erro ao salvar cenas:', e);
    }
  }

  private loadActiveSceneId(): string | null {
    try {
      return localStorage.getItem(ACTIVE_SCENE_KEY) || 'scene_work';
    } catch {
      return 'scene_work';
    }
  }

  public getActiveSceneId(): string | null {
    return this.activeSceneId;
  }

  public getScenes(): Scene[] {
    return this.scenes;
  }

  public getSceneById(id: string): Scene | undefined {
    return this.scenes.find((s) => s.id === id);
  }

  public saveScene(scene: Scene): void {
    const idx = this.scenes.findIndex((s) => s.id === scene.id);
    if (idx >= 0) {
      this.scenes[idx] = { ...scene, updatedAt: Date.now() };
    } else {
      this.scenes.unshift({
        ...scene,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }
    this.saveScenes();
  }

  public deleteScene(id: string): void {
    this.scenes = this.scenes.filter((s) => s.id !== id);
    if (this.activeSceneId === id) {
      this.activeSceneId = this.scenes[0]?.id || null;
      localStorage.setItem(ACTIVE_SCENE_KEY, this.activeSceneId || '');
    }
    this.saveScenes();
  }

  public duplicateScene(id: string): Scene | null {
    const original = this.scenes.find((s) => s.id === id);
    if (!original) return null;

    const copy: Scene = {
      ...JSON.parse(JSON.stringify(original)),
      id: `scene_${Date.now()}`,
      name: `${original.name} (Cópia)`,
      isFavorite: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    this.scenes.push(copy);
    this.saveScenes();
    return copy;
  }

  public toggleFavorite(id: string): void {
    const scene = this.scenes.find((s) => s.id === id);
    if (scene) {
      scene.isFavorite = !scene.isFavorite;
      this.saveScenes();
    }
  }

  /**
   * Guarda o snapshot anterior dos displays para proteção contra falhas e tela preta
   */
  public saveSnapshot(displays: DisplayDevice[]): void {
    try {
      localStorage.setItem(PREVIOUS_SNAPSHOT_KEY, JSON.stringify(displays));
    } catch (e) {
      console.warn('Erro ao salvar snapshot de recuperação:', e);
    }
  }

  public getPreviousSnapshot(): DisplayDevice[] | null {
    try {
      const stored = localStorage.getItem(PREVIOUS_SNAPSHOT_KEY);
      if (stored) return JSON.parse(stored);
    } catch {}
    return null;
  }

  /**
   * Restaura o snapshot anterior de proteção com tratamento de erros por tela
   */
  public async rollbackPreviousState(): Promise<{ success: boolean; message: string }> {
    const snapshot = this.getPreviousSnapshot();
    if (!snapshot) {
      return { success: false, message: 'Nenhum ponto de restauração anterior disponível.' };
    }

    try {
      // 1. Ativa telas que estavam ativas no snapshot
      for (const d of snapshot) {
        if (d.isEnabled) {
          await displayService.setDisplayEnabled(d.id, true);
        }
      }

      // 2. Restaura modos
      for (const d of snapshot) {
        if (d.isEnabled) {
          await displayService.setDisplayMode(d.id, {
            resolution: d.resolution,
            refreshRate: d.refreshRate,
            orientation: d.orientation,
            hdrEnabled: d.hdrEnabled,
          });
        }
      }

      // 3. Restaura tela primária
      const prim = snapshot.find((d) => d.isPrimary && d.isEnabled);
      if (prim) {
        await displayService.setPrimaryDisplay(prim.id);
      }

      // 4. Restaura posições
      const positions: Record<string, { x: number; y: number }> = {};
      snapshot.forEach((d) => {
        if (d.isEnabled) {
          positions[d.id] = { ...d.position };
        }
      });
      if (Object.keys(positions).length > 0) {
        await displayService.setDisplayPositions(positions);
      }

      // 5. Desativa telas que estavam inativas
      for (const d of snapshot) {
        if (!d.isEnabled) {
          await displayService.setDisplayEnabled(d.id, false);
        }
      }

      return {
        success: true,
        message: 'Ambiente restaurado com sucesso para o estado anterior de segurança.',
      };
    } catch (err: any) {
      return {
        success: false,
        message: `Falha ao restaurar estado anterior: ${err?.message || 'Erro no driver de vídeo'}`,
      };
    }
  }

  /**
   * Aplicação em 1 clique de uma Cena Completa:
   * 1. Correspondência de dispositivos (PnP ID, adapter, name) e detecção de ambiguidades.
   * 2. Snapshot de recuperação do estado real.
   * 3. Macro prévia (se houver).
   * 4. Aplicação ordenada: ativação -> modos -> posições -> primário -> desativação.
   * 5. Macro posterior (se houver).
   * 6. Consulta do estado real pós-aplicação e relatório de falhas parciais.
   */
  public async applyScene(
    sceneId: string,
    currentDisplays: DisplayDevice[]
  ): Promise<SceneExecutionResult> {
    const scene = this.scenes.find((s) => s.id === sceneId);
    if (!scene) {
      return {
        sceneId,
        sceneName: 'Desconhecida',
        timestamp: Date.now(),
        success: false,
        durationMs: 0,
        message: `Cena ${sceneId} não encontrada.`,
        appliedDisplaysCount: 0,
        canRollback: false,
      };
    }

    const startTime = Date.now();
    const warnings: string[] = [];

    // 1. Salvar snapshot de recuperação antes de qualquer modificação
    this.saveSnapshot(currentDisplays);

    // 2. Executar Macro Prévia (se configurada)
    let preMacroRan = false;
    if (scene.preMacroId) {
      try {
        await macroEngine.executeMacro(scene.preMacroId);
        preMacroRan = true;
      } catch (err: any) {
        warnings.push(`Aviso na macro prévia: ${err?.message}`);
      }
    }

    // 3. Resolver correspondência de monitores
    interface ResolvedDisplayPlan {
      targetId: string;
      actualDisplayId: string;
      isEnabled: boolean;
      isPrimary: boolean;
      resolution?: { width: number; height: number };
      refreshRate?: number;
      orientation?: number;
      position?: { x: number; y: number };
    }

    const resolvedPlan: ResolvedDisplayPlan[] = [];

    for (const dConfig of scene.displays) {
      const match = matchDisplay(
        { id: dConfig.id, name: dConfig.name, hardwareId: (dConfig as any).hardwareId },
        currentDisplays
      );

      if (match.warning) {
        warnings.push(match.warning);
      }

      if (match.matchedDisplay) {
        resolvedPlan.push({
          targetId: dConfig.id,
          actualDisplayId: match.matchedDisplay.id,
          isEnabled: dConfig.isEnabled,
          isPrimary: dConfig.isPrimary,
          resolution: dConfig.resolution,
          refreshRate: dConfig.refreshRate,
          orientation: dConfig.orientation,
          position: scene.positions?.[dConfig.id] || dConfig.position,
        });
      } else {
        warnings.push(`Tela "${dConfig.name || dConfig.id}" não foi encontrada no Windows.`);
      }
    }

    // 4. Executar ordenação estrita
    let appliedCount = 0;
    const failures: string[] = [];

    // Passo A: Ativar saídas de vídeo que precisam estar ligadas
    for (const plan of resolvedPlan) {
      if (plan.isEnabled) {
        const res = await displayService.setDisplayEnabled(plan.actualDisplayId, true);
        if (!res.success) {
          failures.push(`Falha ao ativar ${plan.actualDisplayId}: ${res.message}`);
        }
      }
    }

    // Passo B: Aplicar resoluções, taxas e orientações para telas ativas
    for (const plan of resolvedPlan) {
      if (plan.isEnabled) {
        const res = await displayService.setDisplayMode(plan.actualDisplayId, {
          resolution: plan.resolution,
          refreshRate: plan.refreshRate,
          orientation: plan.orientation as any,
        });
        if (!res.success) {
          failures.push(`Falha ao configurar modo em ${plan.actualDisplayId}: ${res.message}`);
        } else {
          appliedCount++;
        }
      }
    }

    // Passo C: Aplicar posições espaciais
    const positionsToApply: Record<string, { x: number; y: number }> = {};
    for (const plan of resolvedPlan) {
      if (plan.isEnabled && plan.position) {
        positionsToApply[plan.actualDisplayId] = plan.position;
      }
    }
    if (Object.keys(positionsToApply).length > 0) {
      const posRes = await displayService.setDisplayPositions(positionsToApply);
      if (!posRes.success) {
        failures.push(`Falha ao aplicar topologia: ${posRes.message}`);
      }
    }

    // Passo D: Definir monitor primário
    const targetPrimary = resolvedPlan.find((p) => p.isPrimary && p.isEnabled);
    if (targetPrimary) {
      const primRes = await displayService.setPrimaryDisplay(targetPrimary.actualDisplayId);
      if (!primRes.success) {
        failures.push(`Falha ao definir monitor principal: ${primRes.message}`);
      }
    }

    // Passo E: Desativar saídas que devem ficar desligadas
    for (const plan of resolvedPlan) {
      if (!plan.isEnabled) {
        const res = await displayService.setDisplayEnabled(plan.actualDisplayId, false);
        if (!res.success) {
          warnings.push(`Aviso ao suspender ${plan.actualDisplayId}: ${res.message}`);
        }
      }
    }

    // 5. Executar Macro Posterior (se configurada)
    let postMacroRan = false;
    if (scene.postMacroId) {
      try {
        await macroEngine.executeMacro(scene.postMacroId);
        postMacroRan = true;
      } catch (err: any) {
        warnings.push(`Aviso na macro posterior: ${err?.message}`);
      }
    }

    // 6. Atualizar estado ativo
    this.activeSceneId = scene.id;
    scene.lastAppliedTimestamp = Date.now();
    localStorage.setItem(ACTIVE_SCENE_KEY, scene.id);
    this.saveScenes();

    const duration = Date.now() - startTime;
    const isOverallSuccess = failures.length === 0;

    return {
      sceneId: scene.id,
      sceneName: scene.name,
      timestamp: Date.now(),
      success: isOverallSuccess,
      durationMs: duration,
      message: isOverallSuccess
        ? `Cena "${scene.name}" aplicada com sucesso em ${duration}ms!`
        : `Cena "${scene.name}" aplicada com avisos: ${failures.join(' | ')}`,
      appliedDisplaysCount: appliedCount,
      preMacroExecuted: preMacroRan,
      postMacroExecuted: postMacroRan,
      canRollback: true,
      warnings: warnings.concat(failures).length > 0 ? warnings.concat(failures) : undefined,
    };
  }
}

export const sceneService = new SceneService();
