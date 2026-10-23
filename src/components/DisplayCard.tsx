/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Display Card Component
 * Cartão minimalista inspirado nos tiles táteis do aplicativo Casa (Apple Home)
 * com identificação de cor personalizável
 */

import React, { useState } from 'react';
import { Monitor, Tv, Star, RotateCw, Palette, Check } from 'lucide-react';
import { DisplayDevice, DisplayColorId } from '../types/display';
import {
  getDisplayTheme,
  DISPLAY_COLOR_PALETTES,
} from '../utils/displayColors';

interface DisplayCardProps {
  display: DisplayDevice;
  index: number;
  isSelected: boolean;
  isIdentifying: boolean;
  onSelect: () => void;
  onTogglePower: (e: React.MouseEvent) => void;
  onChangeColor?: (displayId: string, color: DisplayColorId) => void;
}

export const DisplayCard: React.FC<DisplayCardProps> = ({
  display,
  index,
  isSelected,
  isIdentifying,
  onSelect,
  onTogglePower,
  onChangeColor,
}) => {
  const [showColorPicker, setShowColorPicker] = useState(false);
  const isTV = display.deviceType === 'tv';
  const isActive = display.isEnabled;
  const theme = getDisplayTheme(display.color, index, display.id);

  const orientationLabel = {
    0: '0° Paisagem',
    90: '90° Retrato',
    180: '180° Invertido',
    270: '270° Retrato Inv.',
  }[display.orientation];

  return (
    <div
      onClick={onSelect}
      className={`group relative rounded-3xl transition-all duration-200 cursor-pointer overflow-hidden border p-5 flex flex-col justify-between text-left ${
        isActive
          ? 'bg-neutral-900/60 hover:bg-neutral-900/85 border-neutral-800/80 hover:border-neutral-700 shadow-sm hover:shadow-md light:bg-white light:border-neutral-200/90 light:hover:bg-neutral-50/90'
          : 'bg-neutral-900/25 hover:bg-neutral-900/40 border-neutral-850/60 opacity-60 light:bg-neutral-100/60 light:border-neutral-200/60'
      } ${
        isSelected
          ? `ring-2 ring-amber-500/80 border-amber-500/50 shadow-amber-500/10`
          : ''
      }`}
    >
      {/* Faixa sutil no topo com a cor personalizada de identificação */}
      <div
        className="absolute top-0 left-0 right-0 h-1 transition-colors"
        style={{ backgroundColor: theme.hex }}
      />

      {/* Indicador de Identificação de Tela (pisca ao clicar em Identificar Telas) */}
      {isIdentifying && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-pulse">
          <div
            className="w-16 h-16 rounded-2xl font-bold text-3xl flex items-center justify-center shadow-2xl text-neutral-950"
            style={{ backgroundColor: theme.hex }}
          >
            {index + 1}
          </div>
        </div>
      )}

      {/* Topo do Card: Ícone + Título + Seletor de Cor + Switch */}
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-colors ${
              isActive
                ? `${theme.iconBg} ${theme.iconText}`
                : 'bg-neutral-800/60 text-neutral-500 light:bg-neutral-200/80 light:text-neutral-500'
            }`}
          >
            {isTV ? (
              <Tv className="w-5 h-5 stroke-[1.8]" />
            ) : (
              <Monitor className="w-5 h-5 stroke-[1.8]" />
            )}
          </div>

          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-mono text-neutral-400 light:text-neutral-500">
                Tela {index + 1}
              </span>

              {/* Tag / Botão de Cor Personalizável */}
              <div className="relative" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => setShowColorPicker(!showColorPicker)}
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold border transition-all hover:scale-105 ${theme.badgeBg} ${theme.badgeText} ${theme.badgeBorder}`}
                  title="Clique para alterar a cor de identificação deste monitor"
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0 shadow-xs"
                    style={{ backgroundColor: theme.hex }}
                  />
                  <span>{theme.label}</span>
                </button>

                {/* Popover de Escolha de Cor */}
                {showColorPicker && (
                  <div
                    className="absolute left-0 mt-1 w-44 rounded-2xl bg-neutral-900 border border-neutral-700 p-2 shadow-2xl z-30 light:bg-white light:border-neutral-200 animate-in fade-in zoom-in-95"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="text-[10px] font-mono text-neutral-400 light:text-neutral-500 mb-1.5 px-1 font-semibold">
                      Cor de Identificação:
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 p-0.5">
                      {DISPLAY_COLOR_PALETTES.map((pal) => (
                        <button
                          key={pal.id}
                          type="button"
                          onClick={() => {
                            onChangeColor?.(display.id, pal.id);
                            setShowColorPicker(false);
                          }}
                          className={`w-8 h-8 rounded-xl flex items-center justify-center transition-transform hover:scale-110 border ${
                            pal.id === theme.id
                              ? 'border-white light:border-neutral-900 ring-2 ring-amber-400'
                              : 'border-transparent'
                          }`}
                          style={{ backgroundColor: pal.hex }}
                          title={pal.label}
                        >
                          {pal.id === theme.id && (
                            <Check className="w-4 h-4 text-neutral-950 stroke-[3]" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {display.isPrimary && (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-400 light:text-amber-700 bg-amber-400/10 light:bg-amber-500/15 px-1.5 py-0.5 rounded-md">
                  <Star className="w-2.5 h-2.5 fill-current" />
                  Principal
                </span>
              )}
            </div>
            <h3 className="text-sm font-semibold text-neutral-100 light:text-neutral-900 truncate max-w-[170px] sm:max-w-[200px]">
              {display.name}
            </h3>
          </div>
        </div>

        {/* Tactile Power Switch (Apple Home style) */}
        <button
          type="button"
          role="switch"
          aria-checked={isActive}
          onClick={(e) => {
            e.stopPropagation();
            onTogglePower(e);
          }}
          title={isActive ? 'Desativar este display' : 'Ativar este display'}
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
            isActive ? 'bg-amber-500' : 'bg-neutral-700/80 light:bg-neutral-300'
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
              isActive ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {/* Especificações Visuais Minimalistas */}
      <div className="space-y-1 pt-3 border-t border-neutral-800/40 light:border-neutral-200/60">
        <div className="text-xs font-mono tabular-nums text-neutral-300 light:text-neutral-700 font-medium flex items-center flex-wrap gap-1.5">
          <span>{display.resolution.width} × {display.resolution.height}</span>
          <span className="text-neutral-600 light:text-neutral-300">·</span>
          <span>{display.refreshRate} Hz</span>
          <span className="text-neutral-600 light:text-neutral-300">·</span>
          <span>{display.aspectRatio}</span>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-neutral-400 light:text-neutral-500">
          <RotateCw className="w-2.5 h-2.5 opacity-60" />
          <span>{orientationLabel}</span>
          <span className="text-neutral-600 light:text-neutral-300">·</span>
          <span>{display.connectionType}</span>
          {display.hdrEnabled && (
            <>
              <span className="text-neutral-600 light:text-neutral-300">·</span>
              <span className="text-amber-400 light:text-amber-600 font-medium">HDR</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
