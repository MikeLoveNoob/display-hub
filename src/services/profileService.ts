/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Profile Management Service
 * Perfis de configuração rápida: Trabalho, Jogos, Entretenimento e Personalizado
 */

import { DisplayProfile, DisplayDevice } from '../types/display';

const PROFILES_STORAGE_KEY = 'display_hub_saved_profiles_v1';

export const BUILT_IN_PROFILES: DisplayProfile[] = [
  {
    id: 'profile_work',
    name: 'Trabalho & Produtividade',
    description: 'Monitores duplos ativos com calibração balanceada e escala de leitura confortável.',
    iconName: 'briefcase',
    isBuiltIn: true,
    displays: [
      {
        id: '\\\\.\\DISPLAY1',
        isEnabled: true,
        isPrimary: true,
        resolution: { width: 2560, height: 1440 },
        refreshRate: 120,
        orientation: 0,
        position: { x: 0, y: 0 },
        hdrEnabled: false,
      },
      {
        id: '\\\\.\\DISPLAY2',
        isEnabled: true,
        isPrimary: false,
        resolution: { width: 3840, height: 2160 },
        refreshRate: 60,
        orientation: 0,
        position: { x: 2560, y: 0 },
        hdrEnabled: false,
      },
      {
        id: '\\\\.\\DISPLAY3',
        isEnabled: false,
        isPrimary: false,
        resolution: { width: 3840, height: 2160 },
        refreshRate: 60,
        orientation: 0,
        position: { x: 0, y: -2160 },
        hdrEnabled: false,
      },
    ],
  },
  {
    id: 'profile_gaming',
    name: 'Jogos Competitivos',
    description: 'Monitor primário na taxa máxima de 165Hz com HDR. Telas secundárias em repouso para menor latência.',
    iconName: 'gamepad',
    isBuiltIn: true,
    displays: [
      {
        id: '\\\\.\\DISPLAY1',
        isEnabled: true,
        isPrimary: true,
        resolution: { width: 2560, height: 1440 },
        refreshRate: 165,
        orientation: 0,
        position: { x: 0, y: 0 },
        hdrEnabled: true,
      },
      {
        id: '\\\\.\\DISPLAY2',
        isEnabled: false,
        isPrimary: false,
        resolution: { width: 3840, height: 2160 },
        refreshRate: 60,
        orientation: 0,
        position: { x: 2560, y: 0 },
        hdrEnabled: false,
      },
      {
        id: '\\\\.\\DISPLAY3',
        isEnabled: false,
        isPrimary: false,
        resolution: { width: 3840, height: 2160 },
        refreshRate: 120,
        orientation: 0,
        position: { x: 0, y: -2160 },
        hdrEnabled: false,
      },
    ],
  },
  {
    id: 'profile_entertainment',
    name: 'Entretenimento & TV',
    description: 'TV 4K ativada em 120Hz com HDR para filmes e streaming. Monitores de mesa desligados.',
    iconName: 'tv',
    isBuiltIn: true,
    displays: [
      {
        id: '\\\\.\\DISPLAY1',
        isEnabled: false,
        isPrimary: false,
        resolution: { width: 2560, height: 1440 },
        refreshRate: 60,
        orientation: 0,
        position: { x: 0, y: 0 },
        hdrEnabled: false,
      },
      {
        id: '\\\\.\\DISPLAY2',
        isEnabled: false,
        isPrimary: false,
        resolution: { width: 3840, height: 2160 },
        refreshRate: 60,
        orientation: 0,
        position: { x: 2560, y: 0 },
        hdrEnabled: false,
      },
      {
        id: '\\\\.\\DISPLAY3',
        isEnabled: true,
        isPrimary: true,
        resolution: { width: 3840, height: 2160 },
        refreshRate: 120,
        orientation: 0,
        position: { x: 0, y: 0 },
        hdrEnabled: true,
      },
    ],
  },
];

export class ProfileService {
  static getProfiles(): DisplayProfile[] {
    const custom = this.getCustomProfiles();
    return [...BUILT_IN_PROFILES, ...custom];
  }

  static getCustomProfiles(): DisplayProfile[] {
    try {
      const stored = localStorage.getItem(PROFILES_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.warn('Erro ao carregar perfis customizados:', e);
    }
    return [];
  }

  static saveCurrentAsProfile(name: string, description: string, currentDisplays: DisplayDevice[]): DisplayProfile {
    const newProfile: DisplayProfile = {
      id: `custom_${Date.now()}`,
      name,
      description: description || 'Perfil personalizado salvo pelo usuário.',
      iconName: 'sliders',
      isBuiltIn: false,
      displays: currentDisplays.map((d) => ({
        id: d.id,
        isEnabled: d.isEnabled,
        isPrimary: d.isPrimary,
        resolution: { ...d.resolution },
        refreshRate: d.refreshRate,
        orientation: d.orientation,
        position: { ...d.position },
        hdrEnabled: d.hdrEnabled,
      })),
    };

    const customs = this.getCustomProfiles();
    customs.push(newProfile);
    try {
      localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(customs));
    } catch (e) {
      console.warn('Erro ao salvar novo perfil:', e);
    }

    return newProfile;
  }

  static deleteCustomProfile(id: string): void {
    const customs = this.getCustomProfiles().filter((p) => p.id !== id);
    try {
      localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(customs));
    } catch (e) {
      console.warn('Erro ao excluir perfil:', e);
    }
  }
}
