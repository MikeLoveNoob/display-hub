/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Macro & Automation Types
 * Tipos e interfaces estritas para o motor de macros e construtor visual
 */

import { DisplayOrientation } from './display';

export type MacroCategory =
  | 'Geral'
  | 'Jogos'
  | 'Produtividade'
  | 'TV & Cinema'
  | 'Streaming'
  | 'Avançado'
  | 'Personalizado';

export type MacroTriggerType =
  | 'manual'
  | 'shortcut'
  | 'startup'
  | 'display_connect'
  | 'display_disconnect'
  | 'profile_change';

export interface MacroTrigger {
  type: MacroTriggerType;
  label: string;
  config?: {
    shortcutKey?: string; // ex: "Ctrl+Alt+G"
    targetDisplayId?: string;
    profileId?: string;
  };
}

export type ConditionOperator =
  | 'equals'
  | 'not_equals'
  | 'greater_than'
  | 'less_than'
  | 'contains';

export type ConditionField =
  | 'display_is_enabled'
  | 'display_is_primary'
  | 'display_resolution_width'
  | 'display_refresh_rate'
  | 'display_orientation'
  | 'display_is_tv'
  | 'active_profile_id'
  | 'variable'
  | 'last_step_success';

export interface MacroCondition {
  field: ConditionField;
  operator: ConditionOperator;
  targetDisplayId?: string;
  variableKey?: string;
  value: string | number | boolean;
  combinator?: 'AND' | 'OR';
}

export type MacroActionType =
  // Ações de Monitores e TVs
  | 'set_display_power'
  | 'set_multiple_displays_power'
  | 'apply_profile'
  | 'set_resolution'
  | 'set_refresh_rate'
  | 'set_orientation'
  | 'set_primary_display'
  | 'align_displays_row'
  | 'identify_displays'
  | 'query_display_state'
  | 'restore_previous_state'
  // Ações de Fluxo
  | 'delay'
  | 'loop'
  | 'stop_macro'
  | 'set_variable'
  | 'invoke_submacro';

export type ErrorPolicy = 'continue' | 'stop' | 'fallback';

export interface MacroStep {
  id: string;
  name?: string;
  actionType: MacroActionType;
  params: Record<string, any>;
  isEnabled: boolean;
  comment?: string;
  condition?: MacroCondition;
  onError: ErrorPolicy;
  fallbackActionType?: MacroActionType;
  fallbackParams?: Record<string, any>;
}

export interface MacroExecutionLog {
  id: string;
  macroId: string;
  macroName: string;
  timestamp: number;
  durationMs: number;
  success: boolean;
  stepResults: Array<{
    stepId: string;
    actionType: string;
    success: boolean;
    message: string;
    durationMs: number;
    skipped?: boolean;
  }>;
  errorMessage?: string;
}

export interface Macro {
  id: string;
  name: string;
  description: string;
  category: MacroCategory;
  iconName: 'zap' | 'gamepad' | 'tv' | 'briefcase' | 'monitor' | 'sliders' | 'sparkles' | 'repeat' | 'cpu';
  color: 'amber' | 'sky' | 'emerald' | 'purple' | 'rose' | 'indigo';
  isEnabled: boolean;
  triggers: MacroTrigger[];
  requiresConfirmation?: boolean;
  steps: MacroStep[];
  executionHistory: MacroExecutionLog[];
  createdAt: number;
  updatedAt: number;
}
