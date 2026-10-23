/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Profiles Section
 * Perfis rápidos no estilo minimalista das Cenas do Apple Home
 */

import React, { useState } from 'react';
import { Briefcase, Gamepad2, Tv, Sliders, Plus, Check, Trash2 } from 'lucide-react';
import { DisplayProfile, DisplayDevice } from '../types/display';
import { ProfileService } from '../services/profileService';

interface ProfilesSectionProps {
  currentDisplays: DisplayDevice[];
  onApplyProfile: (profile: DisplayProfile) => Promise<void>;
  activeProfileId: string | null;
}

export const ProfilesSection: React.FC<ProfilesSectionProps> = ({
  currentDisplays,
  onApplyProfile,
  activeProfileId,
}) => {
  const [profiles, setProfiles] = useState<DisplayProfile[]>(() => ProfileService.getProfiles());
  const [isCreatingModal, setIsCreatingModal] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  const [newProfileDesc, setNewProfileDesc] = useState('');
  const [applyingId, setApplyingId] = useState<string | null>(null);

  const handleApply = async (profile: DisplayProfile) => {
    setApplyingId(profile.id);
    try {
      await onApplyProfile(profile);
    } finally {
      setApplyingId(null);
    }
  };

  const handleCreateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProfileName.trim()) return;

    ProfileService.saveCurrentAsProfile(
      newProfileName.trim(),
      newProfileDesc.trim(),
      currentDisplays
    );

    setProfiles(ProfileService.getProfiles());
    setNewProfileName('');
    setNewProfileDesc('');
    setIsCreatingModal(false);
  };

  const handleDeleteProfile = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    ProfileService.deleteCustomProfile(id);
    setProfiles(ProfileService.getProfiles());
  };

  const renderIcon = (iconName: string) => {
    switch (iconName) {
      case 'briefcase':
        return <Briefcase className="w-4 h-4" />;
      case 'gamepad':
        return <Gamepad2 className="w-4 h-4" />;
      case 'tv':
        return <Tv className="w-4 h-4" />;
      default:
        return <Sliders className="w-4 h-4" />;
    }
  };

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-neutral-100 light:text-neutral-900">
            Perfis & Cenas de Telas
          </h2>
          <p className="text-xs text-neutral-400 light:text-neutral-500">
            Alterne entre configurações de produtividade, jogos e TV com um toque.
          </p>
        </div>

        <button
          onClick={() => setIsCreatingModal(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl transition-colors bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border border-neutral-800 light:bg-white light:border-neutral-200 light:text-neutral-700 light:hover:bg-neutral-50"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Salvar Layout Atual</span>
        </button>
      </div>

      {/* Grid de Cards de Perfis (Apple Home Scene tiles) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {profiles.map((profile) => {
          const isActive = profile.id === activeProfileId;
          const isApplying = applyingId === profile.id;

          return (
            <div
              key={profile.id}
              onClick={() => handleApply(profile)}
              className={`group relative p-4 rounded-3xl border cursor-pointer transition-all duration-200 flex flex-col justify-between ${
                isActive
                  ? 'bg-amber-500/15 border-amber-500/80 shadow-sm light:bg-amber-50 light:border-amber-500'
                  : 'bg-neutral-900/40 hover:bg-neutral-900/70 border-neutral-850/80 hover:border-neutral-700/80 light:bg-white light:border-neutral-200/90 light:hover:bg-neutral-50'
              }`}
            >
              <div>
                <div className="flex items-start justify-between mb-2.5">
                  <div
                    className={`w-9 h-9 rounded-2xl flex items-center justify-center transition-colors ${
                      isActive
                        ? 'bg-amber-500 text-neutral-950 shadow-sm'
                        : 'bg-neutral-800/70 text-neutral-400 light:bg-neutral-100 light:text-neutral-600 group-hover:text-amber-400 light:group-hover:text-amber-600'
                    }`}
                  >
                    {renderIcon(profile.iconName)}
                  </div>

                  {isActive ? (
                    <span className="text-[11px] font-semibold text-amber-400 light:text-amber-700 flex items-center gap-1">
                      <Check className="w-3 h-3" />
                      Ativo
                    </span>
                  ) : !profile.isBuiltIn ? (
                    <button
                      onClick={(e) => handleDeleteProfile(profile.id, e)}
                      className="p-1 rounded text-neutral-500 hover:text-red-400 transition-colors"
                      title="Excluir perfil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  ) : null}
                </div>

                <h3 className="text-xs font-semibold text-neutral-100 light:text-neutral-900">
                  {profile.name}
                </h3>
                <p className="text-[11px] text-neutral-400 light:text-neutral-500 mt-0.5 line-clamp-2 leading-relaxed">
                  {profile.description}
                </p>
              </div>

              <div className="mt-3 pt-2 border-t border-neutral-800/40 light:border-neutral-200/60 flex items-center justify-between text-[10px] text-neutral-400 light:text-neutral-500 font-mono">
                <span>
                  {profile.displays.filter((d) => d.isEnabled).length} {profile.displays.filter((d) => d.isEnabled).length === 1 ? 'tela ativa' : 'telas ativas'}
                </span>
                <span className="font-sans font-medium text-amber-400 light:text-amber-600 group-hover:underline">
                  {isApplying ? 'Aplicando...' : 'Ativar'}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Salvar Perfil */}
      {isCreatingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-neutral-900 border border-neutral-800 p-6 shadow-2xl light:bg-white light:border-neutral-200">
            <h3 className="text-sm font-bold text-neutral-100 light:text-neutral-900 mb-1">
              Salvar Perfil Personalizado
            </h3>
            <p className="text-xs text-neutral-400 light:text-neutral-500 mb-4">
              Captura a posição, resolução e ativação de todas as telas atuais.
            </p>

            <form onSubmit={handleCreateProfile} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-neutral-300 light:text-neutral-700 mb-1">
                  Nome do Perfil
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Edição de Vídeo / Streaming"
                  value={newProfileName}
                  onChange={(e) => setNewProfileName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-neutral-800 border border-neutral-700 text-neutral-100 focus:outline-none focus:border-amber-500 light:bg-neutral-50 light:border-neutral-300 light:text-neutral-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-300 light:text-neutral-700 mb-1">
                  Descrição (opcional)
                </label>
                <input
                  type="text"
                  placeholder="Ex: Monitor vertical para chat e TV como secundária"
                  value={newProfileDesc}
                  onChange={(e) => setNewProfileDesc(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-neutral-800 border border-neutral-700 text-neutral-100 focus:outline-none focus:border-amber-500 light:bg-neutral-50 light:border-neutral-300 light:text-neutral-900"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingModal(false)}
                  className="px-3 py-1.5 text-xs font-medium rounded-xl text-neutral-400 hover:text-neutral-200 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 transition-colors shadow-sm"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
