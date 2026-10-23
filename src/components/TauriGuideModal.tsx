/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Tauri 2 + Windows Build & Export Guide Modal
 * Explicação transparente de como compilar e rodar nativamente no Windows 10 e 11
 */

import React, { useState } from 'react';
import { X, Copy, Check, Terminal, ExternalLink, Cpu, ShieldCheck, Box } from 'lucide-react';
import { DisplayServiceStatus } from '../types/display';

interface TauriGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  runtimeStatus: DisplayServiceStatus | null;
}

export const TauriGuideModal: React.FC<TauriGuideModalProps> = ({
  isOpen,
  onClose,
  runtimeStatus,
}) => {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  if (!isOpen) return null;

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2500);
  };

  const steps = [
    {
      title: '1. Instalar Ferramentas no Windows (Pré-requisitos)',
      desc: 'No seu Windows 10 ou 11, certifique-se de ter o compilador Rust e as ferramentas C++ instaladas.',
      command: 'winget install Microsoft.VisualStudio.2022.BuildTools --override "--passive --add Microsoft.VisualStudio.Workload.VCTools"\nwinget install Rustlang.Rustup\nrustup default stable-x86_64-pc-windows-msvc',
    },
    {
      title: '2. Instalar Dependências do Frontend',
      desc: 'Na pasta raiz do Display Hub, instale os pacotes npm.',
      command: 'npm install',
    },
    {
      title: '3. Executar o Aplicativo Desktop Nativo (Modo Dev)',
      desc: 'Abre a janela nativa do Windows 10/11 sem navegador, conectando o Rust diretamente ao subsistema Win32.',
      command: 'npm run tauri dev',
    },
    {
      title: '4. Gerar o Instalador Executável de Produção (.msi / .exe)',
      desc: 'Compila o binário Rust otimizado e gera os instaladores na pasta src-tauri/target/release/bundle.',
      command: 'npm run tauri build',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl my-8 rounded-2xl bg-neutral-900 border border-neutral-800 p-6 sm:p-8 shadow-2xl light:bg-white light:border-neutral-200">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-400 light:bg-sky-500/10 light:text-sky-600 flex items-center justify-center">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-neutral-100 light:text-neutral-900">
                Compilação Desktop para Windows 10 / 11
              </h2>
              <p className="text-xs text-neutral-400 light:text-neutral-500">
                Arquitetura Tauri 2 + Rust + React para software independente de navegador
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 light:hover:bg-neutral-100 light:text-neutral-500 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Diagnóstico de Status Atual */}
        <div className="mb-6 p-4 rounded-xl border border-neutral-800 bg-neutral-850/60 light:bg-neutral-50 light:border-neutral-200">
          <div className="flex items-center gap-2 mb-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                runtimeStatus?.isNative ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            <span className="text-xs font-semibold text-neutral-200 light:text-neutral-800">
              Ambiente Atual: {runtimeStatus?.isNative ? 'Tauri 2 Nativo (Win32)' : 'Simulador Web (AI Studio Preview)'}
            </span>
          </div>
          <p className="text-xs text-neutral-400 light:text-neutral-600 leading-relaxed">
            {runtimeStatus?.isNative
              ? 'O aplicativo está rodando como software desktop nativo no Windows, com controle direto sobre a API Win32 CCD.'
              : 'O ambiente atual é o container web de desenvolvimento da nuvem. O código fonte completo do backend Rust (`src-tauri/src/display_win32.rs`) e as configurações do Tauri 2 já estão criados no projeto e prontos para compilar no Windows.'}
          </p>
        </div>

        {/* Diferenciais da Arquitetura */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
          <div className="p-3 rounded-xl border border-neutral-800 bg-neutral-950/40 light:bg-neutral-50 light:border-neutral-200">
            <div className="flex items-center gap-2 mb-1 text-amber-400 light:text-amber-600">
              <Box className="w-4 h-4" />
              <span className="text-xs font-semibold">Sem Navegador</span>
            </div>
            <p className="text-[11px] text-neutral-400 light:text-neutral-600 leading-normal">
              Utiliza o WebView2 nativo do Windows. Executável leve (~10MB) sem o peso do Chromium.
            </p>
          </div>

          <div className="p-3 rounded-xl border border-neutral-800 bg-neutral-950/40 light:bg-neutral-50 light:border-neutral-200">
            <div className="flex items-center gap-2 mb-1 text-sky-400 light:text-sky-600">
              <Cpu className="w-4 h-4" />
              <span className="text-xs font-semibold">Backend em Rust</span>
            </div>
            <p className="text-[11px] text-neutral-400 light:text-neutral-600 leading-normal">
              Controle de hardware de alta velocidade através da biblioteca oficial `windows-rs`.
            </p>
          </div>

          <div className="p-3 rounded-xl border border-neutral-800 bg-neutral-950/40 light:bg-neutral-50 light:border-neutral-200">
            <div className="flex items-center gap-2 mb-1 text-emerald-400 light:text-emerald-600">
              <ShieldCheck className="w-4 h-4" />
              <span className="text-xs font-semibold">Win32 CCD API</span>
            </div>
            <p className="text-[11px] text-neutral-400 light:text-neutral-600 leading-normal">
              Acesso nativo a `ChangeDisplaySettingsExW`, `EnumDisplayDevicesW` e EDID.
            </p>
          </div>
        </div>

        {/* Passos de Compilação com Botão de Cópia */}
        <div className="space-y-4 mb-6">
          <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 light:text-neutral-500">
            Passo a Passo para Exportar e Compilar
          </h3>

          {steps.map((s, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-xl border border-neutral-800 bg-neutral-950/60 light:bg-neutral-50 light:border-neutral-200"
            >
              <div className="flex items-center justify-between mb-1">
                <h4 className="text-xs font-semibold text-neutral-200 light:text-neutral-800">
                  {s.title}
                </h4>
                <button
                  onClick={() => copyToClipboard(s.command, idx)}
                  className="flex items-center gap-1 text-[11px] font-medium text-neutral-400 hover:text-amber-400 light:hover:text-amber-600 transition-colors"
                  title="Copiar comando"
                >
                  {copiedIndex === idx ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-[11px] text-neutral-400 light:text-neutral-600 mb-2">
                {s.desc}
              </p>
              <pre className="p-2.5 rounded-lg bg-black/60 light:bg-neutral-200/70 text-[11px] font-mono text-amber-300 light:text-neutral-900 overflow-x-auto selection:bg-amber-500/30">
                {s.command}
              </pre>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end pt-3 border-t border-neutral-800 light:border-neutral-200">
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 transition-colors shadow-sm"
          >
            Entendido, Fechar Guia
          </button>
        </div>
      </div>
    </div>
  );
};
