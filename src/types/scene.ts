/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Scene Types
 * Tipos e interfaces para o sistema de Cenas como ambientes de trabalho completos
 */

import { DisplayOrientation } from './display';

export type SceneCategory =
  | 'Produtividade'
  | 'Entretenimento'
  | 'Jogos'
  | 'Criação'
  | 'Apresentação'
  | 'Geral'
  | 'Personalizado';

export interface SceneDisplayConfig {
  id: string;
  name?: string;
  isEnabled: boolean;
  isPrimary: boolean;
  resolution: {
    width: number;
    height: number;
  };
  refreshRate: number;
  orientation: DisplayOrientation;
  position?: {
    x: number;
    y: number;
  };
  hdrEnabled?: boolean;
}

export interface Scene {
  id: string;
  name: string;
  description?: string;
  category: SceneCategory;
  iconName: 'briefcase' | 'tv' | 'gamepad' | 'film' | 'video' | 'monitor' | 'sliders' | 'sparkles' | 'presentation' | 'star' | 'coffee' | 'code';
  color: 'amber' | 'purple' | 'emerald' | 'sky' | 'rose' | 'indigo';
  isFavorite: boolean;
  displays: SceneDisplayConfig[];
  positions?: Record<string, { x: number; y: number }>;
  associatedProfileId?: string;
  preMacroId?: string; // Macro executada ANTES da alteração de telas
  postMacroId?: string; // Macro executada DEPOIS da alteração de telas
  lastAppliedTimestamp?: number;
  createdAt: number;
  updatedAt: number;
}

export interface SceneExecutionResult {
  sceneId: string;
  sceneName: string;
  timestamp: number;
  success: boolean;
  durationMs: number;
  message: string;
  appliedDisplaysCount: number;
  preMacroExecuted?: boolean;
  postMacroExecuted?: boolean;
  canRollback: boolean;
  warnings?: string[];
}
