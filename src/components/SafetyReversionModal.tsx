/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Safety Reversion Modal
 * Diálogo de proteção contra tela preta e modos fora de escala (Out of Range),
 * com contagem regressiva autônoma de 15 segundos baseada em performance.now(),
 * proteção contra disparo duplo e restauração garantida de hardware.
 */

import React, { useState, useEffect, useRef } from 'react';
import { ShieldAlert, RotateCcw, Check, Clock } from 'lucide-react';
import { DisplayOrientation } from '../types/display';

export interface PendingVideoChange {
  displayId: string;
  displayName: string;
  previousConfig: {
    resolution: { width: number; height: number };
    refreshRate: number;
    orientation: DisplayOrientation;
    hdrEnabled?: boolean;
  };
  newConfig: {
    resolution?: { width: number; height: number };
    refreshRate?: number;
    orientation?: DisplayOrientation;
    hdrEnabled?: boolean;
  };
}

interface SafetyReversionModalProps {
  change: PendingVideoChange | null;
  onConfirm: () => void;
  onRevert: () => void;
}

const TOTAL_COUNTDOWN_MS = 15000;

export const SafetyReversionModal: React.FC<SafetyReversionModalProps> = ({
  change,
  onConfirm,
  onRevert,
}) => {
  const [msRemaining, setMsRemaining] = useState(TOTAL_COUNTDOWN_MS);
  const decidedRef = useRef(false);

  useEffect(() => {
    if (!change) {
      setMsRemaining(TOTAL_COUNTDOWN_MS);
      decidedRef.current = false;
      return;
    }

    decidedRef.current = false;
    const startTime = performance.now();

    const safeRevert = () => {
      if (decidedRef.current) return;
      decidedRef.current = true;
      onRevert();
    };

    const safeConfirm = () => {
      if (decidedRef.current) return;
      decidedRef.current = true;
      onConfirm();
    };

    const timer = setInterval(() => {
      const elapsed = performance.now() - startTime;
      const left = Math.max(0, TOTAL_COUNTDOWN_MS - elapsed);
      setMsRemaining(left);

      if (left <= 0) {
        clearInterval(timer);
        safeRevert();
      }
    }, 100);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        clearInterval(timer);
        safeRevert();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        clearInterval(timer);
        safeConfirm();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearInterval(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [change, onConfirm, onRevert]);

  if (!change) return null;

  const secondsRemaining = Math.ceil(msRemaining / 1000);
  const progressPercent = Math.min(100, Math.max(0, (msRemaining / TOTAL_COUNTDOWN_MS) * 100));

  const handleManualRevert = () => {
    if (decidedRef.current) return;
    decidedRef.current = true;
    onRevert();
  };

  const handleManualConfirm = () => {
    if (decidedRef.current) return;
    decidedRef.current = true;
    onConfirm();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in duration-150">
      <div className="relative w-full max-w-md rounded-3xl bg-neutral-900 border border-amber-500/40 p-6 shadow-2xl light:bg-white light:border-amber-500/50 space-y-5">
        {/* Header com Ícone de Salvaguarda */}
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-6 h-6 text-amber-400" />
          </div>
          <div>
            <h3 className="text-base font-bold text-neutral-100 light:text-neutral-900">
              Manter Alterações de Vídeo?
            </h3>
            <p className="text-xs text-neutral-400 light:text-neutral-500">
              {change.displayName}
            </p>
          </div>
        </div>

        {/* Mensagem Explicativa e Timer */}
        <div className="p-4 rounded-2xl bg-neutral-950/50 border border-neutral-800 light:bg-neutral-50 light:border-neutral-200 space-y-2.5">
          <p className="text-xs text-neutral-300 light:text-neutral-700 leading-relaxed">
            Se a imagem estiver cortada, tremendo ou sem sinal (fora de escala), aguarde a contagem ou pressione <strong className="text-white light:text-black font-mono">Esc</strong> para retornar à configuração anterior de forma segura.
          </p>

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs font-medium text-neutral-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              Reversão automática em:
            </span>
            <div className="flex items-center gap-1">
              <span className="text-xl font-extrabold text-amber-400 font-mono">
                {secondsRemaining}
              </span>
              <span className="text-xs text-neutral-400 font-mono">segundos</span>
            </div>
          </div>

          {/* Barra de Progresso do Timer (Baseada em performance.now) */}
          <div className="w-full h-1.5 rounded-full bg-neutral-800 light:bg-neutral-200 overflow-hidden">
            <div
              className="h-full bg-amber-500 transition-all duration-100 ease-linear rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Resumo da Alteração */}
        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="p-2.5 rounded-xl bg-neutral-850/60 border border-neutral-800 light:bg-neutral-100 light:border-neutral-200">
            <span className="text-neutral-500 block text-[10px] uppercase font-bold tracking-wider">
              Anterior
            </span>
            <span className="font-semibold text-neutral-300 light:text-neutral-700 block mt-0.5">
              {change.previousConfig.resolution.width}×{change.previousConfig.resolution.height} @ {change.previousConfig.refreshRate}Hz
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 light:bg-amber-50 light:border-amber-200">
            <span className="text-amber-400 light:text-amber-700 block text-[10px] uppercase font-bold tracking-wider">
              Novo Modo
            </span>
            <span className="font-semibold text-neutral-100 light:text-neutral-900 block mt-0.5">
              {change.newConfig.resolution?.width || change.previousConfig.resolution.width}×
              {change.newConfig.resolution?.height || change.previousConfig.resolution.height} @{' '}
              {change.newConfig.refreshRate || change.previousConfig.refreshRate}Hz
            </span>
          </div>
        </div>

        {/* Ações de Confirmação */}
        <div className="flex items-center gap-3 pt-2">
          <button
            onClick={handleManualRevert}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl bg-neutral-800 hover:bg-neutral-750 text-neutral-200 border border-neutral-700 light:bg-neutral-200 light:hover:bg-neutral-300 light:text-neutral-800 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reverter (Esc)</span>
          </button>

          <button
            onClick={handleManualConfirm}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 shadow-md transition-all active:scale-95"
          >
            <Check className="w-3.5 h-3.5 stroke-[3]" />
            <span>Manter (Enter)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
