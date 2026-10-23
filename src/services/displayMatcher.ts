/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Display Matching & Ambiguity Resolution Strategy
 * 
 * Estratégia de correspondência persistente de monitores e TVs:
 * O Windows pode reenumerar saídas de vídeo (ex: \\.\DISPLAY1 torna-se \\.\DISPLAY2)
 * após atualizações de driver, reinicializações ou troca de portas na GPU.
 * 
 * Este módulo resolve a correspondência através de:
 * 1. Identificador PnP de Hardware único (DeviceID extraído via EnumDisplayDevicesW aninhado)
 * 2. Combinação de Adaptador + Nome de Fábrica do Monitor
 * 3. Nome de Fábrica exclusivo (caso a porta tenha mudado)
 * 4. Detecção de ambiguidades (ex: dois monitores idênticos conectados)
 */

import { DisplayDevice } from '../types/display';

export type MatchConfidence =
  | 'exact_pnp'
  | 'adapter_and_name'
  | 'unique_name'
  | 'adapter_only'
  | 'ambiguous'
  | 'not_found';

export interface DisplayMatchResult {
  matchedDisplay?: DisplayDevice;
  confidence: MatchConfidence;
  warning?: string;
  suggestsConfirmation?: boolean;
}

export interface TargetDisplayIdentifier {
  id: string;
  name?: string;
  hardwareId?: string;
}

/**
 * Encontra a tela física correspondente com nível de confiança e detecção de ambiguidade
 */
export function matchDisplay(
  target: TargetDisplayIdentifier,
  currentDisplays: DisplayDevice[]
): DisplayMatchResult {
  // 1. Prioridade Máxima: Identificador PnP de Hardware exclusivo
  if (target.hardwareId) {
    const pnpMatches = currentDisplays.filter(
      (d) => d.hardwareId && d.hardwareId.trim().toLowerCase() === target.hardwareId!.trim().toLowerCase()
    );
    if (pnpMatches.length === 1) {
      return {
        matchedDisplay: pnpMatches[0],
        confidence: 'exact_pnp',
      };
    }
  }

  // 2. Segunda Prioridade: Correspondência por Adaptador E Nome de Fábrica
  if (target.id && target.name) {
    const exactMatches = currentDisplays.filter(
      (d) => d.id === target.id && d.name.trim().toLowerCase() === target.name!.trim().toLowerCase()
    );
    if (exactMatches.length === 1) {
      return {
        matchedDisplay: exactMatches[0],
        confidence: 'adapter_and_name',
      };
    }
  }

  // 3. Terceira Prioridade: Nome de Fábrica exclusivo (quando o Windows trocou de canal \\.\DISPLAY)
  if (target.name) {
    const nameMatches = currentDisplays.filter(
      (d) => d.name.trim().toLowerCase() === target.name!.trim().toLowerCase()
    );

    if (nameMatches.length === 1) {
      const match = nameMatches[0];
      const warning = match.id !== target.id
        ? `A tela "${target.name}" foi remapeada pelo Windows da porta ${target.id} para ${match.id}.`
        : undefined;

      return {
        matchedDisplay: match,
        confidence: 'unique_name',
        warning,
      };
    } else if (nameMatches.length > 1) {
      // Ambiguidade detectada: existem 2 ou mais telas com o mesmo modelo
      // Tenta usar o canal como desempate
      const channelMatch = nameMatches.find((d) => d.id === target.id);
      if (channelMatch) {
        return {
          matchedDisplay: channelMatch,
          confidence: 'ambiguous',
          warning: `Existem múltiplos monitores idênticos com o nome "${target.name}". A correspondência utilizou o canal ${target.id}. Confirme se as configurações foram aplicadas à tela correta.`,
          suggestsConfirmation: true,
        };
      }

      return {
        confidence: 'ambiguous',
        warning: `Múltiplos monitores idênticos com o nome "${target.name}" foram detectados. Não foi possível identificar com segurança qual porta física deve ser alterada.`,
        suggestsConfirmation: true,
      };
    }
  }

  // 4. Quarta Prioridade: Correspondência apenas pelo Adaptador (fallback)
  const adapterMatch = currentDisplays.find((d) => d.id === target.id);
  if (adapterMatch) {
    return {
      matchedDisplay: adapterMatch,
      confidence: 'adapter_only',
      warning: `Correspondência realizada apenas pelo canal de saída ${target.id} (o nome esperado era "${target.name || 'desconhecido'}").`,
      suggestsConfirmation: true,
    };
  }

  // 5. Nenhuma correspondência encontrada
  return {
    confidence: 'not_found',
    warning: `O monitor "${target.name || target.id}" não está conectado ou disponível no sistema.`,
    suggestsConfirmation: true,
  };
}
