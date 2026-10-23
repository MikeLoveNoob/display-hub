/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Main Application
 * Gerenciador de monitores e TVs para Windows 10 e 11
 * Arquitetura Tauri 2 + React + TypeScript + Rust
 * 
 * Experiência centralizada em Cenas, Monitores, Disposição Espacial e Automações
 */

import React, { useState, useEffect } from 'react';
import { TitleBar, ActiveNavTab } from './components/TitleBar';
import { ScenesDashboard } from './components/scenes/ScenesDashboard';
import { SceneEditorModal } from './components/scenes/SceneEditorModal';
import { DisplayCard } from './components/DisplayCard';
import { DisplayVisualMap } from './components/DisplayVisualMap';
import { DisplayConfigDrawer } from './components/DisplayConfigDrawer';
import { TauriGuideModal } from './components/TauriGuideModal';
import { IdentifyOverlay } from './components/IdentifyOverlay';
import { MacroManager } from './components/macros/MacroManager';
import { SafetyReversionModal, PendingVideoChange } from './components/SafetyReversionModal';
import { BackupModal } from './components/BackupModal';
import { BackupService } from './services/backupService';
import { ThemeProvider } from './components/ThemeContext';
import { displayService } from './services/displayService';
import { sceneService } from './services/sceneService';
import { macroEngine } from './services/macroEngine';
import {
  DisplayDevice,
  DisplayProfile,
  DisplayServiceStatus,
  DisplayOrientation,
  DisplayColorId,
} from './types/display';
import { Scene } from './types/scene';
import { RotateCcw, CheckCircle2, Sliders, Move, Plus } from 'lucide-react';

export default function App() {
  // A experiência padrão ao abrir o Display Hub é a tela de CENAS
  const [activeTab, setActiveTab] = useState<ActiveNavTab>('cenas');
  const [displays, setDisplays] = useState<DisplayDevice[]>([]);
  const [runtimeStatus, setRuntimeStatus] = useState<DisplayServiceStatus | null>(null);
  const [selectedDisplayId, setSelectedDisplayId] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isBackupOpen, setIsBackupOpen] = useState(false);
  const [isIdentifying, setIsIdentifying] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isNewSceneModalOpen, setIsNewSceneModalOpen] = useState(false);
  const [pendingVideoChange, setPendingVideoChange] = useState<PendingVideoChange | null>(null);
  const [activeProfileId, setActiveProfileId] = useState<string | null>('profile_work');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Nome da cena ativa
  const [activeSceneName, setActiveSceneName] = useState<string | null>(() => {
    const activeId = sceneService.getActiveSceneId();
    return sceneService.getSceneById(activeId || '')?.name || 'Trabalho & Produtividade';
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  const updateActiveSceneName = () => {
    const activeId = sceneService.getActiveSceneId();
    const scene = sceneService.getSceneById(activeId || '');
    setActiveSceneName(scene?.name || null);
  };

  const loadData = async () => {
    setIsRefreshing(true);
    try {
      const [devices, status] = await Promise.all([
        displayService.getDisplays(),
        displayService.getRuntimeStatus(),
      ]);
      setDisplays(devices);
      setRuntimeStatus(status);
      updateActiveSceneName();
    } catch (e) {
      console.error('Erro ao carregar displays:', e);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    const init = async () => {
      // Tenta recuperar dados persistidos em %APPDATA% no Windows se disponíveis
      await BackupService.syncFromNativeDisk();
      await loadData();
    };
    init();
  }, []);

  // 1. Registro e Escuta de Atalhos Globais Nativo no Windows (Win32 RegisterHotKey via Tauri)
  useEffect(() => {
    if (!runtimeStatus?.isNative) return;

    let unlistenPromise: Promise<() => void> | null = null;

    const setupNativeShortcuts = async () => {
      // Libera registros anteriores para evitar conflitos
      await displayService.unregisterAllShortcuts();

      // Registra os atalhos das macros ativas
      const activeMacros = macroEngine.getMacros().filter((m) => m.isEnabled);
      for (const macro of activeMacros) {
        for (const trigger of macro.triggers) {
          if (trigger.type === 'shortcut' && trigger.config?.shortcutKey) {
            const res = await displayService.registerGlobalShortcut(macro.id, trigger.config.shortcutKey);
            if (!res.success) {
              console.warn(`Aviso de atalho nativo: ${res.message}`);
            }
          }
        }
      }

      // Ouve os eventos disparados pela thread de mensagens Win32
      unlistenPromise = displayService.listenGlobalShortcut((payload) => {
        const macro = macroEngine.getMacroById(payload.id);
        const name = macro?.name || payload.id;
        showToast(`Atalho Global Win32 [${payload.shortcut}]: Executando "${name}"...`);
        macroEngine.executeMacro(payload.id).then((log) => {
          loadData();
          showToast(
            log.success
              ? `Macro "${name}" concluída!`
              : `Falha na macro: ${log.errorMessage}`
          );
        });
      });
    };

    setupNativeShortcuts();

    return () => {
      if (unlistenPromise) {
        unlistenPromise.then((unlisten) => unlisten());
      }
    };
  }, [runtimeStatus?.isNative]);

  // 2. Fallback de teclado para ambiente Web Preview
  // IMPORTANTE: Se estiver em modo nativo, desativa este listener para prevenir execução dupla!
  useEffect(() => {
    if (runtimeStatus?.isNative) {
      // Ignora keydown do React: o subsistema nativo do Windows já intercepta via WM_HOTKEY
      return;
    }

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      const activeMacros = macroEngine.getMacros().filter((m) => m.isEnabled);
      for (const macro of activeMacros) {
        for (const trigger of macro.triggers) {
          if (trigger.type === 'shortcut' && trigger.config?.shortcutKey) {
            const parts = trigger.config.shortcutKey.toLowerCase().split('+').map((p) => p.trim());
            const requiresCtrl = parts.includes('ctrl') || parts.includes('control');
            const requiresAlt = parts.includes('alt');
            const requiresShift = parts.includes('shift');
            const keyPart = parts.find((p) => !['ctrl', 'control', 'alt', 'shift'].includes(p));

            const ctrlMatch = requiresCtrl ? (e.ctrlKey || e.metaKey) : (!e.ctrlKey && !e.metaKey);
            const altMatch = requiresAlt ? e.altKey : !e.altKey;
            const shiftMatch = requiresShift ? e.shiftKey : !e.shiftKey;
            const keyMatch = keyPart ? e.key.toLowerCase() === keyPart.toLowerCase() : false;

            if (ctrlMatch && altMatch && shiftMatch && keyMatch) {
              e.preventDefault();
              showToast(`Atalho [${trigger.config.shortcutKey}]: Executando "${macro.name}"...`);
              macroEngine.executeMacro(macro.id).then((log) => {
                loadData();
                showToast(
                  log.success
                    ? `Macro "${macro.name}" concluída!`
                    : `Falha na macro: ${log.errorMessage}`
                );
              });
              return;
            }
          }
        }
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [displays, runtimeStatus?.isNative]);

  const handleTogglePower = async (id: string, e: React.MouseEvent) => {
    const display = displays.find((d) => d.id === id);
    if (!display) return;
    const newState = !display.isEnabled;

    const res = await displayService.setDisplayEnabled(id, newState);
    if (res.success) {
      setDisplays((prev) =>
        prev.map((d) => (d.id === id ? { ...d, isEnabled: newState } : d))
      );
      showToast(res.message);
    } else {
      showToast(res.message);
    }
  };

  const handleSelectDisplay = (id: string) => {
    setSelectedDisplayId(id);
    setIsDrawerOpen(true);
  };

  const handleApplyConfig = async (
    id: string,
    config: {
      resolution?: { width: number; height: number };
      refreshRate?: number;
      orientation?: DisplayOrientation;
      scalePercent?: number;
      hdrEnabled?: boolean;
    }
  ) => {
    const currentDisplay = displays.find((d) => d.id === id);
    const isModeChanging =
      Boolean(config.resolution && (config.resolution.width !== currentDisplay?.resolution.width || config.resolution.height !== currentDisplay?.resolution.height)) ||
      Boolean(config.refreshRate && config.refreshRate !== currentDisplay?.refreshRate) ||
      Boolean(config.orientation !== undefined && config.orientation !== currentDisplay?.orientation);

    const previousConfig = currentDisplay ? {
      resolution: { ...currentDisplay.resolution },
      refreshRate: currentDisplay.refreshRate,
      orientation: currentDisplay.orientation,
      hdrEnabled: currentDisplay.hdrEnabled,
    } : null;

    const res = await displayService.setDisplayMode(id, config);
    if (res.success) {
      await loadData();
      showToast(res.message);

      // Dispara salvaguarda de reversão automática se for modo de vídeo crítico
      if (isModeChanging && previousConfig && currentDisplay) {
        setPendingVideoChange({
          displayId: id,
          displayName: currentDisplay.name,
          previousConfig,
          newConfig: config,
        });
      }
    } else {
      showToast(res.message);
    }
  };

  const handleConfirmVideoChange = () => {
    setPendingVideoChange(null);
    showToast('Novas configurações de vídeo mantidas com sucesso.');
  };

  const handleRevertVideoChange = async () => {
    if (!pendingVideoChange) return;
    const { displayId, previousConfig, displayName } = pendingVideoChange;
    setPendingVideoChange(null);
    showToast(`Revertendo ${displayName} para a configuração anterior segura...`);
    try {
      const res = await displayService.setDisplayMode(displayId, previousConfig);
      const freshDisplays = await displayService.getDisplays();
      setDisplays(freshDisplays);

      const reverted = freshDisplays.find((d) => d.id === displayId);
      if (
        reverted &&
        reverted.resolution.width === previousConfig.resolution.width &&
        reverted.resolution.height === previousConfig.resolution.height &&
        reverted.refreshRate === previousConfig.refreshRate
      ) {
        showToast(`Configuração anterior de ${displayName} restaurada e confirmada pelo Windows.`);
      } else if (!reverted) {
        showToast(`Atenção: O monitor ${displayName} não foi detectado após a reversão.`);
      } else {
        showToast(`Aviso: O Windows aplicou (${reverted.resolution.width}x${reverted.resolution.height} @ ${reverted.refreshRate}Hz), diferente do esperado.`);
      }
    } catch (e: any) {
      console.error('Falha na reversão de emergência:', e);
      showToast(`Erro crítico ao restaurar: ${e?.message || 'Falha no driver de vídeo'}`);
      await loadData();
    }
  };

  const handleSetPrimary = async (id: string) => {
    const res = await displayService.setPrimaryDisplay(id);
    if (res.success) {
      await loadData();
      showToast(res.message);
    } else {
      showToast(`Falha ao definir monitor principal: ${res.message}`);
      await loadData();
    }
  };

  const handleToggleEnabledFromDrawer = async (id: string, enabled: boolean) => {
    const res = await displayService.setDisplayEnabled(id, enabled);
    if (res.success) {
      await loadData();
      showToast(res.message);
    } else {
      showToast(`Falha ao alterar estado da tela: ${res.message}`);
      await loadData();
    }
  };

  const handleUpdatePositions = async (positions: Record<string, { x: number; y: number }>) => {
    const res = await displayService.setDisplayPositions(positions);
    if (res.success) {
      setDisplays((prev) =>
        prev.map((d) => (positions[d.id] ? { ...d, position: positions[d.id] } : d))
      );
      showToast(res.message);
    } else {
      showToast(`Falha ao aplicar disposição das telas: ${res.message}`);
      await loadData();
    }
  };

  const handleApplyProfile = async (profile: DisplayProfile) => {
    const res = await displayService.applyProfile(profile);
    if (res.success) {
      setActiveProfileId(profile.id);
      await loadData();
      showToast(res.message);
    } else {
      showToast(`Falha ao aplicar perfil: ${res.message}`);
      await loadData();
    }
  };

  const handleSetDisplayColor = async (id: string, color: DisplayColorId) => {
    const res = await displayService.setDisplayColor(id, color);
    if (res.success) {
      await loadData();
      showToast(res.message);
    }
  };

  const handleIdentify = () => {
    setIsIdentifying(true);
    showToast('Identificando telas físicas...');
    setTimeout(() => {
      setIsIdentifying(false);
    }, 3000);
  };

  const handleResetSimulated = () => {
    const reset = displayService.getPreviewAdapter().resetToDefault();
    setDisplays(reset);
    setActiveProfileId('profile_work');
    showToast('Telas redefinidas para o layout padrão.');
  };

  const handleSaveNewScene = (newScene: Scene, applyImmediately: boolean) => {
    sceneService.saveScene(newScene);
    BackupService.syncToNativeDisk().catch(() => {});
    setIsNewSceneModalOpen(false);
    showToast(`Cena "${newScene.name}" criada com sucesso!`);
    if (applyImmediately) {
      sceneService.applyScene(newScene.id, displays).then((res) => {
        showToast(res.message);
        loadData();
      });
    }
  };

  const selectedDisplay = displays.find((d) => d.id === selectedDisplayId) || null;
  const activeCount = displays.filter((d) => d.isEnabled).length;
  const primaryDisplay = displays.find((d) => d.isPrimary);

  return (
    <ThemeProvider>
      <div className="min-h-screen bg-neutral-950 text-neutral-100 light:bg-neutral-50 light:text-neutral-900 transition-colors duration-200">
        {/* Barra de Título com Navegação Centralizada em Cenas */}
        <TitleBar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          runtimeStatus={runtimeStatus}
          activeSceneName={activeSceneName}
          onOpenNewScene={() => setIsNewSceneModalOpen(true)}
          onOpenGuide={() => setIsGuideOpen(true)}
          onOpenBackup={() => setIsBackupOpen(true)}
          onIdentify={handleIdentify}
          onRefresh={loadData}
          isRefreshing={isRefreshing}
        />

        {/* Notificação Toast Flutuante */}
        {toastMessage && (
          <div className="fixed top-16 left-1/2 transform -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-3 duration-200">
            <div className="px-4 py-2 rounded-2xl bg-neutral-900/95 border border-amber-500/30 text-neutral-100 shadow-xl flex items-center gap-2 text-xs light:bg-white light:border-amber-500/40 light:text-neutral-900">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>{toastMessage}</span>
            </div>
          </div>
        )}

        {/* Conteúdo Principal */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-7">
          {/* ABA 1 (PADRÃO): PAINEL VISUAL DE CENAS */}
          {activeTab === 'cenas' && (
            <ScenesDashboard
              displays={displays}
              onDisplaysChanged={loadData}
              onShowToast={showToast}
              onNavigateToTab={(tab) => {
                if (tab === 'monitores') setActiveTab('monitores');
                else if (tab === 'editor') setActiveTab('editor');
                else if (tab === 'macros') setActiveTab('macros');
              }}
            />
          )}

          {/* ABA 2: MONITORES & AJUSTES INDIVIDUAIS */}
          {activeTab === 'monitores' && (
            <div className="space-y-7">
              {/* Header Minimalista */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-neutral-900 light:border-neutral-200/80">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-100 light:text-neutral-900">
                    Monitores & TVs Conectados
                  </h1>
                  <div className="flex items-center gap-2 text-xs text-neutral-400 light:text-neutral-500 mt-1">
                    <span>{displays.length} dispositivos</span>
                    <span>·</span>
                    <span className="text-emerald-400 light:text-emerald-600 font-medium">
                      {activeCount} {activeCount === 1 ? 'ativo' : 'ativos'}
                    </span>
                    {primaryDisplay && (
                      <>
                        <span>·</span>
                        <span>
                          Principal:{' '}
                          <strong className="text-neutral-200 light:text-neutral-800">
                            {primaryDisplay.name}
                          </strong>
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setActiveTab('editor')}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl text-sky-400 bg-sky-500/10 hover:bg-sky-500/20 light:bg-sky-50 light:text-sky-800 transition-colors"
                  >
                    <Move className="w-3.5 h-3.5" />
                    <span>Abrir Disposição 2D</span>
                  </button>

                  <button
                    onClick={handleResetSimulated}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900 light:text-neutral-500 light:hover:text-neutral-800 light:hover:bg-neutral-100 transition-colors"
                    title="Redefinir para o layout padrão"
                  >
                    <RotateCcw className="w-3 h-3 opacity-70" />
                    <span>Resetar Layout</span>
                  </button>
                </div>
              </div>

              {/* Seção de Cartões dos Monitores e TVs (Apple Home Style) */}
              <section className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {displays.map((display, index) => (
                    <DisplayCard
                      key={display.id}
                      display={display}
                      index={index}
                      isSelected={display.id === selectedDisplayId}
                      isIdentifying={isIdentifying}
                      onSelect={() => handleSelectDisplay(display.id)}
                      onTogglePower={(e) => handleTogglePower(display.id, e)}
                      onChangeColor={handleSetDisplayColor}
                    />
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* ABA 3: DISPOSIÇÃO ESPACIAL 2D COM COLISÃO FÍSICA E TAMANHO FIEL */}
          {activeTab === 'editor' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-900 light:border-neutral-200">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-100 light:text-neutral-900">
                    Disposição Espacial dos Displays
                  </h1>
                  <p className="text-xs text-neutral-400 light:text-neutral-500 mt-0.5">
                    Arraste livremente as telas para organizar seu desktop. Tamanhos fiéis baseados na resolução nativa com colisão física nas bordas (sem sobreposição).
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setActiveTab('monitores')}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl text-neutral-300 hover:text-white bg-neutral-900 hover:bg-neutral-800 light:bg-white light:border-neutral-200 light:text-neutral-700 transition-colors"
                  >
                    <Sliders className="w-3.5 h-3.5 text-amber-400" />
                    <span>Ver Detalhes dos Monitores</span>
                  </button>

                  <button
                    onClick={handleResetSimulated}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900 light:text-neutral-500 light:hover:text-neutral-800 light:hover:bg-neutral-100 transition-colors"
                    title="Redefinir posições"
                  >
                    <RotateCcw className="w-3 h-3 opacity-70" />
                    <span>Resetar</span>
                  </button>
                </div>
              </div>

              <DisplayVisualMap
                displays={displays}
                selectedId={selectedDisplayId}
                isIdentifying={isIdentifying}
                onSelectDisplay={(id) => {
                  setSelectedDisplayId(id);
                  setIsDrawerOpen(true);
                }}
                onUpdatePositions={handleUpdatePositions}
                onIdentify={handleIdentify}
                onChangeColor={handleSetDisplayColor}
              />
            </div>
          )}

          {/* ABA 4: MACROS & AUTOMAÇÕES */}
          {activeTab === 'macros' && (
            <MacroManager
              displays={displays}
              onDisplaysChanged={loadData}
              onShowToast={showToast}
            />
          )}
        </main>

        {/* Modal Global para Criar Nova Cena (Acionado de qualquer lugar) */}
        <SceneEditorModal
          scene={null}
          isOpen={isNewSceneModalOpen}
          displays={displays}
          onClose={() => setIsNewSceneModalOpen(false)}
          onSave={handleSaveNewScene}
        />

        {/* Drawer de Configurações Individuais de Tela */}
        <DisplayConfigDrawer
          display={selectedDisplay}
          runtimeStatus={runtimeStatus}
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          onApplyConfig={handleApplyConfig}
          onSetPrimary={handleSetPrimary}
          onToggleEnabled={handleToggleEnabledFromDrawer}
          onSetColor={handleSetDisplayColor}
        />

        {/* Modal Guia de Compilação Windows (Tauri 2 + Rust) */}
        <TauriGuideModal
          isOpen={isGuideOpen}
          onClose={() => setIsGuideOpen(false)}
          runtimeStatus={runtimeStatus}
        />

        {/* Modal de Proteção e Reversão Automática de Vídeo (15s Rollback) */}
        <SafetyReversionModal
          change={pendingVideoChange}
          onConfirm={handleConfirmVideoChange}
          onRevert={handleRevertVideoChange}
        />

        {/* Modal de Backup & Restauração Completa (Exportar/Importar JSON) */}
        <BackupModal
          isOpen={isBackupOpen}
          onClose={() => setIsBackupOpen(false)}
          onDataRestored={loadData}
          onShowToast={showToast}
        />

        {/* Overlay de Identificação das Telas */}
        <IdentifyOverlay isVisible={isIdentifying} displays={displays} />
      </div>
    </ThemeProvider>
  );
}
