/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Scene Card Component
 * Cartão de cena no estilo Apple Home com ativação em 1 clique e representação visual das telas
 */

import React from 'react';
import {
  Briefcase,
  Tv,
  Gamepad2,
  Film,
  Video,
  Monitor,
  Sliders,
  Sparkles,
  Presentation,
  Star,
  Coffee,
  Code,
  Check,
  Play,
  MoreVertical,
  Edit2,
  Copy,
  Trash2,
} from 'lucide-react';
import { Scene } from '../../types/scene';
import { getDisplayTheme } from '../../utils/displayColors';

interface SceneCardProps {
  scene: Scene;
  isActive: boolean;
  isApplying: boolean;
  onApply: (scene: Scene) => void;
  onEdit: (scene: Scene) => void;
  onDuplicate: (sceneId: string) => void;
  onDelete: (sceneId: string) => void;
  onToggleFavorite: (sceneId: string) => void;
}

export const SceneCard: React.FC<SceneCardProps> = ({
  scene,
  isActive,
  isApplying,
  onApply,
  onEdit,
  onDuplicate,
  onDelete,
  onToggleFavorite,
}) => {
  const [showMenu, setShowMenu] = React.useState(false);

  const renderIcon = (iconName: string) => {
    switch (iconName) {
      case 'tv':
        return <Tv className="w-5 h-5" />;
      case 'gamepad':
        return <Gamepad2 className="w-5 h-5" />;
      case 'film':
        return <Film className="w-5 h-5" />;
      case 'video':
        return <Video className="w-5 h-5" />;
      case 'monitor':
        return <Monitor className="w-5 h-5" />;
      case 'sliders':
        return <Sliders className="w-5 h-5" />;
      case 'sparkles':
        return <Sparkles className="w-5 h-5" />;
      case 'presentation':
        return <Presentation className="w-5 h-5" />;
      case 'coffee':
        return <Coffee className="w-5 h-5" />;
      case 'code':
        return <Code className="w-5 h-5" />;
      default:
        return <Briefcase className="w-5 h-5" />;
    }
  };

  const getColorClasses = (color: string) => {
    switch (color) {
      case 'purple':
        return {
          bg: 'bg-purple-500/15',
          text: 'text-purple-400 light:text-purple-700',
          borderActive: 'border-purple-500/80 ring-purple-500/40',
          btn: 'bg-purple-500 hover:bg-purple-400 text-neutral-950',
          accent: 'text-purple-400',
        };
      case 'sky':
        return {
          bg: 'bg-sky-500/15',
          text: 'text-sky-400 light:text-sky-700',
          borderActive: 'border-sky-500/80 ring-sky-500/40',
          btn: 'bg-sky-500 hover:bg-sky-400 text-neutral-950',
          accent: 'text-sky-400',
        };
      case 'emerald':
        return {
          bg: 'bg-emerald-500/15',
          text: 'text-emerald-400 light:text-emerald-700',
          borderActive: 'border-emerald-500/80 ring-emerald-500/40',
          btn: 'bg-emerald-500 hover:bg-emerald-400 text-neutral-950',
          accent: 'text-emerald-400',
        };
      case 'rose':
        return {
          bg: 'bg-rose-500/15',
          text: 'text-rose-400 light:text-rose-700',
          borderActive: 'border-rose-500/80 ring-rose-500/40',
          btn: 'bg-rose-500 hover:bg-rose-400 text-white',
          accent: 'text-rose-400',
        };
      case 'indigo':
        return {
          bg: 'bg-indigo-500/15',
          text: 'text-indigo-400 light:text-indigo-700',
          borderActive: 'border-indigo-500/80 ring-indigo-500/40',
          btn: 'bg-indigo-500 hover:bg-indigo-400 text-white',
          accent: 'text-indigo-400',
        };
      default:
        return {
          bg: 'bg-amber-500/15',
          text: 'text-amber-400 light:text-amber-700',
          borderActive: 'border-amber-500/80 ring-amber-500/40',
          btn: 'bg-amber-500 hover:bg-amber-400 text-neutral-950',
          accent: 'text-amber-400',
        };
    }
  };

  const colors = getColorClasses(scene.color);
  const activeDisplays = scene.displays.filter((d) => d.isEnabled);
  const primaryDisplay = scene.displays.find((d) => d.isPrimary && d.isEnabled);

  return (
    <div
      onClick={() => onApply(scene)}
      className={`group relative p-5 rounded-3xl border transition-all duration-200 cursor-pointer flex flex-col justify-between text-left select-none ${
        isActive
          ? `bg-neutral-900/90 border-2 shadow-lg ring-1 ${colors.borderActive} light:bg-white`
          : 'bg-neutral-900/50 hover:bg-neutral-900/80 border-neutral-800/80 hover:border-neutral-700/90 shadow-sm hover:shadow-md light:bg-white light:border-neutral-200/90 light:hover:bg-neutral-50/90'
      }`}
    >
      <div>
        {/* Topo do Card */}
        <div className="flex items-start justify-between gap-3 mb-3.5">
          <div className="flex items-center gap-3">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-105 ${colors.bg} ${colors.text}`}
            >
              {renderIcon(scene.iconName)}
            </div>

            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-mono text-neutral-400 light:text-neutral-500">
                  {scene.category}
                </span>
                {isActive && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 light:text-emerald-700 bg-emerald-500/15 px-2 py-0.5 rounded-full">
                    <Check className="w-3 h-3 stroke-[3]" />
                    Ativa
                  </span>
                )}
              </div>
              <h3 className="text-base font-bold text-neutral-100 light:text-neutral-900 truncate max-w-[200px] sm:max-w-[220px]">
                {scene.name}
              </h3>
            </div>
          </div>

          {/* Ações Rápidas: Favoritar & Menu */}
          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => onToggleFavorite(scene.id)}
              className={`p-1.5 rounded-xl transition-colors ${
                scene.isFavorite
                  ? 'text-amber-400 light:text-amber-600'
                  : 'text-neutral-500 hover:text-neutral-300 light:hover:text-neutral-700'
              }`}
              title={scene.isFavorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
            >
              <Star className={`w-4 h-4 ${scene.isFavorite ? 'fill-current' : ''}`} />
            </button>

            <div className="relative">
              <button
                onClick={() => setShowMenu(!showMenu)}
                className="p-1.5 rounded-xl text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 light:hover:bg-neutral-100 transition-colors"
                title="Opções da cena"
              >
                <MoreVertical className="w-4 h-4" />
              </button>

              {showMenu && (
                <div
                  className="absolute right-0 mt-1 w-40 rounded-2xl bg-neutral-900 border border-neutral-800 p-1.5 shadow-2xl z-30 light:bg-white light:border-neutral-200 text-xs"
                  onClick={() => setShowMenu(false)}
                >
                  <button
                    onClick={() => onEdit(scene)}
                    className="w-full flex items-center gap-2 px-3 py-1.5 rounded-xl text-neutral-300 hover:text-neutral-100 hover:bg-neutral-800 light:text-neutral-700 light:hover:bg-neutral-100"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Editar Cena</span>
                  </button>
                  <button
                    onClick={() => onDuplicate(scene.id)}
                    className="w-full flex items-center gap-2 px-3 py-1.5 rounded-xl text-neutral-300 hover:text-neutral-100 hover:bg-neutral-800 light:text-neutral-700 light:hover:bg-neutral-100"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Duplicar</span>
                  </button>
                  <button
                    onClick={() => onDelete(scene.id)}
                    className="w-full flex items-center gap-2 px-3 py-1.5 rounded-xl text-red-400 hover:bg-neutral-800 light:hover:bg-neutral-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Excluir</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Descrição */}
        {scene.description && (
          <p className="text-xs text-neutral-400 light:text-neutral-600 line-clamp-2 leading-relaxed mb-3">
            {scene.description}
          </p>
        )}

        {/* Representação Visual Fiel das Telas Envolvidas */}
        <div className="p-3 rounded-2xl bg-neutral-950/40 border border-neutral-850/60 light:bg-neutral-50 light:border-neutral-200/80 mb-3 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-mono text-neutral-400 light:text-neutral-500">
            <span>
              {activeDisplays.length} de {scene.displays.length} {activeDisplays.length === 1 ? 'tela ativa' : 'telas ativas'}
            </span>
            {primaryDisplay && (
              <span className="truncate max-w-[130px]">
                Principal: {primaryDisplay.name?.split(' ')[0] || 'Monitor'}
              </span>
            )}
          </div>

          {/* Mini-retângulos dos displays na cena com cores de identificação */}
          <div className="flex items-center gap-1.5 pt-0.5 flex-wrap">
            {scene.displays.map((disp, idx) => {
              const theme = getDisplayTheme(undefined, idx, disp.id);
              return (
                <div
                  key={disp.id || idx}
                  className={`px-2 py-1 rounded-lg text-[10px] font-mono font-medium flex items-center gap-1.5 border transition-all ${
                    disp.isEnabled
                      ? 'bg-neutral-800/90 text-neutral-200 light:bg-white light:text-neutral-800 shadow-xs'
                      : 'bg-neutral-900/30 border-dashed border-neutral-800 text-neutral-500 opacity-60'
                  }`}
                  style={{
                    borderColor: disp.isEnabled ? `${theme.hex}99` : undefined,
                  }}
                  title={`${disp.name || `Tela ${idx + 1}`} (${theme.label}) - ${disp.isEnabled ? `${disp.resolution.width}×${disp.resolution.height} @ ${disp.refreshRate}Hz` : 'Desativado'}`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: theme.hex }}
                  />
                  <span>Tela {idx + 1}</span>
                  {disp.isPrimary && disp.isEnabled && (
                    <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                  )}
                  {disp.isEnabled && (
                    <span className="opacity-75">{disp.refreshRate}Hz</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Botão Principal de Ativação em 1 Clique */}
      <div className="pt-2 border-t border-neutral-800/40 light:border-neutral-200/60 flex items-center justify-between">
        <span className="text-[11px] font-medium text-neutral-400 light:text-neutral-500">
          {isActive ? 'Ambiente atualmente ativo' : 'Toque para alternar ambiente'}
        </span>

        <button
          type="button"
          disabled={isApplying}
          onClick={(e) => {
            e.stopPropagation();
            onApply(scene);
          }}
          className={`flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm ${
            isActive
              ? 'bg-neutral-800 text-neutral-200 border border-neutral-700 light:bg-neutral-100 light:text-neutral-800'
              : `${colors.btn}`
          }`}
        >
          {isApplying ? (
            <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
          ) : isActive ? (
            <Check className="w-3.5 h-3.5" />
          ) : (
            <Play className="w-3.5 h-3.5 fill-current" />
          )}
          <span>{isApplying ? 'Aplicando...' : isActive ? 'Ativa' : 'Ativar Cena'}</span>
        </button>
      </div>
    </div>
  );
};
