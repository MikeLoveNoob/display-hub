/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Macro Step Card Component
 * Card editável de etapa individual da macro com suporte a condições, parâmetros e políticas de erro
 */

import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Trash2,
  Copy,
  Power,
  Sliders,
  Clock,
  RotateCw,
  Star,
  CheckCircle,
  HelpCircle,
  MessageSquare,
  AlertTriangle,
  Layers,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { MacroStep, MacroActionType, MacroCondition } from '../../types/macro';
import { DisplayDevice } from '../../types/display';
import { ProfileService } from '../../services/profileService';
import { getDisplayTheme } from '../../utils/displayColors';

interface MacroStepCardProps {
  step: MacroStep;
  index: number;
  totalSteps: number;
  displays: DisplayDevice[];
  onUpdate: (updated: MacroStep) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

export const MacroStepCard: React.FC<MacroStepCardProps> = ({
  step,
  index,
  totalSteps,
  displays,
  onUpdate,
  onDelete,
  onDuplicate,
  onMoveUp,
  onMoveDown,
}) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [showCondition, setShowCondition] = useState(Boolean(step.condition));

  const allProfiles = ProfileService.getProfiles();

  const handleParamChange = (key: string, value: any) => {
    onUpdate({
      ...step,
      params: {
        ...step.params,
        [key]: value,
      },
    });
  };

  const getActionIcon = (actionType: MacroActionType) => {
    switch (actionType) {
      case 'set_display_power':
      case 'set_multiple_displays_power':
        return <Power className="w-4 h-4 text-emerald-400" />;
      case 'set_resolution':
      case 'set_refresh_rate':
        return <Sliders className="w-4 h-4 text-sky-400" />;
      case 'set_orientation':
        return <RotateCw className="w-4 h-4 text-amber-400" />;
      case 'set_primary_display':
        return <Star className="w-4 h-4 text-amber-400" />;
      case 'delay':
        return <Clock className="w-4 h-4 text-purple-400" />;
      case 'apply_profile':
        return <Layers className="w-4 h-4 text-indigo-400" />;
      default:
        return <CheckCircle className="w-4 h-4 text-neutral-400" />;
    }
  };

  const getActionTitle = (actionType: MacroActionType) => {
    switch (actionType) {
      case 'set_display_power':
        return 'Ligar / Desligar Display';
      case 'set_multiple_displays_power':
        return 'Ativar / Desativar Vários Displays';
      case 'apply_profile':
        return 'Aplicar Perfil Salvo';
      case 'set_resolution':
        return 'Alterar Resolução';
      case 'set_refresh_rate':
        return 'Alterar Frequência (Hz)';
      case 'set_orientation':
        return 'Girar Orientação da Tela';
      case 'set_primary_display':
        return 'Definir como Monitor Principal';
      case 'align_displays_row':
        return 'Alinhar Monitores em Linha';
      case 'identify_displays':
        return 'Identificar Telas Fisicamente';
      case 'query_display_state':
        return 'Consultar Estado do Display';
      case 'delay':
        return 'Aguardar Intervalo';
      case 'stop_macro':
        return 'Encerrar Macro';
      case 'set_variable':
        return 'Definir Variável de Estado';
      case 'invoke_submacro':
        return 'Invocar Submacro Reutilizável';
      default:
        return actionType;
    }
  };

  return (
    <div
      className={`rounded-2xl border transition-all ${
        step.isEnabled
          ? 'bg-neutral-900/60 border-neutral-800 light:bg-white light:border-neutral-200/90 shadow-sm'
          : 'bg-neutral-900/20 border-neutral-850 opacity-60 light:bg-neutral-100 light:border-neutral-200'
      }`}
    >
      {/* Top Header da Etapa */}
      <div className="p-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {/* Index da Etapa */}
          <span className="w-6 h-6 rounded-lg bg-neutral-800 text-neutral-300 light:bg-neutral-100 light:text-neutral-700 font-mono text-xs font-bold flex items-center justify-center">
            {index + 1}
          </span>

          <div className="p-1.5 rounded-lg bg-neutral-800/80 light:bg-neutral-100">
            {getActionIcon(step.actionType)}
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-neutral-100 light:text-neutral-900">
                {step.name || getActionTitle(step.actionType)}
              </span>
              {step.params?.displayId && (() => {
                const match = displays.find((d) => d.id === step.params.displayId);
                const dIdx = displays.findIndex((d) => d.id === step.params.displayId);
                const theme = getDisplayTheme(match?.color, dIdx >= 0 ? dIdx : 0, step.params.displayId);
                return (
                  <span
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold border ${theme.badgeBg} ${theme.badgeText} ${theme.badgeBorder}`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: theme.hex }} />
                    <span>{match?.name || step.params.displayId}</span>
                  </span>
                );
              })()}
              {!step.isEnabled && (
                <span className="text-[10px] text-neutral-400 font-mono">(Desativada)</span>
              )}
            </div>
            <p className="text-[11px] text-neutral-400 light:text-neutral-500 font-mono">
              {step.actionType}
            </p>
          </div>
        </div>

        {/* Controles de Ordenação e Ação */}
        <div className="flex items-center gap-1">
          {/* Mover para Cima / Baixo */}
          <button
            type="button"
            disabled={index === 0}
            onClick={onMoveUp}
            className="p-1 rounded-lg text-neutral-400 hover:text-neutral-200 disabled:opacity-25 transition-colors"
            title="Mover etapa para cima"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={index === totalSteps - 1}
            onClick={onMoveDown}
            className="p-1 rounded-lg text-neutral-400 hover:text-neutral-200 disabled:opacity-25 transition-colors"
            title="Mover etapa para baixo"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>

          {/* Duplicar Etapa */}
          <button
            type="button"
            onClick={onDuplicate}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 light:hover:bg-neutral-100 transition-colors"
            title="Duplicar etapa"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>

          {/* Toggle Habilitada/Desabilitada */}
          <button
            type="button"
            onClick={() => onUpdate({ ...step, isEnabled: !step.isEnabled })}
            className={`px-2 py-0.5 rounded-lg text-[11px] font-medium transition-colors ${
              step.isEnabled
                ? 'bg-emerald-500/15 text-emerald-400 light:bg-emerald-50 light:text-emerald-700'
                : 'bg-neutral-800 text-neutral-400'
            }`}
          >
            {step.isEnabled ? 'Ativa' : 'Pausada'}
          </button>

          {/* Excluir */}
          <button
            type="button"
            onClick={onDelete}
            className="p-1.5 rounded-lg text-neutral-500 hover:text-red-400 hover:bg-neutral-800 light:hover:bg-neutral-100 transition-colors"
            title="Excluir etapa"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          {/* Expandir / Recolher */}
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-200 transition-colors"
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Corpo Editável da Etapa */}
      {isExpanded && (
        <div className="p-4 pt-1 space-y-3.5 border-t border-neutral-800/50 light:border-neutral-200/50">
          {/* Nome personalizado da etapa */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-neutral-400 light:text-neutral-600 mb-1">
                Nome da Etapa (opcional)
              </label>
              <input
                type="text"
                placeholder={getActionTitle(step.actionType)}
                value={step.name || ''}
                onChange={(e) => onUpdate({ ...step, name: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-neutral-800/80 border border-neutral-700/60 text-neutral-100 focus:outline-none focus:border-amber-500 light:bg-neutral-50 light:border-neutral-300 light:text-neutral-900"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-neutral-400 light:text-neutral-600 mb-1">
                Se ocorrer falha nesta etapa
              </label>
              <select
                value={step.onError}
                onChange={(e) => onUpdate({ ...step, onError: e.target.value as any })}
                className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-neutral-800/80 border border-neutral-700/60 text-neutral-100 focus:outline-none focus:border-amber-500 light:bg-neutral-50 light:border-neutral-300 light:text-neutral-900"
              >
                <option value="continue">Continuar próxima etapa</option>
                <option value="stop">Interromper a macro</option>
              </select>
            </div>
          </div>

          {/* Parâmetros Específicos por Tipo de Ação */}
          <div className="p-3 rounded-xl bg-neutral-950/40 border border-neutral-800/60 light:bg-neutral-50/80 light:border-neutral-200 space-y-3">
            {/* set_display_power */}
            {step.actionType === 'set_display_power' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-neutral-400 light:text-neutral-600 mb-1">
                    Display Alvo
                  </label>
                  <select
                    value={step.params.displayId || ''}
                    onChange={(e) => handleParamChange('displayId', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-neutral-850 border border-neutral-700 text-neutral-100 focus:outline-none focus:border-amber-500 light:bg-white light:border-neutral-300 light:text-neutral-900"
                  >
                    <option value="">Selecione um display...</option>
                    {displays.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.id})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-neutral-400 light:text-neutral-600 mb-1">
                    Novo Estado
                  </label>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleParamChange('enabled', true)}
                      className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                        step.params.enabled !== false
                          ? 'bg-emerald-500 text-neutral-950 font-bold'
                          : 'bg-neutral-800 text-neutral-400 light:bg-neutral-200'
                      }`}
                    >
                      Ligar / Ativar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleParamChange('enabled', false)}
                      className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                        step.params.enabled === false
                          ? 'bg-red-500 text-white font-bold'
                          : 'bg-neutral-800 text-neutral-400 light:bg-neutral-200'
                      }`}
                    >
                      Desligar
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* set_multiple_displays_power */}
            {step.actionType === 'set_multiple_displays_power' && (
              <div className="space-y-2">
                <label className="block text-[11px] font-medium text-neutral-400 light:text-neutral-600">
                  Displays para modificar em lote
                </label>
                <div className="flex flex-wrap gap-2">
                  {displays.map((d, dIdx) => {
                    const dTheme = getDisplayTheme(d.color, dIdx, d.id);
                    const selectedIds: string[] = step.params.displayIds || [];
                    const isChecked = selectedIds.includes(d.id);
                    return (
                      <button
                        type="button"
                        key={d.id}
                        onClick={() => {
                          const next = isChecked
                            ? selectedIds.filter((id) => id !== d.id)
                            : [...selectedIds, d.id];
                          handleParamChange('displayIds', next);
                        }}
                        className={`px-2.5 py-1 rounded-xl text-xs font-medium border transition-colors flex items-center gap-1.5 ${
                          isChecked
                            ? 'bg-amber-500/20 border-amber-500 text-amber-300 light:bg-amber-50 light:text-amber-800'
                            : 'bg-neutral-850 border-neutral-700 text-neutral-400 light:bg-white light:border-neutral-300'
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: dTheme.hex }}
                        />
                        <span>{d.name}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-xs text-neutral-400">Definir como:</span>
                  <button
                    type="button"
                    onClick={() => handleParamChange('enabled', true)}
                    className={`px-2.5 py-0.5 rounded-lg text-xs font-medium ${
                      step.params.enabled !== false ? 'bg-emerald-500 text-neutral-950 font-bold' : 'bg-neutral-800 text-neutral-400'
                    }`}
                  >
                    Ativar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleParamChange('enabled', false)}
                    className={`px-2.5 py-0.5 rounded-lg text-xs font-medium ${
                      step.params.enabled === false ? 'bg-red-500 text-white font-bold' : 'bg-neutral-800 text-neutral-400'
                    }`}
                  >
                    Desativar
                  </button>
                </div>
              </div>
            )}

            {/* apply_profile */}
            {step.actionType === 'apply_profile' && (
              <div>
                <label className="block text-[11px] font-medium text-neutral-400 light:text-neutral-600 mb-1">
                  Perfil de Exibição
                </label>
                <select
                  value={step.params.profileId || ''}
                  onChange={(e) => handleParamChange('profileId', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-neutral-850 border border-neutral-700 text-neutral-100 focus:outline-none focus:border-amber-500 light:bg-white light:border-neutral-300 light:text-neutral-900"
                >
                  <option value="">Selecione o perfil...</option>
                  {allProfiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.displays.length} telas)
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* set_resolution */}
            {step.actionType === 'set_resolution' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-neutral-400 light:text-neutral-600 mb-1">
                    Display
                  </label>
                  <select
                    value={step.params.displayId || ''}
                    onChange={(e) => handleParamChange('displayId', e.target.value)}
                    className="w-full px-2 py-1.5 text-xs rounded-xl bg-neutral-850 border border-neutral-700 text-neutral-100 light:bg-white light:border-neutral-300 light:text-neutral-900"
                  >
                    <option value="">Selecione...</option>
                    {displays.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-neutral-400 light:text-neutral-600 mb-1">
                    Largura (px)
                  </label>
                  <input
                    type="number"
                    placeholder="ex: 2560 ou 3840"
                    value={step.params.width || ''}
                    onChange={(e) => handleParamChange('width', Number(e.target.value))}
                    className="w-full px-2 py-1.5 text-xs rounded-xl bg-neutral-850 border border-neutral-700 text-neutral-100 light:bg-white light:border-neutral-300 light:text-neutral-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-neutral-400 light:text-neutral-600 mb-1">
                    Altura (px)
                  </label>
                  <input
                    type="number"
                    placeholder="ex: 1440 ou 2160"
                    value={step.params.height || ''}
                    onChange={(e) => handleParamChange('height', Number(e.target.value))}
                    className="w-full px-2 py-1.5 text-xs rounded-xl bg-neutral-850 border border-neutral-700 text-neutral-100 light:bg-white light:border-neutral-300 light:text-neutral-900 font-mono"
                  />
                </div>
              </div>
            )}

            {/* set_refresh_rate */}
            {step.actionType === 'set_refresh_rate' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-neutral-400 light:text-neutral-600 mb-1">
                    Display
                  </label>
                  <select
                    value={step.params.displayId || ''}
                    onChange={(e) => handleParamChange('displayId', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-neutral-850 border border-neutral-700 text-neutral-100 light:bg-white light:border-neutral-300 light:text-neutral-900"
                  >
                    <option value="">Selecione...</option>
                    {displays.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-neutral-400 light:text-neutral-600 mb-1">
                    Frequência Alvo (Hz)
                  </label>
                  <div className="flex gap-1.5">
                    {[60, 120, 144, 165, 240].map((hz) => (
                      <button
                        type="button"
                        key={hz}
                        onClick={() => handleParamChange('refreshRate', hz)}
                        className={`px-2 py-1 text-xs font-mono rounded-lg border ${
                          step.params.refreshRate === hz
                            ? 'bg-amber-500 text-neutral-950 font-bold border-amber-500'
                            : 'bg-neutral-800 border-neutral-700 text-neutral-300 light:bg-white light:border-neutral-300'
                        }`}
                      >
                        {hz}Hz
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* set_orientation */}
            {step.actionType === 'set_orientation' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-neutral-400 light:text-neutral-600 mb-1">
                    Display
                  </label>
                  <select
                    value={step.params.displayId || ''}
                    onChange={(e) => handleParamChange('displayId', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-neutral-850 border border-neutral-700 text-neutral-100 light:bg-white light:border-neutral-300 light:text-neutral-900"
                  >
                    <option value="">Selecione...</option>
                    {displays.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-neutral-400 light:text-neutral-600 mb-1">
                    Orientação
                  </label>
                  <select
                    value={step.params.orientation ?? 0}
                    onChange={(e) => handleParamChange('orientation', Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-neutral-850 border border-neutral-700 text-neutral-100 light:bg-white light:border-neutral-300 light:text-neutral-900"
                  >
                    <option value={0}>0° Paisagem (Padrão)</option>
                    <option value={90}>90° Retrato (Vertical)</option>
                    <option value={180}>180° Paisagem Invertida</option>
                    <option value={270}>270° Retrato Invertido</option>
                  </select>
                </div>
              </div>
            )}

            {/* set_primary_display */}
            {step.actionType === 'set_primary_display' && (
              <div>
                <label className="block text-[11px] font-medium text-neutral-400 light:text-neutral-600 mb-1">
                  Qual tela será o Monitor Principal do Windows?
                </label>
                <select
                  value={step.params.displayId || ''}
                  onChange={(e) => handleParamChange('displayId', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-neutral-850 border border-neutral-700 text-neutral-100 light:bg-white light:border-neutral-300 light:text-neutral-900"
                >
                  <option value="">Selecione o display primário...</option>
                  {displays.map((d) => (
                    <option key={d.id} value={d.id}>{d.name} ({d.id})</option>
                  ))}
                </select>
              </div>
            )}

            {/* delay */}
            {step.actionType === 'delay' && (
              <div>
                <label className="block text-[11px] font-medium text-neutral-400 light:text-neutral-600 mb-1">
                  Tempo de Espera em Milissegundos
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={50}
                    max={10000}
                    step={100}
                    value={step.params.ms || 500}
                    onChange={(e) => handleParamChange('ms', Number(e.target.value))}
                    className="w-36 px-2.5 py-1.5 text-xs rounded-xl bg-neutral-850 border border-neutral-700 text-neutral-100 light:bg-white light:border-neutral-300 light:text-neutral-900 font-mono"
                  />
                  <span className="text-xs text-neutral-400">ms ({((step.params.ms || 500) / 1000).toFixed(1)} segundos)</span>
                </div>
              </div>
            )}
          </div>

          {/* Seção Condicional Visual (Executar apenas SE...) */}
          <div className="pt-2">
            {!showCondition ? (
              <button
                type="button"
                onClick={() => {
                  setShowCondition(true);
                  onUpdate({
                    ...step,
                    condition: {
                      field: 'display_is_enabled',
                      operator: 'equals',
                      targetDisplayId: displays[0]?.id,
                      value: 'true',
                    },
                  });
                }}
                className="text-[11px] text-amber-400 hover:underline flex items-center gap-1 font-medium"
              >
                + Adicionar condição (Executar esta etapa somente SE...)
              </button>
            ) : (
              <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-amber-300 light:text-amber-800">
                    Condição de Execução (SE):
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCondition(false);
                      onUpdate({ ...step, condition: undefined });
                    }}
                    className="text-[11px] text-neutral-400 hover:text-red-400"
                  >
                    Remover condição
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
                  <select
                    value={step.condition?.field || 'display_is_enabled'}
                    onChange={(e) =>
                      onUpdate({
                        ...step,
                        condition: {
                          ...(step.condition as MacroCondition),
                          field: e.target.value as any,
                        },
                      })
                    }
                    className="px-2 py-1 rounded-lg bg-neutral-850 border border-neutral-700 text-neutral-100 light:bg-white light:border-neutral-300 light:text-neutral-900"
                  >
                    <option value="display_is_enabled">Estado do display</option>
                    <option value="display_is_tv">Tipo é TV</option>
                    <option value="display_is_primary">É monitor principal</option>
                    <option value="display_refresh_rate">Taxa de Hz</option>
                    <option value="last_step_success">Etapa anterior teve sucesso</option>
                  </select>

                  <select
                    value={step.condition?.targetDisplayId || displays[0]?.id || ''}
                    onChange={(e) =>
                      onUpdate({
                        ...step,
                        condition: {
                          ...(step.condition as MacroCondition),
                          targetDisplayId: e.target.value,
                        },
                      })
                    }
                    className="px-2 py-1 rounded-lg bg-neutral-850 border border-neutral-700 text-neutral-100 light:bg-white light:border-neutral-300 light:text-neutral-900"
                  >
                    {displays.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>

                  <select
                    value={step.condition?.operator || 'equals'}
                    onChange={(e) =>
                      onUpdate({
                        ...step,
                        condition: {
                          ...(step.condition as MacroCondition),
                          operator: e.target.value as any,
                        },
                      })
                    }
                    className="px-2 py-1 rounded-lg bg-neutral-850 border border-neutral-700 text-neutral-100 light:bg-white light:border-neutral-300 light:text-neutral-900"
                  >
                    <option value="equals">Igual a (=)</option>
                    <option value="not_equals">Diferente de (≠)</option>
                    <option value="greater_than">Maior que (&gt;)</option>
                    <option value="less_than">Menor que (&lt;)</option>
                  </select>

                  <input
                    type="text"
                    placeholder="Valor esperado (ex: true, 120)"
                    value={String(step.condition?.value ?? 'true')}
                    onChange={(e) =>
                      onUpdate({
                        ...step,
                        condition: {
                          ...(step.condition as MacroCondition),
                          value: e.target.value,
                        },
                      })
                    }
                    className="px-2 py-1 rounded-lg bg-neutral-850 border border-neutral-700 text-neutral-100 light:bg-white light:border-neutral-300 light:text-neutral-900 font-mono"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Comentário opcional */}
          <div>
            <div className="flex items-center gap-1.5 text-[11px] text-neutral-400 mb-1">
              <MessageSquare className="w-3 h-3" />
              <span>Anotação explicativa (opcional):</span>
            </div>
            <input
              type="text"
              placeholder="Ex: Aguarda 500ms para estabilização do sinal de áudio HDMI"
              value={step.comment || ''}
              onChange={(e) => onUpdate({ ...step, comment: e.target.value })}
              className="w-full px-2.5 py-1 text-xs rounded-xl bg-neutral-800/50 border border-neutral-800 text-neutral-300 focus:outline-none focus:border-neutral-600 light:bg-neutral-50 light:border-neutral-200 light:text-neutral-800"
            />
          </div>
        </div>
      )}
    </div>
  );
};
