/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Title Bar & Top Navigation
 * Experiência centralizada em Cenas, Monitores, Disposição Espacial e Automações
 */

import React from 'react';
import {
  Monitor,
  Sun,
  Moon,
  Terminal,
  RefreshCw,
  Eye,
  Zap,
  Sparkles,
  Move,
  Plus,
  Sliders,
  CheckCircle2,
  FileJson,
} from 'lucide-react';
import { useTheme } from './ThemeContext';
import { DisplayServiceStatus } from '../types/display';

export type ActiveNavTab = 'cenas' | 'monitores' | 'editor' | 'macros';

interface TitleBarProps {
  activeTab: ActiveNavTab;
  onSelectTab: (tab: ActiveNavTab) => void;
  runtimeStatus: DisplayServiceStatus | null;
  activeSceneName?: string | null;
  onOpenNewScene?: () => void;
  onOpenGuide: () => void;
  onOpenBackup?: () => void;
  onIdentify: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
}

export const TitleBar: React.FC<TitleBarProps> = ({
  activeTab,
  onSelectTab,
  runtimeStatus,
  activeSceneName,
  onOpenNewScene,
  onOpenGuide,
  onOpenBackup,
  onIdentify,
  onRefresh,
  isRefreshing,
}) => {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <header className="sticky top-0 z-40 w-full border-b backdrop-blur-2xl transition-colors duration-200 bg-neutral-950/85 border-neutral-800/80 light:bg-white/90 light:border-neutral-200/90">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-3">
        {/* Brand Zone & Active Scene Indicator */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => onSelectTab('cenas')}
            className="flex items-center gap-2.5 text-left group focus:outline-none"
          >
            <div className="w-8 h-8 rounded-xl flex items-center justify-center bg-amber-500 text-neutral-950 font-bold shadow-sm transition-transform group-hover:scale-105">
              <Monitor className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-sm font-bold tracking-tight text-neutral-100 light:text-neutral-900 leading-none block">
                Display Hub
              </span>
              <span className="text-[10px] text-neutral-400 light:text-neutral-500 font-mono hidden sm:inline">
                Windows 10/11
              </span>
            </div>
          </button>

          {/* Active Scene Badge */}
          {activeSceneName && (
            <div className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 light:text-emerald-700 text-[11px] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="truncate max-w-[140px]">{activeSceneName}</span>
            </div>
          )}

          {/* Runtime Mode Indicator */}
          <button
            onClick={onOpenGuide}
            title="Clique para ver instruções de compilação nativa no Windows 10/11 (Tauri 2 + Rust)"
            className={`hidden lg:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium transition-colors ${
              runtimeStatus?.isNative
                ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                : 'bg-neutral-800/80 text-neutral-400 hover:text-neutral-200 light:bg-neutral-100 light:text-neutral-600'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                runtimeStatus?.isNative ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            <span>{runtimeStatus?.isNative ? 'Tauri 2 (Win32)' : 'Simulador Web'}</span>
          </button>
        </div>

        {/* Center Zone: 4 Segmented Tabs (Cenas, Monitores, Disposição 2D, Automações) */}
        <nav className="flex items-center p-1 rounded-2xl bg-neutral-900/90 border border-neutral-800/90 light:bg-neutral-100 light:border-neutral-200/90 overflow-x-auto">
          <button
            onClick={() => onSelectTab('cenas')}
            className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
              activeTab === 'cenas'
                ? 'bg-amber-500 text-neutral-950 font-bold shadow-sm'
                : 'text-neutral-400 hover:text-neutral-200 light:text-neutral-600 light:hover:text-neutral-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Cenas</span>
          </button>

          <button
            onClick={() => onSelectTab('monitores')}
            className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
              activeTab === 'monitores'
                ? 'bg-neutral-800 text-neutral-100 shadow-sm light:bg-white light:text-neutral-900'
                : 'text-neutral-400 hover:text-neutral-200 light:text-neutral-600 light:hover:text-neutral-900'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Monitores</span>
          </button>

          <button
            onClick={() => onSelectTab('editor')}
            className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
              activeTab === 'editor'
                ? 'bg-neutral-800 text-neutral-100 shadow-sm light:bg-white light:text-neutral-900'
                : 'text-neutral-400 hover:text-neutral-200 light:text-neutral-600 light:hover:text-neutral-900'
            }`}
          >
            <Move className="w-3.5 h-3.5" />
            <span>Disposição 2D</span>
          </button>

          <button
            onClick={() => onSelectTab('macros')}
            className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
              activeTab === 'macros'
                ? 'bg-neutral-800 text-neutral-100 shadow-sm light:bg-white light:text-neutral-900'
                : 'text-neutral-400 hover:text-neutral-200 light:text-neutral-600 light:hover:text-neutral-900'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Automações</span>
            <span className="sm:hidden">Macros</span>
          </button>
        </nav>

        {/* Actions Zone */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Botão Rápido: Nova Cena */}
          {onOpenNewScene && (
            <button
              onClick={onOpenNewScene}
              className="hidden sm:flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 light:bg-amber-500/20 light:text-amber-800 border border-amber-500/30 transition-colors"
              title="Criar nova cena personalizada"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span className="hidden lg:inline">Nova Cena</span>
            </button>
          )}

          {/* Identificar Telas */}
          <button
            onClick={onIdentify}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-xl transition-colors text-neutral-300 hover:text-neutral-100 hover:bg-neutral-900 light:text-neutral-600 light:hover:text-neutral-900 light:hover:bg-neutral-100"
            title="Identificar telas físicas no desktop"
          >
            <Eye className="w-3.5 h-3.5 text-amber-400 light:text-amber-600" />
            <span className="hidden xl:inline">Identificar</span>
          </button>

          {/* Recarregar */}
          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            className="p-1.5 rounded-xl transition-colors text-neutral-400 hover:text-neutral-100 hover:bg-neutral-900 light:text-neutral-500 light:hover:text-neutral-900 light:hover:bg-neutral-100"
            title="Recarregar telas conectadas"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>

          {/* Backup e Restauração */}
          {onOpenBackup && (
            <button
              onClick={onOpenBackup}
              className="p-1.5 rounded-xl transition-colors text-neutral-400 hover:text-neutral-100 hover:bg-neutral-900 light:text-neutral-500 light:hover:text-neutral-900 light:hover:bg-neutral-100"
              title="Backup e Restauração (Exportar / Importar JSON)"
              aria-label="Backup e Restauração"
            >
              <FileJson className="w-3.5 h-3.5 text-amber-400 light:text-amber-600" />
            </button>
          )}

          {/* Guia Tauri */}
          <button
            onClick={onOpenGuide}
            className="hidden sm:flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-xl transition-colors text-neutral-300 hover:text-neutral-100 hover:bg-neutral-900 light:text-neutral-600 light:hover:text-neutral-900 light:hover:bg-neutral-100"
            title="Instruções de compilação para Windows"
          >
            <Terminal className="w-3.5 h-3.5 text-sky-400 light:text-sky-600" />
            <span className="hidden 2xl:inline">Compilar (.exe)</span>
          </button>

          {/* Alternador de Tema */}
          <button
            onClick={toggleTheme}
            className="p-1.5 rounded-xl transition-colors text-neutral-400 hover:text-neutral-100 hover:bg-neutral-900 light:text-neutral-500 light:hover:text-neutral-900 light:hover:bg-neutral-100"
            title={isDark ? 'Tema Claro' : 'Tema Escuro'}
            aria-label="Alternar tema"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-neutral-700" />}
          </button>
        </div>
      </div>
    </header>
  );
};
