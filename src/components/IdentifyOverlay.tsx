/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Display Hub — Identify Displays Overlay
 * Overlay temporário que replica a funcionalidade nativa do Windows 10/11
 * ao identificar visualmente cada monitor pelo seu número e cor personalizada.
 */

import React from 'react';
import { DisplayDevice } from '../types/display';
import { getDisplayTheme } from '../utils/displayColors';

interface IdentifyOverlayProps {
  isVisible: boolean;
  displays: DisplayDevice[];
}

export const IdentifyOverlay: React.FC<IdentifyOverlayProps> = ({ isVisible, displays }) => {
  if (!isVisible) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 animate-in fade-in duration-200">
      <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-neutral-900/95 border border-neutral-700/80 backdrop-blur-xl shadow-2xl light:bg-white/95 light:border-neutral-200">
        <span className="text-xs font-semibold text-neutral-300 light:text-neutral-700 px-1">
          Identificando Telas:
        </span>
        <div className="flex items-center gap-2">
          {displays.map((display, index) => {
            const theme = getDisplayTheme(display.color, index, display.id);
            return (
              <div
                key={display.id}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border font-bold text-xs shadow-md transition-all ${
                  display.isEnabled
                    ? 'text-neutral-950 border-white/60'
                    : 'bg-neutral-800 text-neutral-500 border-neutral-700 opacity-60'
                }`}
                style={{
                  backgroundColor: display.isEnabled ? theme.hex : undefined,
                  boxShadow: display.isEnabled ? `0 0 14px ${theme.glow}` : undefined,
                }}
              >
                <span className="text-sm font-extrabold w-5 h-5 rounded-md bg-neutral-950/20 flex items-center justify-center">
                  {index + 1}
                </span>
                <div className="text-left leading-none">
                  <span className="text-xs block font-bold truncate max-w-[110px]">
                    {display.name.split(' ')[0]}
                  </span>
                  <span className="text-[10px] font-normal opacity-85 block mt-0.5">
                    {theme.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
