/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Macro Editor Modal (Construtor Visual de Macros)
 * Editor no-code avançado com reordenação, catálogo de ações, gatilhos e teste em tempo real
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Play,
  Save,
  Trash2,
  Copy,
  Clock,
  Sparkles,
  Zap,
  Gamepad,
  Tv,
  Briefcase,
  Monitor,
  Sliders,
  CheckCircle2,
  Layers,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Command,
} from 'lucide-react';
import { Macro, MacroStep, MacroCategory, MacroActionType, MacroTrigger } from '../../types/macro';
import { DisplayDevice } from '../../types/display';
import { MacroStepCard } from './MacroStepCard';
import { macroEngine } from '../../services/macroEngine';

interface MacroEditorModalProps {
  macro: Macro | null;
  isOpen: boolean;
  displays: DisplayDevice[];
  onClose: () => void;
  onSave: (macro: Macro) => void;
}

export const MacroEditorModal: React.FC<MacroEditorModalProps> = ({
  macro,
  isOpen,
  displays,
  onClose,
  onSave,
}) => {
  // Hooks sempre no topo incondicionalmente
  const [name, setName] = useState(macro?.name || '');
  const [description, setDescription] = useState(macro?.description || '');
  const [category, setCategory] = useState<MacroCategory>(macro?.category || 'Geral');
  const [iconName, setIconName] = useState<any>(macro?.iconName || 'zap');
  const [color, setColor] = useState<any>(macro?.color || 'amber');
  const [isEnabled, setIsEnabled] = useState(macro?.isEnabled ?? true);
  const [requiresConfirmation, setRequiresConfirmation] = useState(macro?.requiresConfirmation ?? false);
  const [steps, setSteps] = useState<MacroStep[]>(macro?.steps ? JSON.parse(JSON.stringify(macro.steps)) : []);
  const [shortcutKey, setShortcutKey] = useState<string>(
    macro?.triggers.find((t) => t.type === 'shortcut')?.config?.shortcutKey || ''
  );
  const [triggerOnStartup, setTriggerOnStartup] = useState<boolean>(
    Boolean(macro?.triggers.some((t) => t.type === 'startup'))
  );

  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testLog, setTestLog] = useState<{ stepIdx: number; name: string; status: string } | null>(null);
  const [testResult, setTestResult] = useState<string | null>(null);

  useEffect(() => {
    if (macro) {
      setName(macro.name);
      setDescription(macro.description);
      setCategory(macro.category);
      setIconName(macro.iconName);
      setColor(macro.color);
      setIsEnabled(macro.isEnabled);
      setRequiresConfirmation(macro.requiresConfirmation ?? false);
      setSteps(JSON.parse(JSON.stringify(macro.steps || [])));
      const sc = macro.triggers.find((t) => t.type === 'shortcut')?.config?.shortcutKey || '';
      setShortcutKey(sc);
      setTriggerOnStartup(macro.triggers.some((t) => t.type === 'startup'));
      setTestResult(null);
      setTestLog(null);
    } else {
      // Nova macro padrão
      setName('');
      setDescription('');
      setCategory('Geral');
      setIconName('zap');
      setColor('amber');
      setIsEnabled(true);
      setRequiresConfirmation(false);
      setSteps([
        {
          id: `step_${Date.now()}_1`,
          name: 'Ativar Display Principal',
          actionType: 'set_display_power',
          params: { displayId: displays[0]?.id || '', enabled: true },
          isEnabled: true,
          onError: 'continue',
        },
      ]);
      setShortcutKey('');
      setTriggerOnStartup(false);
      setTestResult(null);
      setTestLog(null);
    }
  }, [macro, displays]);

  if (!isOpen) return null;

  const categories: MacroCategory[] = [
    'Geral',
    'Jogos',
    'Produtividade',
    'TV & Cinema',
    'Streaming',
    'Avançado',
    'Personalizado',
  ];

  const colors: Array<{ id: any; bg: string; text: string }> = [
    { id: 'amber', bg: 'bg-amber-500', text: 'text-amber-400' },
    { id: 'sky', bg: 'bg-sky-500', text: 'text-sky-400' },
    { id: 'emerald', bg: 'bg-emerald-500', text: 'text-emerald-400' },
    { id: 'purple', bg: 'bg-purple-500', text: 'text-purple-400' },
    { id: 'rose', bg: 'bg-rose-500', text: 'text-rose-400' },
    { id: 'indigo', bg: 'bg-indigo-500', text: 'text-indigo-400' },
  ];

  const icons = [
    { id: 'zap', icon: <Zap className="w-4 h-4" /> },
    { id: 'gamepad', icon: <Gamepad className="w-4 h-4" /> },
    { id: 'tv', icon: <Tv className="w-4 h-4" /> },
    { id: 'briefcase', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'monitor', icon: <Monitor className="w-4 h-4" /> },
    { id: 'sliders', icon: <Sliders className="w-4 h-4" /> },
    { id: 'sparkles', icon: <Sparkles className="w-4 h-4" /> },
  ];

  const handleAddAction = (actionType: MacroActionType) => {
    let defaultParams: Record<string, any> = {};
    let defaultName = 'Nova Ação';

    switch (actionType) {
      case 'set_display_power':
        defaultParams = { displayId: displays[0]?.id || '', enabled: true };
        defaultName = 'Ligar / Desligar Display';
        break;
      case 'set_multiple_displays_power':
        defaultParams = { displayIds: [displays[0]?.id || ''], enabled: true };
        defaultName = 'Ativar / Desativar Vários';
        break;
      case 'apply_profile':
        defaultParams = { profileId: 'profile_work' };
        defaultName = 'Aplicar Perfil';
        break;
      case 'set_resolution':
        defaultParams = { displayId: displays[0]?.id || '', width: 2560, height: 1440 };
        defaultName = 'Alterar Resolução';
        break;
      case 'set_refresh_rate':
        defaultParams = { displayId: displays[0]?.id || '', refreshRate: 144 };
        defaultName = 'Definir Taxa de Hz';
        break;
      case 'set_orientation':
        defaultParams = { displayId: displays[0]?.id || '', orientation: 0 };
        defaultName = 'Alterar Orientação';
        break;
      case 'set_primary_display':
        defaultParams = { displayId: displays[0]?.id || '' };
        defaultName = 'Definir Monitor Principal';
        break;
      case 'align_displays_row':
        defaultParams = {};
        defaultName = 'Alinhar Displays em Linha';
        break;
      case 'identify_displays':
        defaultParams = {};
        defaultName = 'Identificar Telas';
        break;
      case 'query_display_state':
        defaultParams = { displayId: displays[0]?.id || '', variableKey: 'info' };
        defaultName = 'Consultar Estado da Tela';
        break;
      case 'delay':
        defaultParams = { ms: 500 };
        defaultName = 'Aguardar Intervalo';
        break;
      case 'stop_macro':
        defaultParams = { reason: 'Parada programada' };
        defaultName = 'Encerrar Macro';
        break;
      case 'set_variable':
        defaultParams = { key: 'status', value: 'ok' };
        defaultName = 'Definir Variável';
        break;
      case 'invoke_submacro':
        defaultParams = { macroId: '' };
        defaultName = 'Chamar Submacro';
        break;
    }

    const newStep: MacroStep = {
      id: `step_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      name: defaultName,
      actionType,
      params: defaultParams,
      isEnabled: true,
      onError: 'continue',
    };

    setSteps([...steps, newStep]);
    setIsCatalogOpen(false);
  };

  const handleUpdateStep = (index: number, updated: MacroStep) => {
    const next = [...steps];
    next[index] = updated;
    setSteps(next);
  };

  const handleDeleteStep = (index: number) => {
    setSteps(steps.filter((_, i) => i !== index));
  };

  const handleDuplicateStep = (index: number) => {
    const target = steps[index];
    const clone: MacroStep = {
      ...JSON.parse(JSON.stringify(target)),
      id: `step_${Date.now()}_dup`,
      name: `${target.name || 'Etapa'} (Cópia)`,
    };
    const next = [...steps];
    next.splice(index + 1, 0, clone);
    setSteps(next);
  };

  const handleMoveStep = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= steps.length) return;
    const next = [...steps];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    setSteps(next);
  };

  const handleTestNow = async () => {
    setIsTesting(true);
    setTestResult(null);
    setTestLog(null);

    // Cria macro temporária em memória para testar
    const tempMacro: Macro = {
      id: macro?.id || `temp_${Date.now()}`,
      name: name || 'Teste de Macro',
      description,
      category,
      iconName,
      color,
      isEnabled: true,
      triggers: [],
      steps,
      executionHistory: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    macroEngine.saveMacro(tempMacro);

    try {
      const log = await macroEngine.executeMacro(tempMacro.id, (idx, stepName, status) => {
        setTestLog({ stepIdx: idx, name: stepName, status });
      });

      if (log.success) {
        setTestResult(`Sucesso! ${log.stepResults.length} etapas concluídas em ${log.durationMs}ms.`);
      } else {
        setTestResult(`Falha: ${log.errorMessage || 'Erro na execução'}`);
      }
    } catch (e: any) {
      setTestResult(`Erro: ${e.message}`);
    } finally {
      setIsTesting(false);
    }
  };

  const handleSave = () => {
    if (!name.trim()) return;

    const triggers: MacroTrigger[] = [{ type: 'manual', label: 'Clique manual' }];

    if (shortcutKey.trim()) {
      triggers.push({
        type: 'shortcut',
        label: `Atalho ${shortcutKey.trim()}`,
        config: { shortcutKey: shortcutKey.trim() },
      });
    }

    if (triggerOnStartup) {
      triggers.push({
        type: 'startup',
        label: 'Ao iniciar o aplicativo',
      });
    }

    const saved: Macro = {
      id: macro?.id || `macro_${Date.now()}`,
      name: name.trim(),
      description: description.trim() || 'Sem descrição.',
      category,
      iconName,
      color,
      isEnabled,
      requiresConfirmation,
      triggers,
      steps,
      executionHistory: macro?.executionHistory || [],
      createdAt: macro?.createdAt || Date.now(),
      updatedAt: Date.now(),
    };

    onSave(saved);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-3xl my-6 rounded-3xl bg-neutral-900 border border-neutral-800 p-6 shadow-2xl light:bg-white light:border-neutral-200 max-h-[90vh] flex flex-col justify-between">
        {/* Header do Editor */}
        <div className="flex items-start justify-between pb-4 border-b border-neutral-800 light:border-neutral-200">
          <div>
            <h2 className="text-lg font-bold text-neutral-100 light:text-neutral-900">
              {macro ? 'Editar Macro & Automação' : 'Criar Nova Macro'}
            </h2>
            <p className="text-xs text-neutral-400 light:text-neutral-500">
              Configure os gatilhos, parâmetros e a sequência exata de ações para suas telas.
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 light:hover:bg-neutral-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulário & Construtor de Etapas */}
        <div className="py-4 space-y-5 overflow-y-auto flex-1 pr-1">
          {/* Dados Gerais: Nome, Categoria, Ícone e Cor */}
          <div className="p-4 rounded-2xl bg-neutral-950/40 border border-neutral-800 light:bg-neutral-50 light:border-neutral-200 space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-neutral-300 light:text-neutral-700 mb-1">
                  Nome da Macro
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Otimizar para Jogos / Cinema 4K"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded-xl bg-neutral-850 border border-neutral-700 text-neutral-100 focus:outline-none focus:border-amber-500 light:bg-white light:border-neutral-300 light:text-neutral-900 font-medium"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-neutral-300 light:text-neutral-700 mb-1">
                  Categoria
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as MacroCategory)}
                  className="w-full px-3 py-1.5 text-xs rounded-xl bg-neutral-850 border border-neutral-700 text-neutral-100 light:bg-white light:border-neutral-300 light:text-neutral-900"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-300 light:text-neutral-700 mb-1">
                Descrição
              </label>
              <input
                type="text"
                placeholder="Ex: Ativa TV em 4K 120Hz e desativa telas de trabalho."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-1.5 text-xs rounded-xl bg-neutral-850 border border-neutral-700 text-neutral-100 focus:outline-none focus:border-amber-500 light:bg-white light:border-neutral-300 light:text-neutral-900"
              />
            </div>

            {/* Seletor de Ícone e Cor */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-neutral-400 mr-1">Ícone:</span>
                {icons.map((ic) => (
                  <button
                    type="button"
                    key={ic.id}
                    onClick={() => setIconName(ic.id)}
                    className={`p-1.5 rounded-xl border transition-colors ${
                      iconName === ic.id
                        ? 'bg-amber-500 text-neutral-950 font-bold border-amber-500'
                        : 'bg-neutral-800/80 text-neutral-400 border-neutral-700 light:bg-white light:border-neutral-300'
                    }`}
                  >
                    {ic.icon}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-neutral-400 mr-1">Cor:</span>
                {colors.map((c) => (
                  <button
                    type="button"
                    key={c.id}
                    onClick={() => setColor(c.id)}
                    className={`w-5 h-5 rounded-full ${c.bg} transition-transform ${
                      color === c.id ? 'ring-2 ring-white ring-offset-2 ring-offset-neutral-900 scale-110' : 'opacity-70'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Gatilhos e Regras de Execução */}
          <div className="p-4 rounded-2xl bg-neutral-950/40 border border-neutral-800 light:bg-neutral-50 light:border-neutral-200 space-y-3">
            <h3 className="text-xs font-semibold text-neutral-200 light:text-neutral-800 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              Gatilhos de Inicialização
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-medium text-neutral-400 mb-1">
                  Atalho de Teclado Global
                </label>
                <div className="flex items-center gap-2">
                  <Command className="w-3.5 h-3.5 text-neutral-400" />
                  <input
                    type="text"
                    placeholder="Ex: Ctrl+Alt+G ou Ctrl+Shift+T"
                    value={shortcutKey}
                    onChange={(e) => setShortcutKey(e.target.value)}
                    className="w-full px-2.5 py-1 text-xs rounded-xl bg-neutral-850 border border-neutral-700 text-neutral-100 font-mono light:bg-white light:border-neutral-300 light:text-neutral-900"
                  />
                </div>
              </div>

              <div className="flex flex-col justify-end gap-1.5">
                <label className="flex items-center gap-2 cursor-pointer text-neutral-300 light:text-neutral-700">
                  <input
                    type="checkbox"
                    checked={triggerOnStartup}
                    onChange={(e) => setTriggerOnStartup(e.target.checked)}
                    className="rounded border-neutral-700 text-amber-500 focus:ring-amber-500"
                  />
                  <span>Executar automaticamente ao iniciar o Display Hub</span>
                </label>
              </div>
            </div>
          </div>

          {/* Lista de Ações / Etapas da Macro */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-semibold text-neutral-200 light:text-neutral-800">
                  Sequência de Ações ({steps.length})
                </h3>
                <p className="text-[11px] text-neutral-400 light:text-neutral-500">
                  As ações são executadas ordenadamente de cima para baixo.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsCatalogOpen(true)}
                className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 transition-colors shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Adicionar Ação</span>
              </button>
            </div>

            {steps.length === 0 ? (
              <div className="p-8 rounded-2xl border border-dashed border-neutral-800 text-center text-neutral-400 light:border-neutral-300">
                <p className="text-xs">Nenhuma etapa adicionada nesta macro.</p>
                <button
                  type="button"
                  onClick={() => setIsCatalogOpen(true)}
                  className="mt-2 text-xs text-amber-400 font-medium hover:underline"
                >
                  Abrir Catálogo de Ações
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {steps.map((st, idx) => (
                  <MacroStepCard
                    key={st.id}
                    step={st}
                    index={idx}
                    totalSteps={steps.length}
                    displays={displays}
                    onUpdate={(up) => handleUpdateStep(idx, up)}
                    onDelete={() => handleDeleteStep(idx)}
                    onDuplicate={() => handleDuplicateStep(idx)}
                    onMoveUp={() => handleMoveStep(idx, idx - 1)}
                    onMoveDown={() => handleMoveStep(idx, idx + 1)}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Feedback de Teste em Tempo Real */}
          {(isTesting || testLog || testResult) && (
            <div className="p-3.5 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-1.5 text-xs font-mono">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-amber-400 flex items-center gap-1.5">
                  <Play className={`w-3.5 h-3.5 ${isTesting ? 'animate-spin' : ''}`} />
                  Execução de Teste da Macro:
                </span>
                {testResult && <span className="text-emerald-400 font-sans">{testResult}</span>}
              </div>
              {testLog && (
                <p className="text-neutral-400 text-[11px]">
                  Etapa #{testLog.stepIdx + 1}: {testLog.name} — status: <strong>{testLog.status}</strong>
                </p>
              )}
            </div>
          )}
        </div>

        {/* Footer com Botões de Teste e Salvar */}
        <div className="pt-4 border-t border-neutral-800 light:border-neutral-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleTestNow}
            disabled={isTesting || steps.length === 0}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 light:bg-neutral-100 light:text-neutral-800 transition-colors disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5 text-amber-400" />
            <span>{isTesting ? 'Executando...' : 'Testar Sequência Agora'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium rounded-xl text-neutral-400 hover:text-neutral-200 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={!name.trim()}
              className="px-5 py-2 text-xs font-semibold rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 transition-colors shadow-sm disabled:opacity-50"
            >
              Salvar Macro
            </button>
          </div>
        </div>

        {/* Catálogo Extensível de Ações (Drawer / Submodal) */}
        {isCatalogOpen && (
          <div className="absolute inset-0 z-30 rounded-3xl bg-neutral-900/98 backdrop-blur-xl p-6 flex flex-col justify-between overflow-y-auto light:bg-white/98">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-neutral-800 pb-3 light:border-neutral-200">
                <div>
                  <h3 className="text-base font-bold text-neutral-100 light:text-neutral-900">
                    Catálogo de Ações Reais
                  </h3>
                  <p className="text-xs text-neutral-400 light:text-neutral-500">
                    Selecione uma ação para inserir na sua sequência.
                  </p>
                </div>
                <button
                  onClick={() => setIsCatalogOpen(false)}
                  className="p-1 rounded-lg text-neutral-400 hover:text-neutral-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Categoria 1: Ações de Monitor e TV */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                  Ações de Monitor e TV
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    onClick={() => handleAddAction('set_display_power')}
                    className="p-3 rounded-2xl border border-neutral-800 bg-neutral-850/60 hover:border-amber-500/80 text-left light:bg-neutral-50 light:border-neutral-200 transition-colors"
                  >
                    <p className="text-xs font-semibold text-neutral-200 light:text-neutral-800">
                      Ligar / Desligar Display
                    </p>
                    <p className="text-[11px] text-neutral-400 mt-0.5">
                      Ativa ou suspende uma tela individual do Windows.
                    </p>
                  </button>

                  <button
                    onClick={() => handleAddAction('set_multiple_displays_power')}
                    className="p-3 rounded-2xl border border-neutral-800 bg-neutral-850/60 hover:border-amber-500/80 text-left light:bg-neutral-50 light:border-neutral-200 transition-colors"
                  >
                    <p className="text-xs font-semibold text-neutral-200 light:text-neutral-800">
                      Ligar / Desligar Várias Telas
                    </p>
                    <p className="text-[11px] text-neutral-400 mt-0.5">
                      Controle simultâneo em lote para múltiplos displays.
                    </p>
                  </button>

                  <button
                    onClick={() => handleAddAction('set_resolution')}
                    className="p-3 rounded-2xl border border-neutral-800 bg-neutral-850/60 hover:border-amber-500/80 text-left light:bg-neutral-50 light:border-neutral-200 transition-colors"
                  >
                    <p className="text-xs font-semibold text-neutral-200 light:text-neutral-800">
                      Alterar Resolução
                    </p>
                    <p className="text-[11px] text-neutral-400 mt-0.5">
                      Define largura e altura em pixels (ex: 4K, 1440p, 1080p).
                    </p>
                  </button>

                  <button
                    onClick={() => handleAddAction('set_refresh_rate')}
                    className="p-3 rounded-2xl border border-neutral-800 bg-neutral-850/60 hover:border-amber-500/80 text-left light:bg-neutral-50 light:border-neutral-200 transition-colors"
                  >
                    <p className="text-xs font-semibold text-neutral-200 light:text-neutral-800">
                      Alterar Frequência (Hz)
                    </p>
                    <p className="text-[11px] text-neutral-400 mt-0.5">
                      Altera a taxa de atualização (60Hz, 120Hz, 144Hz, 165Hz, etc.).
                    </p>
                  </button>

                  <button
                    onClick={() => handleAddAction('set_orientation')}
                    className="p-3 rounded-2xl border border-neutral-800 bg-neutral-850/60 hover:border-amber-500/80 text-left light:bg-neutral-50 light:border-neutral-200 transition-colors"
                  >
                    <p className="text-xs font-semibold text-neutral-200 light:text-neutral-800">
                      Alterar Orientação
                    </p>
                    <p className="text-[11px] text-neutral-400 mt-0.5">
                      Gira a tela para 0° (Paisagem), 90° (Retrato), 180° ou 270°.
                    </p>
                  </button>

                  <button
                    onClick={() => handleAddAction('set_primary_display')}
                    className="p-3 rounded-2xl border border-neutral-800 bg-neutral-850/60 hover:border-amber-500/80 text-left light:bg-neutral-50 light:border-neutral-200 transition-colors"
                  >
                    <p className="text-xs font-semibold text-neutral-200 light:text-neutral-800">
                      Definir Monitor Principal
                    </p>
                    <p className="text-[11px] text-neutral-400 mt-0.5">
                      Atribui a barra de tarefas primária do Windows para o display.
                    </p>
                  </button>

                  <button
                    onClick={() => handleAddAction('apply_profile')}
                    className="p-3 rounded-2xl border border-neutral-800 bg-neutral-850/60 hover:border-amber-500/80 text-left light:bg-neutral-50 light:border-neutral-200 transition-colors"
                  >
                    <p className="text-xs font-semibold text-neutral-200 light:text-neutral-800">
                      Aplicar Perfil Salvo
                    </p>
                    <p className="text-[11px] text-neutral-400 mt-0.5">
                      Carrega um perfil completo (Trabalho, Jogos, TV ou Personalizado).
                    </p>
                  </button>

                  <button
                    onClick={() => handleAddAction('align_displays_row')}
                    className="p-3 rounded-2xl border border-neutral-800 bg-neutral-850/60 hover:border-amber-500/80 text-left light:bg-neutral-50 light:border-neutral-200 transition-colors"
                  >
                    <p className="text-xs font-semibold text-neutral-200 light:text-neutral-800">
                      Alinhar Telas em Linha
                    </p>
                    <p className="text-[11px] text-neutral-400 mt-0.5">
                      Posiciona todos os monitores lado a lado no desktop.
                    </p>
                  </button>

                  <button
                    onClick={() => handleAddAction('query_display_state')}
                    className="p-3 rounded-2xl border border-neutral-800 bg-neutral-850/60 hover:border-amber-500/80 text-left light:bg-neutral-50 light:border-neutral-200 transition-colors"
                  >
                    <p className="text-xs font-semibold text-neutral-200 light:text-neutral-800">
                      Consultar Estado do Display
                    </p>
                    <p className="text-[11px] text-neutral-400 mt-0.5">
                      Lê conexão, resolução e Hz para usar em condições posteriores.
                    </p>
                  </button>

                  <button
                    onClick={() => handleAddAction('identify_displays')}
                    className="p-3 rounded-2xl border border-neutral-800 bg-neutral-850/60 hover:border-amber-500/80 text-left light:bg-neutral-50 light:border-neutral-200 transition-colors"
                  >
                    <p className="text-xs font-semibold text-neutral-200 light:text-neutral-800">
                      Identificar Telas Fisicamente
                    </p>
                    <p className="text-[11px] text-neutral-400 mt-0.5">
                      Exibe os números nos displays para localização rápida.
                    </p>
                  </button>
                </div>
              </div>

              {/* Categoria 2: Ações de Fluxo e Controle */}
              <div className="space-y-2 pt-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                  Ações de Fluxo e Lógica
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    onClick={() => handleAddAction('delay')}
                    className="p-3 rounded-2xl border border-neutral-800 bg-neutral-850/60 hover:border-purple-500/80 text-left light:bg-neutral-50 light:border-neutral-200 transition-colors"
                  >
                    <p className="text-xs font-semibold text-neutral-200 light:text-neutral-800">
                      Aguardar Intervalo (Delay)
                    </p>
                    <p className="text-[11px] text-neutral-400 mt-0.5">
                      Pausa a execução por milissegundos para estabilização de hardware.
                    </p>
                  </button>

                  <button
                    onClick={() => handleAddAction('stop_macro')}
                    className="p-3 rounded-2xl border border-neutral-800 bg-neutral-850/60 hover:border-purple-500/80 text-left light:bg-neutral-50 light:border-neutral-200 transition-colors"
                  >
                    <p className="text-xs font-semibold text-neutral-200 light:text-neutral-800">
                      Encerrar a Macro
                    </p>
                    <p className="text-[11px] text-neutral-400 mt-0.5">
                      Finaliza a execução antecipadamente com base em lógica.
                    </p>
                  </button>

                  <button
                    onClick={() => handleAddAction('set_variable')}
                    className="p-3 rounded-2xl border border-neutral-800 bg-neutral-850/60 hover:border-purple-500/80 text-left light:bg-neutral-50 light:border-neutral-200 transition-colors"
                  >
                    <p className="text-xs font-semibold text-neutral-200 light:text-neutral-800">
                      Definir Variável de Estado
                    </p>
                    <p className="text-[11px] text-neutral-400 mt-0.5">
                      Armazena dados para consulta em etapas seguintes da automação.
                    </p>
                  </button>

                  <button
                    onClick={() => handleAddAction('invoke_submacro')}
                    className="p-3 rounded-2xl border border-neutral-800 bg-neutral-850/60 hover:border-purple-500/80 text-left light:bg-neutral-50 light:border-neutral-200 transition-colors"
                  >
                    <p className="text-xs font-semibold text-neutral-200 light:text-neutral-800">
                      Invocar Submacro Reutilizável
                    </p>
                    <p className="text-[11px] text-neutral-400 mt-0.5">
                      Executa outra macro cadastrada como sub-rotina.
                    </p>
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-neutral-800 light:border-neutral-200 flex justify-end">
              <button
                type="button"
                onClick={() => setIsCatalogOpen(false)}
                className="px-4 py-1.5 text-xs font-medium rounded-xl text-neutral-400 hover:text-neutral-200"
              >
                Voltar ao Editor
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
