/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Display Configuration Inspector
 * Painel completo de configurações de resolução, taxa de atualização, rotação,
 * disposição e cor de identificação personalizada da tela
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  Star,
  RotateCw,
  Monitor,
  Tv,
  Info,
  Check,
  ShieldAlert,
  Sparkles,
  Layers,
  Palette,
} from 'lucide-react';
import {
  DisplayDevice,
  DisplayOrientation,
  DisplayServiceStatus,
  DisplayColorId,
} from '../types/display';
import {
  DISPLAY_COLOR_PALETTES,
  getDisplayTheme,
} from '../utils/displayColors';

interface DisplayConfigDrawerProps {
  display: DisplayDevice | null;
  runtimeStatus: DisplayServiceStatus | null;
  isOpen: boolean;
  onClose: () => void;
  onApplyConfig: (
    id: string,
    config: {
      resolution?: { width: number; height: number };
      refreshRate?: number;
      orientation?: DisplayOrientation;
      scalePercent?: number;
      hdrEnabled?: boolean;
    }
  ) => Promise<void>;
  onSetPrimary: (id: string) => Promise<void>;
  onToggleEnabled: (id: string, enabled: boolean) => Promise<void>;
  onSetColor?: (id: string, color: DisplayColorId) => Promise<void>;
}

export const DisplayConfigDrawer: React.FC<DisplayConfigDrawerProps> = ({
  display,
  runtimeStatus,
  isOpen,
  onClose,
  onApplyConfig,
  onSetPrimary,
  onToggleEnabled,
  onSetColor,
}) => {
  const [selectedWidth, setSelectedWidth] = useState(display?.resolution.width ?? 1920);
  const [selectedHeight, setSelectedHeight] = useState(display?.resolution.height ?? 1080);
  const [selectedHz, setSelectedHz] = useState(display?.refreshRate ?? 60);
  const [selectedOrientation, setSelectedOrientation] = useState<DisplayOrientation>(display?.orientation ?? 0);
  const [selectedScale, setSelectedScale] = useState(display?.scalePercent ?? 100);
  const [hdrEnabled, setHdrEnabled] = useState(display?.hdrEnabled ?? false);
  const [selectedColor, setSelectedColor] = useState<DisplayColorId>(display?.color ?? 'sky');
  const [isSaving, setIsSaving] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  useEffect(() => {
    if (display) {
      setSelectedWidth(display.resolution.width);
      setSelectedHeight(display.resolution.height);
      setSelectedHz(display.refreshRate);
      setSelectedOrientation(display.orientation);
      setSelectedScale(display.scalePercent);
      setHdrEnabled(display.hdrEnabled);
      setSelectedColor(display.color ?? 'sky');
      setFeedbackMsg(null);
    }
  }, [display]);

  if (!isOpen || !display) return null;

  const currentTheme = getDisplayTheme(selectedColor, 0, display.id);

  const handleColorChange = async (col: DisplayColorId) => {
    setSelectedColor(col);
    if (onSetColor) {
      await onSetColor(display.id, col);
      setFeedbackMsg(`Cor de identificação alterada para ${getDisplayTheme(col).label}.`);
      setTimeout(() => setFeedbackMsg(null), 2500);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    setFeedbackMsg(null);
    try {
      await onApplyConfig(display.id, {
        resolution: { width: selectedWidth, height: selectedHeight },
        refreshRate: selectedHz,
        orientation: selectedOrientation,
        scalePercent: selectedScale,
        hdrEnabled,
      });
      setFeedbackMsg(
        runtimeStatus?.isNative
          ? 'Configurações aplicadas com sucesso ao Windows!'
          : 'Configurações simuladas salvas no preview da interface.'
      );
      setTimeout(() => setFeedbackMsg(null), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  const commonResolutions = [
    { width: 3840, height: 2160, label: '3840 × 2160 (4K UHD)', aspect: '16:9' },
    { width: 3440, height: 1440, label: '3440 × 1440 (Ultrawide)', aspect: '21:9' },
    { width: 2560, height: 1440, label: '2560 × 1440 (QHD 2K)', aspect: '16:9' },
    { width: 1920, height: 1200, label: '1920 × 1200 (WUXGA)', aspect: '16:10' },
    { width: 1920, height: 1080, label: '1920 × 1080 (Full HD)', aspect: '16:9' },
  ];

  const refreshRateOptions = [60, 75, 100, 120, 144, 165, 240];

  const orientationOptions: Array<{ value: DisplayOrientation; label: string; desc: string }> = [
    { value: 0, label: '0° Paisagem', desc: 'Padrão horizontal' },
    { value: 90, label: '90° Retrato', desc: 'Vertical (código/leitura)' },
    { value: 180, label: '180° Invertido', desc: 'Paisagem de cabeça para baixo' },
    { value: 270, label: '270° Retrato Inv.', desc: 'Vertical invertido' },
  ];

  const scaleOptions = [100, 125, 150, 175, 200];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-sm transition-opacity">
      <div className="relative w-full max-w-lg h-full bg-neutral-900 border-l border-neutral-800 shadow-2xl flex flex-col justify-between overflow-y-auto light:bg-white light:border-neutral-200">
        {/* Faixa Superior com a Cor de Identificação Ativa */}
        <div
          className="h-1.5 w-full transition-colors shrink-0"
          style={{ backgroundColor: currentTheme.hex }}
        />

        {/* Header do Drawer */}
        <div className="p-6 border-b border-neutral-800 light:border-neutral-200 flex items-start justify-between gap-4 sticky top-0 bg-neutral-900/90 backdrop-blur-md light:bg-white/90 z-10">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-colors ${currentTheme.iconBg} ${currentTheme.iconText}`}
            >
              {display.deviceType === 'tv' ? <Tv className="w-5 h-5" /> : <Monitor className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-bold text-neutral-100 light:text-neutral-900">
                  {display.name}
                </h2>
                {display.isPrimary && (
                  <span className="text-[11px] font-medium text-amber-400 light:text-amber-600 bg-amber-400/10 light:bg-amber-500/15 px-2 py-0.5 rounded-md flex items-center gap-1">
                    <Star className="w-3 h-3 fill-current" />
                    Principal
                  </span>
                )}
                {/* Badge da Cor de Identificação */}
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${currentTheme.badgeBg} ${currentTheme.badgeText} ${currentTheme.badgeBorder}`}
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: currentTheme.hex }}
                  />
                  <span>{currentTheme.label}</span>
                </span>
              </div>
              <p className="text-xs font-mono text-neutral-400 light:text-neutral-500 mt-0.5">
                {display.id} · {display.connectionType}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 light:hover:bg-neutral-100 light:text-neutral-500 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Corpo de Configurações */}
        <div className="p-6 space-y-6">
          {/* SEÇÃO NOVA: COR DE IDENTIFICAÇÃO PERSONALIZADA */}
          <div className="p-4 rounded-2xl border border-neutral-800 bg-neutral-850/60 light:bg-neutral-50 light:border-neutral-200 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-amber-400 light:text-amber-600" />
                <span className="text-xs font-bold text-neutral-200 light:text-neutral-900">
                  Cor de Identificação da Tela
                </span>
              </div>
              <span className="text-[11px] font-mono text-neutral-400 light:text-neutral-500">
                {currentTheme.label}
              </span>
            </div>

            <p className="text-[11px] text-neutral-400 light:text-neutral-500">
              Esta cor identifica este monitor no mapa 2D, nos cartões de cena e nos menus de automação:
            </p>

            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {DISPLAY_COLOR_PALETTES.map((pal) => {
                const isSelected = selectedColor === pal.id;
                return (
                  <button
                    key={pal.id}
                    type="button"
                    onClick={() => handleColorChange(pal.id)}
                    className={`group relative h-9 rounded-xl flex items-center justify-center transition-all duration-150 ${
                      isSelected
                        ? 'ring-2 ring-white light:ring-neutral-950 scale-105 shadow-md'
                        : 'hover:scale-105 opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: pal.hex }}
                    title={pal.label}
                  >
                    {isSelected && (
                      <Check className="w-4 h-4 text-neutral-950 stroke-[3]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Aviso Explícito de Arquitetura (Transparência de Ambiente) */}
          <div
            className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
              runtimeStatus?.isNative
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300 light:text-emerald-800'
                : 'bg-amber-500/10 border-amber-500/20 text-amber-200 light:text-amber-900'
            }`}
          >
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-400 light:text-amber-600" />
            <div>
              <p className="font-semibold mb-0.5">
                {runtimeStatus?.isNative
                  ? 'Subsistema Nativo do Windows Conectado'
                  : 'Modo de Pré-visualização da Interface'}
              </p>
              <p className="opacity-90 leading-relaxed">
                {runtimeStatus?.isNative
                  ? 'As alterações serão aplicadas em tempo real via ChangeDisplaySettingsExW.'
                  : 'Você está no ambiente web de pré-visualização. As alterações são gravadas na memória do navegador para teste visual e não alteram as resoluções físicas do Windows sem o aplicativo Tauri compilado.'}
              </p>
            </div>
          </div>

          {/* Estado de Ativação e Monitor Principal */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-xl border border-neutral-800 bg-neutral-850/50 light:bg-neutral-50 light:border-neutral-200 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-neutral-200 light:text-neutral-800">
                  Estado do Display
                </p>
                <p className="text-[11px] text-neutral-400 light:text-neutral-500">
                  {display.isEnabled ? 'Ativo no Desktop' : 'Desativado / Repouso'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onToggleEnabled(display.id, !display.isEnabled)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  display.isEnabled ? 'bg-amber-500' : 'bg-neutral-700 light:bg-neutral-300'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                    display.isEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="p-4 rounded-xl border border-neutral-800 bg-neutral-850/50 light:bg-neutral-50 light:border-neutral-200 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-neutral-200 light:text-neutral-800">
                  Monitor Principal
                </p>
                <p className="text-[11px] text-neutral-400 light:text-neutral-500">
                  {display.isPrimary ? 'Barra de tarefas primária' : 'Monitor secundário'}
                </p>
              </div>
              {!display.isPrimary ? (
                <button
                  onClick={() => onSetPrimary(display.id)}
                  className="px-2.5 py-1 text-xs font-medium rounded-lg bg-amber-500 hover:bg-amber-400 text-neutral-950 font-semibold transition-colors"
                >
                  Tornar
                </button>
              ) : (
                <span className="text-xs font-medium text-amber-400 light:text-amber-600 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  Atual
                </span>
              )}
            </div>
          </div>

          {/* Seção 1: Resolução de Tela */}
          <div className="space-y-2.5">
            <label className="text-xs font-semibold text-neutral-200 light:text-neutral-800 flex items-center justify-between">
              <span>Resolução da Tela</span>
              <span className="text-neutral-400 light:text-neutral-500 font-mono text-[11px]">
                Proporção: {display.aspectRatio}
              </span>
            </label>
            <div className="grid grid-cols-1 gap-2">
              {commonResolutions.map((res) => {
                const isCurrent = selectedWidth === res.width && selectedHeight === res.height;
                return (
                  <button
                    key={`${res.width}x${res.height}`}
                    onClick={() => {
                      setSelectedWidth(res.width);
                      setSelectedHeight(res.height);
                    }}
                    className={`px-3 py-2 text-xs font-medium rounded-xl border transition-colors flex items-center justify-between text-left ${
                      isCurrent
                        ? 'bg-amber-500/15 border-amber-500 text-amber-300 light:bg-amber-50 light:border-amber-500 light:text-amber-900 font-semibold'
                        : 'bg-neutral-850 border-neutral-800 text-neutral-300 hover:border-neutral-700 light:bg-neutral-50 light:border-neutral-200 light:text-neutral-700'
                    }`}
                  >
                    <span className="font-mono tabular-nums">{res.label}</span>
                    <span className="text-[11px] opacity-75">{res.aspect}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Seção 2: Taxa de Atualização em Hz */}
          <div className="space-y-2.5">
            <label className="text-xs font-semibold text-neutral-200 light:text-neutral-800 flex items-center justify-between">
              <span>Frequência de Atualização</span>
              <span className="text-neutral-400 light:text-neutral-500 font-mono text-[11px] tabular-nums">
                {selectedHz} Hz selecionado
              </span>
            </label>
            <div className="grid grid-cols-4 gap-2">
              {refreshRateOptions.map((hz) => {
                const isSelected = selectedHz === hz;
                return (
                  <button
                    key={hz}
                    onClick={() => setSelectedHz(hz)}
                    className={`py-2 text-xs font-mono tabular-nums rounded-xl border transition-colors ${
                      isSelected
                        ? 'bg-amber-500 text-neutral-950 font-bold border-amber-500 shadow-sm'
                        : 'bg-neutral-850 border-neutral-800 text-neutral-300 hover:border-neutral-700 light:bg-neutral-50 light:border-neutral-200 light:text-neutral-700'
                    }`}
                  >
                    {hz} Hz
                  </button>
                );
              })}
            </div>
          </div>

          {/* Seção 3: Rotação e Orientação */}
          <div className="space-y-2.5">
            <label className="text-xs font-semibold text-neutral-200 light:text-neutral-800 flex items-center justify-between">
              <span>Orientação do Display</span>
              <span className="text-neutral-400 light:text-neutral-500 font-mono text-[11px]">
                {selectedOrientation}°
              </span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {orientationOptions.map((opt) => {
                const isSelected = selectedOrientation === opt.value;
                return (
                  <button
                    key={opt.value}
                    onClick={() => setSelectedOrientation(opt.value)}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      isSelected
                        ? 'bg-amber-500/15 border-amber-500 text-amber-300 light:bg-amber-50 light:border-amber-500 light:text-amber-900'
                        : 'bg-neutral-850 border-neutral-800 text-neutral-300 hover:border-neutral-700 light:bg-neutral-50 light:border-neutral-200 light:text-neutral-700'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <RotateCw
                        className="w-3.5 h-3.5"
                        style={{ transform: `rotate(${opt.value}deg)` }}
                      />
                      <span className="text-xs font-semibold">{opt.label}</span>
                    </div>
                    <p className="text-[11px] opacity-75">{opt.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Seção 4: Escala DPI e HDR */}
          <div className="space-y-2.5">
            <label className="text-xs font-semibold text-neutral-200 light:text-neutral-800">
              Escala de Texto e Layout (DPI)
            </label>
            <div className="grid grid-cols-5 gap-1.5">
              {scaleOptions.map((sc) => {
                const isSelected = selectedScale === sc;
                return (
                  <button
                    key={sc}
                    onClick={() => setSelectedScale(sc)}
                    className={`py-1.5 text-xs font-mono tabular-nums rounded-lg border transition-colors ${
                      isSelected
                        ? 'bg-amber-500 text-neutral-950 font-bold border-amber-500'
                        : 'bg-neutral-850 border-neutral-800 text-neutral-300 hover:border-neutral-700 light:bg-neutral-50 light:border-neutral-200 light:text-neutral-700'
                    }`}
                  >
                    {sc}%
                  </button>
                );
              })}
            </div>
          </div>

          {/* HDR Switch */}
          {display.hdrSupported && (
            <div className="p-4 rounded-xl border border-neutral-800 bg-neutral-850/50 light:bg-neutral-50 light:border-neutral-200 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-neutral-200 light:text-neutral-800 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  High Dynamic Range (HDR)
                </p>
                <p className="text-[11px] text-neutral-400 light:text-neutral-500">
                  Cores profundas de 10 bits e suporte a conteúdo HDR10
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHdrEnabled(!hdrEnabled)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  hdrEnabled ? 'bg-amber-500' : 'bg-neutral-700 light:bg-neutral-300'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                    hdrEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          )}

          {/* Feedback toast message */}
          {feedbackMsg && (
            <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 light:text-emerald-800 text-xs flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{feedbackMsg}</span>
            </div>
          )}
        </div>

        {/* Footer com Botão de Aplicação */}
        <div className="p-6 border-t border-neutral-800 light:border-neutral-200 bg-neutral-900 sticky bottom-0 light:bg-white flex items-center gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 text-xs font-semibold rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border border-neutral-700 light:bg-neutral-100 light:hover:bg-neutral-200 light:text-neutral-700 light:border-neutral-300 transition-colors"
          >
            Fechar
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex-1 px-4 py-2.5 text-xs font-semibold rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 transition-colors shadow-md disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isSaving ? 'Aplicando...' : 'Aplicar Configurações'}
          </button>
        </div>
      </div>
    </div>
  );
};
