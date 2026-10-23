/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Macro History Modal
 * Histórico detalhado de execuções com logs por etapa, tempos e diagnósticos
 */

import React from 'react';
import { X, CheckCircle2, XCircle, Clock, AlertTriangle, ArrowRight } from 'lucide-react';
import { Macro } from '../../types/macro';

interface MacroHistoryModalProps {
  macro: Macro | null;
  isOpen: boolean;
  onClose: () => void;
}

export const MacroHistoryModal: React.FC<MacroHistoryModalProps> = ({
  macro,
  isOpen,
  onClose,
}) => {
  if (!isOpen || !macro) return null;

  const history = macro.executionHistory || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-3xl bg-neutral-900 border border-neutral-800 p-6 shadow-2xl light:bg-white light:border-neutral-200 max-h-[85vh] flex flex-col justify-between">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-neutral-800 light:border-neutral-200">
          <div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-400" />
              <h2 className="text-base font-bold text-neutral-100 light:text-neutral-900">
                Histórico de Execuções
              </h2>
            </div>
            <p className="text-xs text-neutral-400 light:text-neutral-500 mt-0.5">
              Macro: <strong className="text-neutral-200 light:text-neutral-800">{macro.name}</strong>
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 light:hover:bg-neutral-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Lista de Execuções */}
        <div className="py-4 space-y-4 overflow-y-auto flex-1">
          {history.length === 0 ? (
            <div className="text-center py-12 text-neutral-400 light:text-neutral-500">
              <Clock className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p className="text-sm font-medium">Nenhuma execução registrada ainda.</p>
              <p className="text-xs opacity-75 mt-0.5">
                Execute a macro pela tela principal ou clique em "Testar Agora" no editor.
              </p>
            </div>
          ) : (
            history.map((item, idx) => (
              <div
                key={item.id || idx}
                className="p-4 rounded-2xl border border-neutral-800 bg-neutral-950/40 light:bg-neutral-50 light:border-neutral-200 space-y-3"
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    {item.success ? (
                      <span className="flex items-center gap-1 font-semibold text-emerald-400 light:text-emerald-700">
                        <CheckCircle2 className="w-4 h-4" />
                        Concluída com Sucesso
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 font-semibold text-red-400 light:text-red-700">
                        <XCircle className="w-4 h-4" />
                        Falhou
                      </span>
                    )}
                    <span className="text-neutral-500">·</span>
                    <span className="font-mono text-neutral-400">
                      {item.durationMs}ms
                    </span>
                  </div>

                  <span className="font-mono text-neutral-500 text-[11px]">
                    {new Date(item.timestamp).toLocaleString()}
                  </span>
                </div>

                {item.errorMessage && (
                  <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{item.errorMessage}</span>
                  </div>
                )}

                {/* Detalhamento por etapas */}
                <div className="space-y-1.5 pt-1 border-t border-neutral-800/60 light:border-neutral-200">
                  <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider block">
                    Etapas Executadas:
                  </span>
                  {item.stepResults.map((sr, sIdx) => (
                    <div
                      key={sr.stepId || sIdx}
                      className="flex items-start justify-between text-xs py-1 px-2 rounded-lg bg-neutral-900/60 light:bg-white text-neutral-300 light:text-neutral-700"
                    >
                      <div className="flex items-start gap-2">
                        <span className="font-mono text-neutral-500 text-[11px] mt-0.5">
                          #{sIdx + 1}
                        </span>
                        <div>
                          <span className="font-medium text-neutral-200 light:text-neutral-900">
                            {sr.actionType}
                          </span>
                          <p className="text-[11px] text-neutral-400 light:text-neutral-500">
                            {sr.message}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {sr.skipped && (
                          <span className="text-[10px] text-neutral-400 bg-neutral-800 px-1.5 py-0.5 rounded">
                            Pulada
                          </span>
                        )}
                        <span className="font-mono text-[10px] text-neutral-500">
                          {sr.durationMs}ms
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-neutral-800 light:border-neutral-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 light:bg-neutral-100 light:text-neutral-800 transition-colors"
          >
            Fechar Histórico
          </button>
        </div>
      </div>
    </div>
  );
};
