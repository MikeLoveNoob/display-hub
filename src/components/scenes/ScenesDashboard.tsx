/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Scenes Dashboard (Tela Inicial Centralizada em Cenas)
 * Painel visual principal focado na alternância de ambientes em 1 clique
 */

import React, { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Star,
  CheckCircle2,
  Sparkles,
  RotateCcw,
  Sliders,
  Move,
  Layers,
  Zap,
  ShieldCheck,
  AlertTriangle,
  Play,
  Monitor,
} from 'lucide-react';
import { Scene, SceneCategory } from '../../types/scene';
import { DisplayDevice } from '../../types/display';
import { sceneService } from '../../services/sceneService';
import { SceneCard } from './SceneCard';
import { SceneEditorModal } from './SceneEditorModal';

interface ScenesDashboardProps {
  displays: DisplayDevice[];
  onDisplaysChanged: () => void;
  onShowToast: (msg: string) => void;
  onNavigateToTab: (tab: 'monitores' | 'editor' | 'macros') => void;
}

export const ScenesDashboard: React.FC<ScenesDashboardProps> = ({
  displays,
  onDisplaysChanged,
  onShowToast,
  onNavigateToTab,
}) => {
  // Hooks no topo
  const [scenes, setScenes] = useState<Scene[]>(() => sceneService.getScenes());
  const [activeSceneId, setActiveSceneId] = useState<string | null>(() => sceneService.getActiveSceneId());
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [showOnlyFavorites, setShowOnlyFavorites] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingScene, setEditingScene] = useState<Scene | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [applyingSceneId, setApplyingSceneId] = useState<string | null>(null);
  const [canRollback, setCanRollback] = useState<boolean>(() => Boolean(sceneService.getPreviousSnapshot()));

  useEffect(() => {
    setScenes(sceneService.getScenes());
    setActiveSceneId(sceneService.getActiveSceneId());
  }, []);

  const categories = [
    'Todas',
    'Favoritas',
    'Produtividade',
    'Entretenimento',
    'Jogos',
    'Criação',
    'Geral',
  ];

  const filteredScenes = scenes.filter((s) => {
    if (showOnlyFavorites || selectedCategory === 'Favoritas') {
      if (!s.isFavorite) return false;
    } else if (selectedCategory !== 'Todas') {
      if (s.category !== selectedCategory) return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = s.name.toLowerCase().includes(q);
      const matchDesc = s.description?.toLowerCase().includes(q) ?? false;
      return matchName || matchDesc;
    }
    return true;
  });

  const activeScene = scenes.find((s) => s.id === activeSceneId);

  // Aplicação de cena em 1 clique
  const handleApplyScene = async (scene: Scene) => {
    setApplyingSceneId(scene.id);
    onShowToast(`Aplicando cena "${scene.name}"...`);

    try {
      const result = await sceneService.applyScene(scene.id, displays);
      if (result.success) {
        setActiveSceneId(scene.id);
        setCanRollback(true);
        if (result.warnings && result.warnings.length > 0) {
          onShowToast(`${result.message} (Aviso: ${result.warnings[0]})`);
        } else {
          onShowToast(result.message);
        }
        onDisplaysChanged();
      } else {
        onShowToast(`Falha ao aplicar cena: ${result.message}`);
        onDisplaysChanged();
      }
    } catch (err: any) {
      onShowToast(`Erro: ${err?.message || 'Falha ao aplicar cena'}`);
    } finally {
      setApplyingSceneId(null);
    }
  };

  const handleRollback = async () => {
    const res = await sceneService.rollbackPreviousState();
    if (res.success) {
      onShowToast(res.message);
      onDisplaysChanged();
      setCanRollback(false);
    } else {
      onShowToast(res.message);
    }
  };

  const handleSaveScene = (saved: Scene, applyImmediately: boolean) => {
    sceneService.saveScene(saved);
    setScenes(sceneService.getScenes());
    setIsEditorOpen(false);
    setEditingScene(null);
    onShowToast(`Cena "${saved.name}" salva com sucesso!`);

    if (applyImmediately) {
      handleApplyScene(saved);
    }
  };

  const handleDuplicate = (sceneId: string) => {
    const copy = sceneService.duplicateScene(sceneId);
    if (copy) {
      setScenes(sceneService.getScenes());
      onShowToast(`Cena "${copy.name}" duplicada.`);
    }
  };

  const handleDelete = (sceneId: string) => {
    sceneService.deleteScene(sceneId);
    setScenes(sceneService.getScenes());
    setActiveSceneId(sceneService.getActiveSceneId());
    onShowToast('Cena excluída.');
  };

  const handleToggleFavorite = (sceneId: string) => {
    sceneService.toggleFavorite(sceneId);
    setScenes(sceneService.getScenes());
  };

  return (
    <div className="space-y-6">
      {/* Banner Superior da Tela Inicial: Identidade & Cena Ativa */}
      <div className="p-6 rounded-3xl bg-neutral-900/60 border border-neutral-800/80 backdrop-blur-xl light:bg-white light:border-neutral-200/90 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[11px] font-mono text-amber-400 light:text-amber-600 bg-amber-400/10 px-2 py-0.5 rounded-full">
              Painel Central de Ambientes
            </span>
            <span className="text-xs text-neutral-500">·</span>
            <span className="text-xs text-neutral-400 light:text-neutral-500 font-mono">
              {displays.filter((d) => d.isEnabled).length} de {displays.length} saídas ativas
            </span>
          </div>

          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-neutral-100 light:text-neutral-900">
              Cenas Personalizadas
            </h1>
            {activeScene && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 light:text-emerald-800 text-xs font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Ativa: {activeScene.name}</span>
              </div>
            )}
          </div>

          <p className="text-xs text-neutral-400 light:text-neutral-500 mt-1">
            Alterne instantaneamente o comportamento dos seus monitores e TVs com um único clique.
          </p>
        </div>

        {/* Ações de Topo: Nova Cena + Rollback de Proteção */}
        <div className="flex items-center gap-2.5 shrink-0">
          {canRollback && (
            <button
              onClick={handleRollback}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-2xl bg-neutral-800/80 hover:bg-neutral-700 text-amber-300 border border-amber-500/30 light:bg-amber-50 light:text-amber-800 transition-colors"
              title="Restaurar estado anterior das telas em caso de problema"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Desfazer Última Troca</span>
            </button>
          )}

          <button
            onClick={() => {
              setEditingScene(null);
              setIsEditorOpen(true);
            }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-2xl bg-amber-500 hover:bg-amber-400 text-neutral-950 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Nova Cena</span>
          </button>
        </div>
      </div>

      {/* Barra de Filtros, Categorias e Pesquisa */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Filtros em Pílulas */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setSelectedCategory(cat);
                setShowOnlyFavorites(cat === 'Favoritas');
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-xl whitespace-nowrap transition-colors ${
                selectedCategory === cat
                  ? 'bg-neutral-800 text-neutral-100 shadow-sm light:bg-neutral-200 light:text-neutral-900'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900/50 light:text-neutral-600 light:hover:text-neutral-900 light:hover:bg-neutral-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Busca rápida de cenas */}
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-500" />
          <input
            type="text"
            placeholder="Buscar por nome..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-neutral-900/60 border border-neutral-800 text-neutral-200 placeholder-neutral-500 focus:outline-none focus:border-amber-500 light:bg-white light:border-neutral-200 light:text-neutral-900"
          />
        </div>
      </div>

      {/* Grade de Cartões de Cenas (Grade Adaptável) */}
      {filteredScenes.length === 0 ? (
        <div className="p-12 rounded-3xl border border-dashed border-neutral-800 text-center text-neutral-400 light:border-neutral-300 light:text-neutral-500 space-y-3">
          <Sparkles className="w-10 h-10 mx-auto opacity-40 text-amber-400" />
          <h3 className="text-base font-bold text-neutral-200 light:text-neutral-800">
            Nenhuma cena encontrada
          </h3>
          <p className="text-xs max-w-md mx-auto">
            Crie sua primeira cena para alternar resoluções, frequências e monitores com apenas um clique.
          </p>
          <button
            onClick={() => {
              setEditingScene(null);
              setIsEditorOpen(true);
            }}
            className="px-4 py-2 text-xs font-bold rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 transition-colors shadow-sm inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Criar Primeira Cena</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredScenes.map((scene) => (
            <SceneCard
              key={scene.id}
              scene={scene}
              isActive={scene.id === activeSceneId}
              isApplying={applyingSceneId === scene.id}
              onApply={handleApplyScene}
              onEdit={(s) => {
                setEditingScene(s);
                setIsEditorOpen(true);
              }}
              onDuplicate={handleDuplicate}
              onDelete={handleDelete}
              onToggleFavorite={handleToggleFavorite}
            />
          ))}
        </div>
      )}

      {/* Atalhos Rápidos para Ferramentas Avançadas */}
      <div className="pt-4 border-t border-neutral-900 light:border-neutral-200 flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-400 light:text-neutral-500">
        <span className="font-medium">Acesso rápido às ferramentas avançadas:</span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigateToTab('monitores')}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border border-neutral-800 light:bg-white light:border-neutral-200 light:text-neutral-700 transition-colors"
          >
            <Sliders className="w-3.5 h-3.5 text-amber-400" />
            <span>Ajuste Individual de Monitores</span>
          </button>
          <button
            onClick={() => onNavigateToTab('editor')}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border border-neutral-800 light:bg-white light:border-neutral-200 light:text-neutral-700 transition-colors"
          >
            <Move className="w-3.5 h-3.5 text-sky-400" />
            <span>Disposição Espacial 2D</span>
          </button>
          <button
            onClick={() => onNavigateToTab('macros')}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border border-neutral-800 light:bg-white light:border-neutral-200 light:text-neutral-700 transition-colors"
          >
            <Zap className="w-3.5 h-3.5 text-purple-400" />
            <span>Automações & Macros</span>
          </button>
        </div>
      </div>

      {/* Modal de Criação / Edição de Cena */}
      <SceneEditorModal
        scene={editingScene}
        isOpen={isEditorOpen}
        displays={displays}
        onClose={() => {
          setIsEditorOpen(false);
          setEditingScene(null);
        }}
        onSave={handleSaveScene}
      />
    </div>
  );
};
