/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Backup & Restore Modal
 * Modal para exportar e importar configurações, cenas e automações do Display Hub
 * com validação estrita prévia e diálogo de confirmação antes de sobrescrever dados.
 */

import React, { useRef, useState } from 'react';
import { X, Download, Upload, ShieldCheck, CheckCircle2, AlertTriangle, FileJson, RotateCcw } from 'lucide-react';
import { BackupService, DisplayHubBackupData } from '../services/backupService';

interface BackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDataRestored: () => void;
  onShowToast: (msg: string) => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  isOpen,
  onClose,
  onDataRestored,
  onShowToast,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [pendingBackupContent, setPendingBackupContent] = useState<string | null>(null);
  const [backupSummary, setBackupSummary] = useState<{ scenes: number; macros: number; profiles: number } | null>(null);

  if (!isOpen) return null;

  const handleExport = () => {
    BackupService.downloadBackupFile();
    onShowToast('Backup exportado com sucesso (display-hub-backup.json)!');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    const reader = new FileReader();

    reader.onload = (event) => {
      const content = event.target?.result as string;
      setIsProcessing(false);

      try {
        const parsed = JSON.parse(content);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          onShowToast('Arquivo inválido: Formato JSON incompatível.');
          return;
        }

        const scenesCount = Array.isArray(parsed.scenes) ? parsed.scenes.length : 0;
        const macrosCount = Array.isArray(parsed.macros) ? parsed.macros.length : 0;
        const profilesCount = Array.isArray(parsed.customProfiles) ? parsed.customProfiles.length : 0;

        if (scenesCount === 0 && macrosCount === 0 && profilesCount === 0) {
          onShowToast('O arquivo não contém configurações válidas do Display Hub.');
          return;
        }

        setPendingBackupContent(content);
        setBackupSummary({
          scenes: scenesCount,
          macros: macrosCount,
          profiles: profilesCount,
        });
      } catch (err: any) {
        onShowToast(`Erro de leitura do arquivo: ${err?.message || 'JSON inválido'}`);
      }

      if (fileInputRef.current) fileInputRef.current.value = '';
    };

    reader.onerror = () => {
      setIsProcessing(false);
      onShowToast('Erro ao ler arquivo selecionado.');
    };

    reader.readAsText(file);
  };

  const handleConfirmRestore = () => {
    if (!pendingBackupContent) return;

    const res = BackupService.restoreBackup(pendingBackupContent);
    setPendingBackupContent(null);
    setBackupSummary(null);

    if (res.success) {
      onShowToast(`${res.message} ${res.summary || ''}`);
      onDataRestored();
      onClose();
    } else {
      onShowToast(res.message);
    }
  };

  const handleCancelRestore = () => {
    setPendingBackupContent(null);
    setBackupSummary(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="relative w-full max-w-md rounded-3xl bg-neutral-900 border border-neutral-800 p-6 shadow-2xl light:bg-white light:border-neutral-200 space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between pb-3 border-b border-neutral-800 light:border-neutral-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
              <FileJson className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="text-base font-bold text-neutral-100 light:text-neutral-900">
                Backup & Restauração
              </h2>
              <p className="text-xs text-neutral-400 light:text-neutral-500">
                Preserve suas Cenas, Macros e Layouts
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 light:hover:bg-neutral-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Diálogo de Confirmação Prévia antes de Sobrescrever */}
        {pendingBackupContent && backupSummary ? (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 light:bg-amber-50 light:border-amber-200 space-y-3 animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-2 text-amber-400 light:text-amber-700">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span className="text-xs font-bold">Confirmar Substituição de Configurações?</span>
            </div>
            <p className="text-xs text-neutral-300 light:text-neutral-700 leading-relaxed">
              O arquivo contém <strong className="text-white light:text-neutral-900">{backupSummary.scenes} cenas</strong>,{' '}
              <strong className="text-white light:text-neutral-900">{backupSummary.macros} macros</strong> e{' '}
              <strong className="text-white light:text-neutral-900">{backupSummary.profiles} perfis</strong>.
              A importação substituirá suas configurações atuais em disco.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleCancelRestore}
                className="flex-1 py-2 text-xs font-semibold rounded-xl bg-neutral-800 hover:bg-neutral-750 text-neutral-200 light:bg-neutral-200 light:hover:bg-neutral-300 light:text-neutral-800 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmRestore}
                className="flex-1 py-2 text-xs font-bold rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 shadow-md transition-all active:scale-95"
              >
                Confirmar e Restaurar
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Informações */}
            <p className="text-xs text-neutral-300 light:text-neutral-600 leading-relaxed">
              Exporte um arquivo de segurança contendo todas as suas Cenas personalizadas, Macros configuradas, atalhos e cores de tela para migrar entre máquinas ou restaurar após atualizações do Windows.
            </p>

            {/* Ações */}
            <div className="space-y-3">
              {/* Exportar */}
              <button
                onClick={handleExport}
                className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-neutral-850 hover:bg-neutral-800 border border-neutral-750 light:bg-neutral-50 light:border-neutral-200 light:hover:bg-neutral-100 transition-all text-left group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                    <Download className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-neutral-200 light:text-neutral-900 block">
                      Exportar Backup Completo
                    </span>
                    <span className="text-[11px] text-neutral-400 light:text-neutral-500">
                      Salvar arquivo .json com todas as automações
                    </span>
                  </div>
                </div>
              </button>

              {/* Importar */}
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessing}
                className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-neutral-850 hover:bg-neutral-800 border border-neutral-750 light:bg-neutral-50 light:border-neutral-200 light:hover:bg-neutral-100 transition-all text-left group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center">
                    <Upload className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-neutral-200 light:text-neutral-900 block">
                      Importar & Restaurar Backup
                    </span>
                    <span className="text-[11px] text-neutral-400 light:text-neutral-500">
                      Carregar arquivo display-hub-backup.json
                    </span>
                  </div>
                </div>
              </button>

              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".json,application/json"
                className="hidden"
              />
            </div>

            {/* Rodapé Seguro */}
            <div className="flex items-center gap-2 p-3 rounded-xl bg-neutral-950/60 border border-neutral-800/80 light:bg-neutral-100 text-[11px] text-neutral-400">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Os dados de backup permanecem 100% locais no seu dispositivo.</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
