/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Scene Editor Modal (Criação e Edição Guiada de Cenas)
 * Fluxo guiado e intuitivo para configurar ambientes de telas e automações associadas
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  Briefcase,
  Tv,
  Gamepad2,
  Film,
  Video,
  Monitor,
  Sliders,
  Sparkles,
  Presentation,
  Coffee,
  Code,
  Check,
  Play,
  RotateCw,
  Star,
  Zap,
  Layers,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { Scene, SceneCategory, SceneDisplayConfig } from '../../types/scene';
import { DisplayDevice, DisplayOrientation } from '../../types/display';
import { macroEngine } from '../../services/macroEngine';
import { getDisplayTheme } from '../../utils/displayColors';

interface SceneEditorModalProps {
  scene: Scene | null;
  isOpen: boolean;
  displays: DisplayDevice[];
  onClose: () => void;
  onSave: (scene: Scene, applyImmediately: boolean) => void;
}

export const SceneEditorModal: React.FC<SceneEditorModalProps> = ({
  scene,
  isOpen,
  displays,
  onClose,
  onSave,
}) => {
  // Hooks no topo
  const [activeStep, setActiveStep] = useState<number>(1);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<SceneCategory>('Produtividade');
  const [iconName, setIconName] = useState<any>('briefcase');
  const [color, setColor] = useState<any>('sky');
  const [isFavorite, setIsFavorite] = useState(false);

  // Telas e configurações
  const [displayConfigs, setDisplayConfigs] = useState<SceneDisplayConfig[]>([]);
  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({});
  const [preMacroId, setPreMacroId] = useState<string>('');
  const [postMacroId, setPostMacroId] = useState<string>('');

  const allMacros = macroEngine.getMacros();

  useEffect(() => {
    if (scene) {
      setName(scene.name);
      setDescription(scene.description || '');
      setCategory(scene.category);
      setIconName(scene.iconName);
      setColor(scene.color);
      setIsFavorite(scene.isFavorite);
      setDisplayConfigs(JSON.parse(JSON.stringify(scene.displays)));
      setPositions(JSON.parse(JSON.stringify(scene.positions || {})));
      setPreMacroId(scene.preMacroId || '');
      setPostMacroId(scene.postMacroId || '');
      setActiveStep(1);
    } else {
      // Nova Cena padrão baseada nas telas atuais conectadas
      setName('');
      setDescription('');
      setCategory('Produtividade');
      setIconName('briefcase');
      setColor('sky');
      setIsFavorite(false);
      const initialConfigs: SceneDisplayConfig[] = displays.map((d) => ({
        id: d.id,
        name: d.name,
        isEnabled: d.isEnabled,
        isPrimary: d.isPrimary,
        resolution: { ...d.resolution },
        refreshRate: d.refreshRate,
        orientation: d.orientation,
        position: { ...d.position },
        hdrEnabled: d.hdrEnabled,
      }));
      setDisplayConfigs(initialConfigs);
      const posMap: Record<string, { x: number; y: number }> = {};
      displays.forEach((d) => {
        posMap[d.id] = { ...d.position };
      });
      setPositions(posMap);
      setPreMacroId('');
      setPostMacroId('');
      setActiveStep(1);
    }
  }, [scene, displays, isOpen]);

  if (!isOpen) return null;

  const categories: SceneCategory[] = [
    'Produtividade',
    'Entretenimento',
    'Jogos',
    'Criação',
    'Apresentação',
    'Geral',
    'Personalizado',
  ];

  const colors: Array<{ id: any; bg: string }> = [
    { id: 'sky', bg: 'bg-sky-500' },
    { id: 'purple', bg: 'bg-purple-500' },
    { id: 'emerald', bg: 'bg-emerald-500' },
    { id: 'amber', bg: 'bg-amber-500' },
    { id: 'rose', bg: 'bg-rose-500' },
    { id: 'indigo', bg: 'bg-indigo-500' },
  ];

  const icons = [
    { id: 'briefcase', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'tv', icon: <Tv className="w-4 h-4" /> },
    { id: 'gamepad', icon: <Gamepad2 className="w-4 h-4" /> },
    { id: 'film', icon: <Film className="w-4 h-4" /> },
    { id: 'video', icon: <Video className="w-4 h-4" /> },
    { id: 'monitor', icon: <Monitor className="w-4 h-4" /> },
    { id: 'presentation', icon: <Presentation className="w-4 h-4" /> },
    { id: 'coffee', icon: <Coffee className="w-4 h-4" /> },
    { id: 'code', icon: <Code className="w-4 h-4" /> },
    { id: 'sparkles', icon: <Sparkles className="w-4 h-4" /> },
  ];

  const handleToggleDisplayEnabled = (displayId: string, enabled: boolean) => {
    setDisplayConfigs((prev) =>
      prev.map((d) => {
        if (d.id === displayId) {
          const nextPrimary = !enabled && d.isPrimary ? false : d.isPrimary;
          return { ...d, isEnabled: enabled, isPrimary: nextPrimary };
        }
        return d;
      })
    );
  };

  const handleSetPrimary = (displayId: string) => {
    setDisplayConfigs((prev) =>
      prev.map((d) => ({
        ...d,
        isPrimary: d.id === displayId,
        isEnabled: d.id === displayId ? true : d.isEnabled, // O monitor principal deve ficar ativo
      }))
    );
  };

  const handleUpdateDisplayParam = (displayId: string, field: string, value: any) => {
    setDisplayConfigs((prev) =>
      prev.map((d) => {
        if (d.id === displayId) {
          if (field === 'width') {
            return { ...d, resolution: { ...d.resolution, width: Number(value) } };
          }
          if (field === 'height') {
            return { ...d, resolution: { ...d.resolution, height: Number(value) } };
          }
          return { ...d, [field]: value };
        }
        return d;
      })
    );
  };

  const handleCaptureCurrentPositions = () => {
    const currentPos: Record<string, { x: number; y: number }> = {};
    displays.forEach((d) => {
      currentPos[d.id] = { ...d.position };
    });
    setPositions(currentPos);
  };

  const handleAlignRow = () => {
    const nextPos: Record<string, { x: number; y: number }> = {};
    let runX = 0;
    displayConfigs.forEach((d) => {
      const match = displays.find((cd) => cd.id === d.id);
      const isRotated = d.orientation === 90 || d.orientation === 270;
      const w = isRotated ? d.resolution.height : d.resolution.width;
      nextPos[d.id] = { x: runX, y: 0 };
      if (d.isEnabled) runX += w;
    });
    setPositions(nextPos);
  };

  const handleSave = (applyImmediately: boolean) => {
    if (!name.trim()) return;

    const savedScene: Scene = {
      id: scene?.id || `scene_${Date.now()}`,
      name: name.trim(),
      description: description.trim() || undefined,
      category,
      iconName,
      color,
      isFavorite,
      displays: displayConfigs,
      positions,
      preMacroId: preMacroId || undefined,
      postMacroId: postMacroId || undefined,
      lastAppliedTimestamp: scene?.lastAppliedTimestamp,
      createdAt: scene?.createdAt || Date.now(),
      updatedAt: Date.now(),
    };

    onSave(savedScene, applyImmediately);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-3xl my-6 rounded-3xl bg-neutral-900 border border-neutral-800 p-6 shadow-2xl light:bg-white light:border-neutral-200 max-h-[90vh] flex flex-col justify-between">
        {/* Header do Modal */}
        <div className="flex items-start justify-between pb-4 border-b border-neutral-800 light:border-neutral-200">
          <div>
            <h2 className="text-lg font-bold text-neutral-100 light:text-neutral-900">
              {scene ? 'Editar Cena' : 'Criar Nova Cena de Ambiente'}
            </h2>
            <p className="text-xs text-neutral-400 light:text-neutral-500">
              Reúna as configurações de telas, resoluções e automações em um ambiente de 1 clique.
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 light:hover:bg-neutral-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Abas / Etapas do Fluxo Guiado */}
        <div className="flex items-center gap-1.5 py-3 border-b border-neutral-800/80 light:border-neutral-200/80 overflow-x-auto">
          {[
            { step: 1, label: '1. Identidade' },
            { step: 2, label: '2. Telas & Saídas' },
            { step: 3, label: '3. Resoluções & Hz' },
            { step: 4, label: '4. Disposição' },
            { step: 5, label: '5. Automações' },
          ].map((tab) => (
            <button
              key={tab.step}
              type="button"
              onClick={() => setActiveStep(tab.step)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                activeStep === tab.step
                  ? 'bg-amber-500 text-neutral-950 font-bold shadow-sm'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/60 light:text-neutral-600 light:hover:bg-neutral-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Corpo das Etapas */}
        <div className="py-5 overflow-y-auto flex-1 space-y-4 pr-1">
          {/* ETAPA 1: IDENTIDADE */}
          {activeStep === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-neutral-300 light:text-neutral-700 mb-1">
                    Nome da Cena *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Trabalho Diário, Streaming, Filmes na TV"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-neutral-850 border border-neutral-700 text-neutral-100 focus:outline-none focus:border-amber-500 light:bg-neutral-50 light:border-neutral-300 light:text-neutral-900 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-300 light:text-neutral-700 mb-1">
                    Categoria
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as SceneCategory)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-neutral-850 border border-neutral-700 text-neutral-100 light:bg-neutral-50 light:border-neutral-300 light:text-neutral-900"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-300 light:text-neutral-700 mb-1">
                  Descrição (opcional)
                </label>
                <input
                  type="text"
                  placeholder="Ex: Liga a TV em 4K HDR e coloca os monitores de mesa em repouso."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-neutral-850 border border-neutral-700 text-neutral-100 focus:outline-none focus:border-amber-500 light:bg-neutral-50 light:border-neutral-300 light:text-neutral-900"
                />
              </div>

              {/* Ícone, Cor e Favorito */}
              <div className="p-4 rounded-2xl bg-neutral-950/40 border border-neutral-800 light:bg-neutral-50 light:border-neutral-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-neutral-400 mr-1">Ícone:</span>
                    {icons.map((ic) => (
                      <button
                        type="button"
                        key={ic.id}
                        onClick={() => setIconName(ic.id)}
                        className={`p-1.5 rounded-xl border transition-colors ${
                          iconName === ic.id
                            ? 'bg-amber-500 text-neutral-950 font-bold border-amber-500'
                            : 'bg-neutral-800 text-neutral-400 border-neutral-700 light:bg-white light:border-neutral-300'
                        }`}
                      >
                        {ic.icon}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-neutral-400 mr-1">Cor:</span>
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

                <div className="pt-2 border-t border-neutral-850 light:border-neutral-200">
                  <label className="flex items-center gap-2 cursor-pointer text-xs text-neutral-300 light:text-neutral-700">
                    <input
                      type="checkbox"
                      checked={isFavorite}
                      onChange={(e) => setIsFavorite(e.target.checked)}
                      className="rounded border-neutral-700 text-amber-500 focus:ring-amber-500"
                    />
                    <span>Marcar esta cena como Favorita (aparece em destaque no início)</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* ETAPA 2: TELAS & SAÍDAS DE VÍDEO */}
          {activeStep === 2 && (
            <div className="space-y-3">
              <p className="text-xs text-neutral-400 light:text-neutral-500">
                Escolha o papel de cada monitor e TV neste ambiente. Desativar uma tela desliga sua saída de vídeo lógica no Windows.
              </p>

              <div className="space-y-2.5">
                {displayConfigs.map((dConfig, idx) => {
                  const match = displays.find((cd) => cd.id === dConfig.id);
                  const isTV = match?.deviceType === 'tv';
                  const dTheme = getDisplayTheme(match?.color, idx, dConfig.id);

                  return (
                    <div
                      key={dConfig.id}
                      className={`p-4 rounded-2xl border transition-colors flex items-center justify-between ${
                        dConfig.isEnabled
                          ? 'bg-neutral-900/80 border-neutral-800 light:bg-white light:border-neutral-200 shadow-sm'
                          : 'bg-neutral-950/30 border-neutral-850 opacity-60 light:bg-neutral-100 light:border-neutral-200'
                      }`}
                      style={{
                        borderColor: dConfig.isEnabled ? `${dTheme.hex}60` : undefined,
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                            dConfig.isEnabled ? `${dTheme.iconBg} ${dTheme.iconText}` : 'bg-neutral-800 text-neutral-500'
                          }`}
                        >
                          {isTV ? <Tv className="w-5 h-5" /> : <Monitor className="w-5 h-5" />}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs font-bold text-neutral-100 light:text-neutral-900">
                              {dConfig.name || match?.name || `Tela ${idx + 1}`}
                            </h4>
                            <span
                              className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full border ${dTheme.badgeBg} ${dTheme.badgeText} ${dTheme.badgeBorder}`}
                            >
                              <span
                                className="w-1.5 h-1.5 rounded-full"
                                style={{ backgroundColor: dTheme.hex }}
                              />
                              <span>{dTheme.label}</span>
                            </span>
                            {dConfig.isPrimary && dConfig.isEnabled && (
                              <span className="text-[10px] font-bold text-amber-400 light:text-amber-700 bg-amber-400/15 px-2 py-0.5 rounded-md flex items-center gap-1">
                                <Star className="w-2.5 h-2.5 fill-current" />
                                Principal
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-mono text-neutral-400 light:text-neutral-500">
                            {dConfig.id} · {dConfig.resolution.width}×{dConfig.resolution.height}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        {/* Botão Tornar Principal */}
                        {dConfig.isEnabled && !dConfig.isPrimary && (
                          <button
                            type="button"
                            onClick={() => handleSetPrimary(dConfig.id)}
                            className="px-2.5 py-1 text-[11px] font-medium rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 light:bg-neutral-100 light:text-neutral-700"
                          >
                            Tornar Principal
                          </button>
                        )}

                        {/* Switch Ativo / Desativado */}
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-neutral-400">
                            {dConfig.isEnabled ? 'Ativa' : 'Desativada'}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleToggleDisplayEnabled(dConfig.id, !dConfig.isEnabled)}
                            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                              dConfig.isEnabled ? 'bg-amber-500' : 'bg-neutral-700 light:bg-neutral-300'
                            }`}
                          >
                            <span
                              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                                dConfig.isEnabled ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ETAPA 3: RESOLUÇÕES & HZ */}
          {activeStep === 3 && (
            <div className="space-y-4">
              <p className="text-xs text-neutral-400 light:text-neutral-500">
                Ajuste as resoluções e frequências desejadas para as telas ativas desta cena.
              </p>

              <div className="space-y-3">
                {displayConfigs
                  .filter((d) => d.isEnabled)
                  .map((dConfig) => (
                    <div
                      key={dConfig.id}
                      className="p-4 rounded-2xl bg-neutral-950/40 border border-neutral-800 light:bg-neutral-50 light:border-neutral-200 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-neutral-200 light:text-neutral-800">
                          {dConfig.name || dConfig.id}
                        </span>
                        <span className="text-[11px] font-mono text-neutral-400">
                          {dConfig.resolution.width} × {dConfig.resolution.height} @ {dConfig.refreshRate}Hz
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-medium text-neutral-400 mb-1">
                            Resolução Rápida
                          </label>
                          <select
                            value={`${dConfig.resolution.width}x${dConfig.resolution.height}`}
                            onChange={(e) => {
                              const [w, h] = e.target.value.split('x').map(Number);
                              handleUpdateDisplayParam(dConfig.id, 'width', w);
                              handleUpdateDisplayParam(dConfig.id, 'height', h);
                            }}
                            className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-neutral-850 border border-neutral-700 text-neutral-100 light:bg-white light:border-neutral-300 light:text-neutral-900"
                          >
                            <option value="3840x2160">3840 × 2160 (4K UHD)</option>
                            <option value="3440x1440">3440 × 1440 (Ultrawide 21:9)</option>
                            <option value="2560x1440">2560 × 1440 (QHD 2K)</option>
                            <option value="1920x1080">1920 × 1080 (Full HD)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-medium text-neutral-400 mb-1">
                            Frequência (Hz)
                          </label>
                          <select
                            value={dConfig.refreshRate}
                            onChange={(e) =>
                              handleUpdateDisplayParam(dConfig.id, 'refreshRate', Number(e.target.value))
                            }
                            className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-neutral-850 border border-neutral-700 text-neutral-100 light:bg-white light:border-neutral-300 light:text-neutral-900"
                          >
                            {[60, 75, 100, 120, 144, 165, 240].map((rr) => (
                              <option key={rr} value={rr}>{rr} Hz</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-medium text-neutral-400 mb-1">
                            Orientação
                          </label>
                          <select
                            value={dConfig.orientation}
                            onChange={(e) =>
                              handleUpdateDisplayParam(dConfig.id, 'orientation', Number(e.target.value))
                            }
                            className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-neutral-850 border border-neutral-700 text-neutral-100 light:bg-white light:border-neutral-300 light:text-neutral-900"
                          >
                            <option value={0}>0° Paisagem</option>
                            <option value={90}>90° Retrato</option>
                            <option value={180}>180° Invertido</option>
                            <option value={270}>270° Retrato Inv.</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* ETAPA 4: DISPOSIÇÃO ESPACIAL */}
          {activeStep === 4 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-neutral-200 light:text-neutral-800">
                    Posições Relativas dos Monitores
                  </h4>
                  <p className="text-[11px] text-neutral-400 light:text-neutral-500">
                    Define as coordenadas onde cada tela ficará posicionada no desktop do Windows.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCaptureCurrentPositions}
                    className="px-2.5 py-1 text-xs font-medium rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 light:bg-neutral-100 light:text-neutral-800"
                  >
                    Usar Disposição Atual
                  </button>
                  <button
                    type="button"
                    onClick={handleAlignRow}
                    className="px-2.5 py-1 text-xs font-medium rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 light:bg-neutral-100 light:text-neutral-800"
                  >
                    Alinhar em Linha
                  </button>
                </div>
              </div>

              {/* Grid das posições */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {displayConfigs.map((d) => {
                  const p = positions[d.id] || d.position || { x: 0, y: 0 };
                  return (
                    <div
                      key={d.id}
                      className="p-3.5 rounded-2xl bg-neutral-950/40 border border-neutral-800 text-xs space-y-2"
                    >
                      <span className="font-bold text-neutral-200 truncate block">
                        {d.name || d.id}
                      </span>
                      <div className="flex items-center gap-2">
                        <div>
                          <span className="text-[10px] text-neutral-500 font-mono">X:</span>
                          <input
                            type="number"
                            value={p.x}
                            onChange={(e) =>
                              setPositions({
                                ...positions,
                                [d.id]: { ...p, x: Number(e.target.value) },
                              })
                            }
                            className="w-full px-2 py-1 rounded-lg bg-neutral-850 border border-neutral-700 font-mono text-center text-neutral-100"
                          />
                        </div>
                        <div>
                          <span className="text-[10px] text-neutral-500 font-mono">Y:</span>
                          <input
                            type="number"
                            value={p.y}
                            onChange={(e) =>
                              setPositions({
                                ...positions,
                                [d.id]: { ...p, y: Number(e.target.value) },
                              })
                            }
                            className="w-full px-2 py-1 rounded-lg bg-neutral-850 border border-neutral-700 font-mono text-center text-neutral-100"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ETAPA 5: AUTOMAÇÕES VINCULADAS */}
          {activeStep === 5 && (
            <div className="space-y-4">
              <p className="text-xs text-neutral-400 light:text-neutral-500">
                Opcional: Associe automações para rodar automaticamente antes ou depois da troca de telas (ex: abrir programas, atrasos HDMI, etc.).
              </p>

              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-neutral-950/40 border border-neutral-800 light:bg-neutral-50 light:border-neutral-200">
                  <label className="block text-xs font-semibold text-neutral-200 light:text-neutral-800 mb-1 flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    Macro Prévia (Executada ANTES da troca de telas)
                  </label>
                  <select
                    value={preMacroId}
                    onChange={(e) => setPreMacroId(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-neutral-850 border border-neutral-700 text-neutral-100 light:bg-white light:border-neutral-300 light:text-neutral-900"
                  >
                    <option value="">Nenhuma macro prévia</option>
                    {allMacros.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.steps.length} etapas)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="p-4 rounded-2xl bg-neutral-950/40 border border-neutral-800 light:bg-neutral-50 light:border-neutral-200">
                  <label className="block text-xs font-semibold text-neutral-200 light:text-neutral-800 mb-1 flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-emerald-400" />
                    Macro Posterior (Executada DEPOIS da troca de telas)
                  </label>
                  <select
                    value={postMacroId}
                    onChange={(e) => setPostMacroId(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-neutral-850 border border-neutral-700 text-neutral-100 light:bg-white light:border-neutral-300 light:text-neutral-900"
                  >
                    <option value="">Nenhuma macro posterior</option>
                    {allMacros.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.steps.length} etapas)
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer com Navegação e Botões de Salvar */}
        <div className="pt-4 border-t border-neutral-800 light:border-neutral-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {activeStep > 1 && (
              <button
                type="button"
                onClick={() => setActiveStep(activeStep - 1)}
                className="px-3 py-2 text-xs font-medium rounded-xl text-neutral-400 hover:text-neutral-200 bg-neutral-800/60 transition-colors"
              >
                Voltar
              </button>
            )}
            {activeStep < 5 && (
              <button
                type="button"
                onClick={() => setActiveStep(activeStep + 1)}
                className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 transition-colors"
              >
                Próxima Etapa
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium rounded-xl text-neutral-400 hover:text-neutral-200 transition-colors"
            >
              Cancelar
            </button>

            <button
              type="button"
              onClick={() => handleSave(false)}
              disabled={!name.trim()}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 transition-colors disabled:opacity-50"
            >
              Salvar Cena
            </button>

            <button
              type="button"
              onClick={() => handleSave(true)}
              disabled={!name.trim()}
              className="px-5 py-2 text-xs font-bold rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 transition-colors shadow-sm disabled:opacity-50 flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Salvar e Ativar Agora</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
