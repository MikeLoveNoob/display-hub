/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Macro Manager Dashboard
 * Painel completo de macros e automações com visual inspirado no Apple Atalhos / Casa
 */

import React, { useState, useEffect } from 'react';
import {
  Play,
  Plus,
  Edit2,
  Copy,
  Trash2,
  Clock,
  Zap,
  Gamepad,
  Tv,
  Briefcase,
  Monitor,
  Sliders,
  Sparkles,
  Repeat,
  Cpu,
  CheckCircle2,
  Layers,
  Search,
  Filter,
} from 'lucide-react';
import { Macro, MacroCategory } from '../../types/macro';
import { DisplayDevice } from '../../types/display';
import { macroEngine } from '../../services/macroEngine';
import { MacroEditorModal } from './MacroEditorModal';
import { MacroHistoryModal } from './MacroHistoryModal';

interface MacroManagerProps {
  displays: DisplayDevice[];
  onDisplaysChanged: () => void;
  onShowToast: (msg: string) => void;
}

export const MacroManager: React.FC<MacroManagerProps> = ({
  displays,
  onDisplaysChanged,
  onShowToast,
}) => {
  // Hooks no topo
  const [macros, setMacros] = useState<Macro[]>(() => macroEngine.getMacros());
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingMacro, setEditingMacro] = useState<Macro | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [historyMacro, setHistoryMacro] = useState<Macro | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [executingId, setExecutingId] = useState<string | null>(null);

  useEffect(() => {
    setMacros(macroEngine.getMacros());
  }, []);

  const categories: Array<{ id: string; label: string }> = [
    { id: 'Todas', label: 'Todas as Macros' },
    { id: 'Jogos', label: 'Jogos' },
    { id: 'Produtividade', label: 'Produtividade' },
    { id: 'TV & Cinema', label: 'TV & Cinema' },
    { id: 'Geral', label: 'Geral' },
  ];

  const filteredMacros = macros.filter((m) => {
    const matchesCat = selectedCategory === 'Todas' || m.category === selectedCategory;
    const matchesSearch =
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const handleExecute = async (macro: Macro, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!macro.isEnabled) {
      onShowToast(`A macro "${macro.name}" está desativada.`);
      return;
    }

    setExecutingId(macro.id);
    onShowToast(`Executando macro "${macro.name}"...`);

    try {
      const log = await macroEngine.executeMacro(macro.id);
      if (log.success) {
        onShowToast(`Macro "${macro.name}" concluída com sucesso (${log.durationMs}ms)!`);
      } else {
        onShowToast(`Falha na macro "${macro.name}": ${log.errorMessage}`);
      }
      onDisplaysChanged();
      setMacros(macroEngine.getMacros());
    } catch (err: any) {
      onShowToast(`Erro: ${err?.message || 'Falha na execução'}`);
    } finally {
      setExecutingId(null);
    }
  };

  const handleSaveMacro = (saved: Macro) => {
    macroEngine.saveMacro(saved);
    setMacros(macroEngine.getMacros());
    setIsEditorOpen(false);
    setEditingMacro(null);
    onShowToast(`Macro "${saved.name}" salva com sucesso.`);
  };

  const handleDuplicate = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const copy = macroEngine.duplicateMacro(id);
    if (copy) {
      setMacros(macroEngine.getMacros());
      onShowToast(`Macro "${copy.name}" duplicada.`);
    }
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    macroEngine.deleteMacro(id);
    setMacros(macroEngine.getMacros());
    onShowToast('Macro excluída.');
  };

  const handleToggleEnable = (macro: Macro, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = { ...macro, isEnabled: !macro.isEnabled };
    macroEngine.saveMacro(updated);
    setMacros(macroEngine.getMacros());
    onShowToast(`Macro "${macro.name}" ${updated.isEnabled ? 'ativada' : 'pausada'}.`);
  };

  const renderIcon = (iconName: string) => {
    switch (iconName) {
      case 'gamepad':
        return <Gamepad className="w-5 h-5" />;
      case 'tv':
        return <Tv className="w-5 h-5" />;
      case 'briefcase':
        return <Briefcase className="w-5 h-5" />;
      case 'monitor':
        return <Monitor className="w-5 h-5" />;
      case 'sliders':
        return <Sliders className="w-5 h-5" />;
      case 'sparkles':
        return <Sparkles className="w-5 h-5" />;
      case 'repeat':
        return <Repeat className="w-5 h-5" />;
      case 'cpu':
        return <Cpu className="w-5 h-5" />;
      default:
        return <Zap className="w-5 h-5" />;
    }
  };

  const getColorClasses = (color: string) => {
    switch (color) {
      case 'purple':
        return {
          bg: 'bg-purple-500/15',
          text: 'text-purple-400 light:text-purple-700',
          border: 'border-purple-500/30',
          btn: 'bg-purple-500 hover:bg-purple-400 text-neutral-950',
        };
      case 'sky':
        return {
          bg: 'bg-sky-500/15',
          text: 'text-sky-400 light:text-sky-700',
          border: 'border-sky-500/30',
          btn: 'bg-sky-500 hover:bg-sky-400 text-neutral-950',
        };
      case 'emerald':
        return {
          bg: 'bg-emerald-500/15',
          text: 'text-emerald-400 light:text-emerald-700',
          border: 'border-emerald-500/30',
          btn: 'bg-emerald-500 hover:bg-emerald-400 text-neutral-950',
        };
      case 'rose':
        return {
          bg: 'bg-rose-500/15',
          text: 'text-rose-400 light:text-rose-700',
          border: 'border-rose-500/30',
          btn: 'bg-rose-500 hover:bg-rose-400 text-white',
        };
      case 'indigo':
        return {
          bg: 'bg-indigo-500/15',
          text: 'text-indigo-400 light:text-indigo-700',
          border: 'border-indigo-500/30',
          btn: 'bg-indigo-500 hover:bg-indigo-400 text-white',
        };
      default:
        return {
          bg: 'bg-amber-500/15',
          text: 'text-amber-400 light:text-amber-700',
          border: 'border-amber-500/30',
          btn: 'bg-amber-500 hover:bg-amber-400 text-neutral-950',
        };
    }
  };

  return (
    <div className="space-y-6">
      {/* Header da Central de Macros */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold tracking-tight text-neutral-100 light:text-neutral-900">
              Macros & Automações Personalizadas
            </h2>
            <span className="text-xs font-mono text-amber-400 light:text-amber-600 bg-amber-400/10 px-2 py-0.5 rounded-full">
              Motor v2.0
            </span>
          </div>
          <p className="text-xs text-neutral-400 light:text-neutral-500 mt-1">
            Crie fluxos automatizados, sequências condicionais e atalhos rápidos para alternar resoluções, frequências e disposições de telas.
          </p>
        </div>

        <button
          onClick={() => {
            setEditingMacro(null);
            setIsEditorOpen(true);
          }}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-2xl bg-amber-500 hover:bg-amber-400 text-neutral-950 transition-colors shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Nova Macro</span>
        </button>
      </div>

      {/* Barra de Filtros e Busca */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        {/* Filtro de Categorias (Segmented controls) */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCategory(c.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-xl whitespace-nowrap transition-colors ${
                selectedCategory === c.id
                  ? 'bg-neutral-800 text-neutral-100 font-semibold shadow-sm light:bg-neutral-200 light:text-neutral-900'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900/50 light:text-neutral-600 light:hover:text-neutral-900 light:hover:bg-neutral-100'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Busca rápida */}
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-500" />
          <input
            type="text"
            placeholder="Buscar macro..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-neutral-900/60 border border-neutral-800 text-neutral-200 placeholder-neutral-500 focus:outline-none focus:border-amber-500 light:bg-white light:border-neutral-200 light:text-neutral-900"
          />
        </div>
      </div>

      {/* Grid de Macros (Cards Apple Shortcuts / Home style) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredMacros.map((macro) => {
          const colorStyles = getColorClasses(macro.color);
          const isRunning = executingId === macro.id;
          const shortcut = macro.triggers.find((t) => t.type === 'shortcut')?.config?.shortcutKey;

          return (
            <div
              key={macro.id}
              onClick={() => {
                setEditingMacro(macro);
                setIsEditorOpen(true);
              }}
              className={`group relative p-5 rounded-3xl border transition-all duration-200 cursor-pointer flex flex-col justify-between text-left ${
                macro.isEnabled
                  ? 'bg-neutral-900/50 hover:bg-neutral-900/80 border-neutral-800/80 hover:border-neutral-700 shadow-sm light:bg-white light:border-neutral-200/90 light:hover:bg-neutral-50/90'
                  : 'bg-neutral-900/25 border-neutral-850/60 opacity-60 light:bg-neutral-100/60 light:border-neutral-200/60'
              }`}
            >
              <div>
                {/* Header do Card da Macro */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-colors ${colorStyles.bg} ${colorStyles.text}`}
                  >
                    {renderIcon(macro.iconName)}
                  </div>

                  {/* Botões Rápidos de Ação: Executar & Menu */}
                  <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    {/* Botão de Executar Principal */}
                    <button
                      type="button"
                      onClick={(e) => handleExecute(macro, e)}
                      disabled={isRunning || !macro.isEnabled}
                      className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm ${colorStyles.btn} disabled:opacity-50`}
                      title="Executar macro agora"
                    >
                      <Play className={`w-3.5 h-3.5 fill-current ${isRunning ? 'animate-spin' : ''}`} />
                      <span>{isRunning ? 'Rodando...' : 'Executar'}</span>
                    </button>
                  </div>
                </div>

                {/* Título & Descrição */}
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-neutral-100 light:text-neutral-900 truncate">
                      {macro.name}
                    </h3>
                  </div>
                  <p className="text-xs text-neutral-400 light:text-neutral-500 line-clamp-2 leading-relaxed">
                    {macro.description}
                  </p>
                </div>
              </div>

              {/* Rodapé do Card da Macro */}
              <div className="mt-4 pt-3 border-t border-neutral-800/40 light:border-neutral-200/60 flex items-center justify-between text-[11px] text-neutral-400 light:text-neutral-500">
                <div className="flex items-center gap-2">
                  <span className="font-mono">{macro.steps.length} {macro.steps.length === 1 ? 'etapa' : 'etapas'}</span>
                  {shortcut && (
                    <>
                      <span>·</span>
                      <span className="font-mono px-1.5 py-0.5 rounded bg-neutral-800 light:bg-neutral-200 text-neutral-300 light:text-neutral-700">
                        {shortcut}
                      </span>
                    </>
                  )}
                </div>

                {/* Ações secundárias discretas */}
                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => {
                      setHistoryMacro(macro);
                      setIsHistoryOpen(true);
                    }}
                    className="p-1 rounded text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 light:hover:bg-neutral-100 transition-colors"
                    title="Ver histórico de execuções"
                  >
                    <Clock className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={(e) => handleDuplicate(macro.id, e)}
                    className="p-1 rounded text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 light:hover:bg-neutral-100 transition-colors"
                    title="Duplicar macro"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={(e) => handleToggleEnable(macro, e)}
                    className={`p-1 rounded text-xs transition-colors ${
                      macro.isEnabled ? 'text-emerald-400' : 'text-neutral-500'
                    }`}
                    title={macro.isEnabled ? 'Pausar macro' : 'Ativar macro'}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={(e) => handleDelete(macro.id, e)}
                    className="p-1 rounded text-neutral-500 hover:text-red-400 hover:bg-neutral-800 light:hover:bg-neutral-100 transition-colors"
                    title="Excluir macro"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Editor Modal */}
      <MacroEditorModal
        macro={editingMacro}
        isOpen={isEditorOpen}
        displays={displays}
        onClose={() => {
          setIsEditorOpen(false);
          setEditingMacro(null);
        }}
        onSave={handleSaveMacro}
      />

      {/* Histórico Modal */}
      <MacroHistoryModal
        macro={historyMacro}
        isOpen={isHistoryOpen}
        onClose={() => {
          setIsHistoryOpen(false);
          setHistoryMacro(null);
        }}
      />
    </div>
  );
};
