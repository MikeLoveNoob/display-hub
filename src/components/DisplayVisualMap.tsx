/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Display Visual Spatial Map
 * Mapa visual fiel proporcional às resoluções reais, com colisão física estrita
 * (telas nunca se empilham/sobrepõem; o limite é a borda física de cada tela)
 * e tamanho fixo invariante ao mover, com cores personalizadas de identificação.
 */

import React, { useRef, useState, useEffect } from 'react';
import {
  Star,
  Eye,
  AlignHorizontalJustifyCenter,
  ShieldAlert,
  Sparkles,
  Palette,
  Check,
} from 'lucide-react';
import { DisplayDevice, DisplayColorId } from '../types/display';
import {
  getDisplayTheme,
  DISPLAY_COLOR_PALETTES,
} from '../utils/displayColors';

interface DisplayVisualMapProps {
  displays: DisplayDevice[];
  selectedId: string | null;
  isIdentifying: boolean;
  onSelectDisplay: (id: string) => void;
  onUpdatePositions: (positions: Record<string, { x: number; y: number }>) => void;
  onIdentify: () => void;
  onChangeColor?: (displayId: string, color: DisplayColorId) => void;
}

// Escala fixa uniforme para fidelidade exata de tamanho entre resoluções
const FAITHFUL_SCALE = 0.07;

export const DisplayVisualMap: React.FC<DisplayVisualMapProps> = ({
  displays,
  selectedId,
  isIdentifying,
  onSelectDisplay,
  onUpdatePositions,
  onIdentify,
  onChangeColor,
}) => {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [activeColorPickerDisplayId, setActiveColorPickerDisplayId] = useState<string | null>(null);

  // Posições locais mantidas em sincronia com o estado
  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>(() => {
    const init: Record<string, { x: number; y: number }> = {};
    displays.forEach((d) => {
      init[d.id] = { ...d.position };
    });
    return init;
  });

  useEffect(() => {
    const updated: Record<string, { x: number; y: number }> = {};
    displays.forEach((d) => {
      updated[d.id] = { ...d.position };
    });
    setPositions(updated);
  }, [displays]);

  // Estado do arraste
  const [dragState, setDragState] = useState<{
    id: string;
    startClientX: number;
    startClientY: number;
    initialPos: { x: number; y: number };
  } | null>(null);

  const [hasMoved, setHasMoved] = useState(false);
  const [blockedCollisionId, setBlockedCollisionId] = useState<string | null>(null);

  // Retorna a largura e altura virtuais fieis considerando a orientação (0, 90, 180, 270)
  const getDisplayDims = (d: DisplayDevice) => {
    const isRotated = d.orientation === 90 || d.orientation === 270;
    const w = isRotated ? d.resolution.height : d.resolution.width;
    const h = isRotated ? d.resolution.width : d.resolution.height;
    return { w, h };
  };

  // Calcula os limites globais para centralizar a visualização na tela
  let minX = 0;
  let maxX = 3840;
  let minY = 0;
  let maxY = 2160;

  if (displays.length > 0) {
    minX = Math.min(...displays.map((d) => (positions[d.id]?.x ?? d.position.x)));
    maxX = Math.max(
      ...displays.map((d) => {
        const { w } = getDisplayDims(d);
        return (positions[d.id]?.x ?? d.position.x) + w;
      })
    );
    minY = Math.min(...displays.map((d) => (positions[d.id]?.y ?? d.position.y)));
    maxY = Math.max(
      ...displays.map((d) => {
        const { h } = getDisplayDims(d);
        return (positions[d.id]?.y ?? d.position.y) + h;
      })
    );
  }

  const CANVAS_WIDTH = 860;
  const CANVAS_HEIGHT = 380;
  const totalVirtualWidth = maxX - minX;
  const totalVirtualHeight = maxY - minY;

  const offsetX = (CANVAS_WIDTH - totalVirtualWidth * FAITHFUL_SCALE) / 2 - minX * FAITHFUL_SCALE;
  const offsetY = (CANVAS_HEIGHT - totalVirtualHeight * FAITHFUL_SCALE) / 2 - minY * FAITHFUL_SCALE;

  // Início do arraste
  const handlePointerDown = (e: React.PointerEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();

    const currPos = positions[id] || displays.find((d) => d.id === id)?.position || { x: 0, y: 0 };
    setDragState({
      id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      initialPos: { ...currPos },
    });
    setHasMoved(false);
    setBlockedCollisionId(null);
  };

  // Motor de física anti-sobreposição (AABB Collision Avoidance com deslizamento de borda)
  useEffect(() => {
    if (!dragState) return;

    const targetDisplay = displays.find((d) => d.id === dragState.id);
    if (!targetDisplay) return;

    const targetDims = getDisplayDims(targetDisplay);
    const otherDisplays = displays.filter((d) => d.id !== dragState.id);

    const checkCollision = (boxX: number, boxY: number): { collides: boolean; otherId?: string } => {
      for (const other of otherDisplays) {
        const oPos = positions[other.id] || other.position;
        const oDims = getDisplayDims(other);

        const overlapsX = boxX < oPos.x + oDims.w && boxX + targetDims.w > oPos.x;
        const overlapsY = boxY < oPos.y + oDims.h && boxY + targetDims.h > oPos.y;

        if (overlapsX && overlapsY) {
          return { collides: true, otherId: other.id };
        }
      }
      return { collides: false };
    };

    const handlePointerMove = (e: PointerEvent) => {
      const deltaScreenX = e.clientX - dragState.startClientX;
      const deltaScreenY = e.clientY - dragState.startClientY;

      if (Math.abs(deltaScreenX) > 2 || Math.abs(deltaScreenY) > 2) {
        setHasMoved(true);
      }

      const deltaVirtualX = Math.round(deltaScreenX / FAITHFUL_SCALE);
      const deltaVirtualY = Math.round(deltaScreenY / FAITHFUL_SCALE);

      const rawNextX = dragState.initialPos.x + deltaVirtualX;
      const rawNextY = dragState.initialPos.y + deltaVirtualY;

      const directCollision = checkCollision(rawNextX, rawNextY);

      if (!directCollision.collides) {
        setBlockedCollisionId(null);
        setPositions((prev) => ({
          ...prev,
          [dragState.id]: { x: rawNextX, y: rawNextY },
        }));
        return;
      }

      setBlockedCollisionId(directCollision.otherId || null);

      const currPos = positions[dragState.id] || dragState.initialPos;
      const collisionSlideX = checkCollision(rawNextX, currPos.y);
      if (!collisionSlideX.collides) {
        setPositions((prev) => ({
          ...prev,
          [dragState.id]: { x: rawNextX, y: currPos.y },
        }));
        return;
      }

      const collisionSlideY = checkCollision(currPos.x, rawNextY);
      if (!collisionSlideY.collides) {
        setPositions((prev) => ({
          ...prev,
          [dragState.id]: { x: currPos.x, y: rawNextY },
        }));
        return;
      }
    };

    const handlePointerUp = () => {
      if (!hasMoved) {
        onSelectDisplay(dragState.id);
      } else {
        onUpdatePositions(positions);
      }
      setDragState(null);
      setBlockedCollisionId(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [dragState, hasMoved, positions, displays, onSelectDisplay, onUpdatePositions]);

  // Alinhar todas as telas em linha contínua sem sobreposição
  const handleAlignRow = () => {
    const next: Record<string, { x: number; y: number }> = {};
    let runX = 0;
    displays.forEach((d) => {
      const { w } = getDisplayDims(d);
      next[d.id] = { x: runX, y: 0 };
      if (d.isEnabled) runX += w;
    });
    setPositions(next);
    onUpdatePositions(next);
  };

  // Inverter posições mantendo as bordas coladas
  const handleSwapOrder = () => {
    if (displays.length < 2) return;
    const d1 = displays[0];
    const d2 = displays[1];
    const dims2 = getDisplayDims(d2);

    const next: Record<string, { x: number; y: number }> = { ...positions };
    next[d2.id] = { x: 0, y: 0 };
    next[d1.id] = { x: dims2.w, y: 0 };

    setPositions(next);
    onUpdatePositions(next);
  };

  return (
    <div className="rounded-3xl border bg-neutral-900/40 backdrop-blur-xl border-neutral-800/80 p-6 light:bg-white light:border-neutral-200/90 shadow-sm transition-all">
      {/* Header com Regras Físicas Claras e Legenda de Cores */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold tracking-tight text-neutral-100 light:text-neutral-900">
              Disposição Espacial Fiel dos Displays
            </h2>
            <span className="text-[11px] font-mono text-emerald-400 light:text-emerald-700 bg-emerald-500/10 px-2 py-0.5 rounded-full">
              Colisão Física Ativa · Sem Empilhamento
            </span>
          </div>
          <p className="text-xs text-neutral-400 light:text-neutral-500 mt-1">
            As telas possuem dimensões rigorosamente proporcionais à sua resolução real e cores personalizadas para identificação imediata.
          </p>
        </div>

        {/* Ações de Alinhamento e Identificação */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleAlignRow}
            className="px-3 py-1.5 text-xs font-medium rounded-xl transition-colors bg-neutral-800/80 hover:bg-neutral-700/80 text-neutral-300 border border-neutral-700/60 light:bg-neutral-100 light:hover:bg-neutral-200 light:text-neutral-700 light:border-neutral-300 flex items-center gap-1.5"
            title="Alinhar todas as telas lado a lado sem sobreposição"
          >
            <AlignHorizontalJustifyCenter className="w-3.5 h-3.5 opacity-70" />
            <span>Alinhar em Linha</span>
          </button>

          <button
            onClick={handleSwapOrder}
            className="px-3 py-1.5 text-xs font-medium rounded-xl transition-colors bg-neutral-800/80 hover:bg-neutral-700/80 text-neutral-300 border border-neutral-700/60 light:bg-neutral-100 light:hover:bg-neutral-200 light:text-neutral-700 light:border-neutral-300"
            title="Trocar ordem dos dois primeiros monitores"
          >
            Trocar Posições
          </button>

          <button
            onClick={onIdentify}
            className="px-3 py-1.5 text-xs font-medium rounded-xl transition-colors bg-neutral-800/80 hover:bg-neutral-700/80 text-amber-400 border border-neutral-700/60 light:bg-neutral-100 light:hover:bg-neutral-200 light:text-amber-700 light:border-neutral-300 flex items-center gap-1.5"
            title="Exibir números nas telas físicas"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Identificar</span>
          </button>
        </div>
      </div>

      {/* Legenda de Identificação por Cores */}
      <div className="flex items-center gap-2 flex-wrap mb-4 pb-3 border-b border-neutral-800/60 light:border-neutral-200/60 text-xs">
        <span className="text-[11px] font-medium text-neutral-400 light:text-neutral-500 mr-1 flex items-center gap-1">
          <Palette className="w-3.5 h-3.5 text-amber-400" />
          <span>Cores de Identificação:</span>
        </span>
        {displays.map((display, index) => {
          const theme = getDisplayTheme(display.color, index, display.id);
          return (
            <div
              key={display.id}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[11px] font-medium ${theme.badgeBg} ${theme.badgeText} ${theme.badgeBorder}`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs"
                style={{ backgroundColor: theme.hex }}
              />
              <span className="font-semibold truncate max-w-[140px]">{display.name}</span>
              <span className="opacity-70 text-[10px]">({theme.label})</span>
            </div>
          );
        })}
      </div>

      {/* Canvas Espacial com Tamanho Proporcional Fiel e Barreira Física */}
      <div
        ref={canvasRef}
        className="relative w-full h-96 rounded-2xl border border-neutral-800/70 bg-neutral-950/80 light:bg-neutral-100/80 light:border-neutral-200 overflow-hidden flex items-center justify-center select-none shadow-inner"
        style={{
          backgroundImage:
            'radial-gradient(circle, rgba(150, 150, 150, 0.12) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      >
        {/* Linhas de referência sutis da Área de Trabalho Virtual */}
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <div className="w-full border-t border-neutral-800/40 light:border-neutral-300/40" />
        </div>
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <div className="h-full border-l border-neutral-800/40 light:border-neutral-300/40" />
        </div>

        {/* Caixa de renderização das telas com tamanho fixo imutável durante o arraste */}
        <div
          className="relative w-full h-full"
          style={{ width: `${CANVAS_WIDTH}px`, height: `${CANVAS_HEIGHT}px` }}
        >
          {displays.map((display, index) => {
            const pos = positions[display.id] || display.position;
            const { w, h } = getDisplayDims(display);
            const theme = getDisplayTheme(display.color, index, display.id);

            const boxWidth = Math.round(w * FAITHFUL_SCALE);
            const boxHeight = Math.round(h * FAITHFUL_SCALE);
            const left = Math.round(pos.x * FAITHFUL_SCALE + offsetX);
            const top = Math.round(pos.y * FAITHFUL_SCALE + offsetY);

            const isSelected = display.id === selectedId;
            const isDraggingThis = dragState?.id === display.id;
            const isCollidingWithThis = blockedCollisionId === display.id;
            const isActive = display.isEnabled;
            const isPickerOpen = activeColorPickerDisplayId === display.id;

            return (
              <div
                key={display.id}
                onPointerDown={(e) => handlePointerDown(e, display.id)}
                className={`absolute rounded-2xl cursor-grab active:cursor-grabbing p-3 flex flex-col justify-between transition-colors select-none overflow-hidden ${
                  isCollidingWithThis
                    ? 'ring-2 ring-red-400 border-red-500 bg-red-950/30'
                    : isDraggingThis
                    ? 'ring-2 ring-white border-2 shadow-2xl z-30 bg-neutral-850 text-white light:bg-white'
                    : isSelected
                    ? 'ring-2 border-2 shadow-lg bg-neutral-850/95 text-neutral-100 z-20 light:bg-white'
                    : isActive
                    ? 'border-2 bg-neutral-850/80 text-neutral-200 hover:border-neutral-500 shadow-sm z-10 light:bg-white/90 light:text-neutral-800'
                    : 'border border-dashed border-neutral-800 bg-neutral-900/40 text-neutral-500 opacity-60 z-0 light:bg-neutral-200/50 light:border-neutral-400'
                }`}
                style={{
                  width: `${boxWidth}px`,
                  height: `${boxHeight}px`,
                  left: `${left}px`,
                  top: `${top}px`,
                  borderColor: isCollidingWithThis
                    ? '#ef4444'
                    : isSelected || isDraggingThis
                    ? theme.hex
                    : isActive
                    ? `${theme.hex}99`
                    : undefined,
                  boxShadow: isSelected ? `0 0 16px ${theme.glow}` : undefined,
                }}
              >
                {/* Faixa superior com a cor personalizada */}
                <div
                  className="absolute top-0 left-0 right-0 h-1.5 transition-colors"
                  style={{ backgroundColor: theme.hex }}
                />

                {/* Header do Box */}
                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-5 h-5 rounded-lg flex items-center justify-center font-bold text-xs text-neutral-950 shadow-xs"
                      style={{ backgroundColor: isActive ? theme.hex : '#525252' }}
                    >
                      {index + 1}
                    </span>
                    {display.isPrimary && (
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 light:fill-amber-600 light:text-amber-600" />
                    )}
                  </div>

                  {/* Seletor Rápido de Cor na Própria Tela */}
                  <div className="relative pointer-events-auto" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveColorPickerDisplayId(isPickerOpen ? null : display.id)
                      }
                      className="w-4 h-4 rounded-full border border-white/50 light:border-neutral-700 shadow-xs hover:scale-125 transition-transform"
                      style={{ backgroundColor: theme.hex }}
                      title={`Cor: ${theme.label}. Clique para alterar`}
                    />

                    {isPickerOpen && (
                      <div className="absolute right-0 mt-1 w-40 rounded-2xl bg-neutral-900 border border-neutral-700 p-2 shadow-2xl z-40 light:bg-white light:border-neutral-200 animate-in fade-in zoom-in-95">
                        <div className="text-[10px] font-mono text-neutral-400 mb-1 px-1 font-semibold">
                          Mudar Cor:
                        </div>
                        <div className="grid grid-cols-4 gap-1">
                          {DISPLAY_COLOR_PALETTES.map((pal) => (
                            <button
                              key={pal.id}
                              type="button"
                              onClick={() => {
                                onChangeColor?.(display.id, pal.id);
                                setActiveColorPickerDisplayId(null);
                              }}
                              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-transform hover:scale-115 ${
                                pal.id === theme.id ? 'ring-2 ring-white scale-105' : ''
                              }`}
                              style={{ backgroundColor: pal.hex }}
                              title={pal.label}
                            >
                              {pal.id === theme.id && (
                                <Check className="w-3 h-3 text-neutral-950 stroke-[3]" />
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Conteúdo Central */}
                <div className="my-auto pointer-events-none text-center px-1">
                  <p className="text-xs font-semibold truncate leading-tight">
                    {display.name}
                  </p>
                  <p className="text-[10px] font-mono tabular-nums text-neutral-400 light:text-neutral-500 mt-0.5">
                    {display.resolution.width} × {display.resolution.height} · {display.refreshRate}Hz
                  </p>
                </div>

                {/* Footer do Box: Coordenadas em Tempo Real */}
                <div className="flex items-center justify-between text-[10px] font-mono text-neutral-400 light:text-neutral-500 pointer-events-none">
                  <span>{display.orientation !== 0 ? `${display.orientation}°` : '0°'}</span>
                  <span className={isDraggingThis ? 'text-amber-400 font-bold' : ''}>
                    X:{pos.x} Y:{pos.y}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Barra de Status e Dica de Interação */}
      <div className="mt-3 flex items-center justify-between text-[11px] text-neutral-400 light:text-neutral-500 px-1">
        <span className="flex items-center gap-1.5">
          <Sparkles className="w-3 h-3 text-amber-400" />
          <span>Arraste livre com o mouse. Clique na bolinha colorida de qualquer tela para personalizar sua cor.</span>
        </span>

        {dragState && (
          <span className="font-mono text-amber-400 light:text-amber-600 font-semibold">
            Movendo: {displays.find((d) => d.id === dragState.id)?.name}
          </span>
        )}
      </div>
    </div>
  );
};
