/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Display Identification Colors Utility
 * Paleta refinada e personalizável para identificação de telas em todas as abas
 */

import { DisplayColorId } from '../types/display';

export interface DisplayColorTheme {
  id: DisplayColorId;
  label: string;
  hex: string;
  dotBg: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  cardBorder: string;
  glow: string;
  headerBarBg: string;
  iconBg: string;
  iconText: string;
}

export const DISPLAY_COLOR_PALETTES: DisplayColorTheme[] = [
  {
    id: 'sky',
    label: 'Azul Celeste',
    hex: '#38bdf8',
    dotBg: 'bg-sky-400',
    badgeBg: 'bg-sky-500/15',
    badgeText: 'text-sky-400 light:text-sky-700',
    badgeBorder: 'border-sky-500/30 light:border-sky-500/40',
    cardBorder: 'border-sky-500/70',
    glow: 'rgba(56, 189, 248, 0.25)',
    headerBarBg: 'bg-sky-500',
    iconBg: 'bg-sky-500/15 light:bg-sky-500/10',
    iconText: 'text-sky-400 light:text-sky-600',
  },
  {
    id: 'purple',
    label: 'Violeta',
    hex: '#c084fc',
    dotBg: 'bg-purple-400',
    badgeBg: 'bg-purple-500/15',
    badgeText: 'text-purple-400 light:text-purple-700',
    badgeBorder: 'border-purple-500/30 light:border-purple-500/40',
    cardBorder: 'border-purple-500/70',
    glow: 'rgba(192, 132, 252, 0.25)',
    headerBarBg: 'bg-purple-500',
    iconBg: 'bg-purple-500/15 light:bg-purple-500/10',
    iconText: 'text-purple-400 light:text-purple-600',
  },
  {
    id: 'emerald',
    label: 'Verde Esmeralda',
    hex: '#34d399',
    dotBg: 'bg-emerald-400',
    badgeBg: 'bg-emerald-500/15',
    badgeText: 'text-emerald-400 light:text-emerald-700',
    badgeBorder: 'border-emerald-500/30 light:border-emerald-500/40',
    cardBorder: 'border-emerald-500/70',
    glow: 'rgba(52, 211, 153, 0.25)',
    headerBarBg: 'bg-emerald-500',
    iconBg: 'bg-emerald-500/15 light:bg-emerald-500/10',
    iconText: 'text-emerald-400 light:text-emerald-600',
  },
  {
    id: 'amber',
    label: 'Âmbar Solar',
    hex: '#fbbf24',
    dotBg: 'bg-amber-400',
    badgeBg: 'bg-amber-500/15',
    badgeText: 'text-amber-400 light:text-amber-700',
    badgeBorder: 'border-amber-500/30 light:border-amber-500/40',
    cardBorder: 'border-amber-500/70',
    glow: 'rgba(251, 191, 36, 0.25)',
    headerBarBg: 'bg-amber-500',
    iconBg: 'bg-amber-500/15 light:bg-amber-500/10',
    iconText: 'text-amber-400 light:text-amber-600',
  },
  {
    id: 'rose',
    label: 'Rosa Coral',
    hex: '#fb7185',
    dotBg: 'bg-rose-400',
    badgeBg: 'bg-rose-500/15',
    badgeText: 'text-rose-400 light:text-rose-700',
    badgeBorder: 'border-rose-500/30 light:border-rose-500/40',
    cardBorder: 'border-rose-500/70',
    glow: 'rgba(251, 113, 133, 0.25)',
    headerBarBg: 'bg-rose-500',
    iconBg: 'bg-rose-500/15 light:bg-rose-500/10',
    iconText: 'text-rose-400 light:text-rose-600',
  },
  {
    id: 'orange',
    label: 'Laranja Fogo',
    hex: '#fb923c',
    dotBg: 'bg-orange-400',
    badgeBg: 'bg-orange-500/15',
    badgeText: 'text-orange-400 light:text-orange-700',
    badgeBorder: 'border-orange-500/30 light:border-orange-500/40',
    cardBorder: 'border-orange-500/70',
    glow: 'rgba(251, 146, 60, 0.25)',
    headerBarBg: 'bg-orange-500',
    iconBg: 'bg-orange-500/15 light:bg-orange-500/10',
    iconText: 'text-orange-400 light:text-orange-600',
  },
  {
    id: 'cyan',
    label: 'Ciano Aqua',
    hex: '#22d3ee',
    dotBg: 'bg-cyan-400',
    badgeBg: 'bg-cyan-500/15',
    badgeText: 'text-cyan-400 light:text-cyan-700',
    badgeBorder: 'border-cyan-500/30 light:border-cyan-500/40',
    cardBorder: 'border-cyan-500/70',
    glow: 'rgba(34, 211, 238, 0.25)',
    headerBarBg: 'bg-cyan-500',
    iconBg: 'bg-cyan-500/15 light:bg-cyan-500/10',
    iconText: 'text-cyan-400 light:text-cyan-600',
  },
  {
    id: 'indigo',
    label: 'Índigo Real',
    hex: '#818cf8',
    dotBg: 'bg-indigo-400',
    badgeBg: 'bg-indigo-500/15',
    badgeText: 'text-indigo-400 light:text-indigo-700',
    badgeBorder: 'border-indigo-500/30 light:border-indigo-500/40',
    cardBorder: 'border-indigo-500/70',
    glow: 'rgba(129, 140, 248, 0.25)',
    headerBarBg: 'bg-indigo-500',
    iconBg: 'bg-indigo-500/15 light:bg-indigo-500/10',
    iconText: 'text-indigo-400 light:text-indigo-600',
  },
];

const DEFAULT_ORDER: DisplayColorId[] = [
  'sky',
  'purple',
  'emerald',
  'amber',
  'rose',
  'orange',
  'cyan',
  'indigo',
];

const CUSTOM_COLORS_STORAGE_KEY = 'display_hub_custom_display_colors_v1';

export function getStoredDisplayColors(): Record<string, DisplayColorId> {
  try {
    const raw = localStorage.getItem(CUSTOM_COLORS_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return {};
}

export function saveStoredDisplayColor(displayId: string, colorId: DisplayColorId) {
  try {
    const map = getStoredDisplayColors();
    map[displayId] = colorId;
    localStorage.setItem(CUSTOM_COLORS_STORAGE_KEY, JSON.stringify(map));
  } catch {}
}

export function getDisplayTheme(
  colorId?: string | null,
  fallbackIndex: number = 0,
  displayId?: string
): DisplayColorTheme {
  // 1. Verificar se há cor armazenada pelo usuário para o ID deste monitor
  if (displayId) {
    const storedMap = getStoredDisplayColors();
    if (storedMap[displayId]) {
      const found = DISPLAY_COLOR_PALETTES.find((c) => c.id === storedMap[displayId]);
      if (found) return found;
    }
  }

  // 2. Se colorId foi passado
  if (colorId) {
    const found = DISPLAY_COLOR_PALETTES.find((c) => c.id === colorId);
    if (found) return found;
  }

  // 3. Fallback pela ordem pré-definida
  const targetId = DEFAULT_ORDER[fallbackIndex % DEFAULT_ORDER.length];
  return (
    DISPLAY_COLOR_PALETTES.find((c) => c.id === targetId) || DISPLAY_COLOR_PALETTES[0]
  );
}
