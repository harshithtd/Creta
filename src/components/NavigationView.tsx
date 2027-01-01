import React, { useState } from 'react';
import {
  ChevronLeft,
  CornerUpRight,
  ExternalLink,
  Minus,
  Navigation,
  Plus,
} from 'lucide-react';
import { NAV_DESTINATIONS } from '../data/catalog';
import { ColorTheme, NavDestination } from '../types';
import { openGoogleMaps } from '../utils/maps';
import { MiniMap } from './MiniMap';

interface NavigationViewProps {
  destination: NavDestination;
  theme: ColorTheme;
  onSelectDestination: (dest: NavDestination) => void;
  onBack: () => void;
}

export const NavigationView: React.FC<NavigationViewProps> = ({
  destination,
  theme,
  onSelectDestination,
  onBack,
}) => {
  const [zoom, setZoom] = useState(1);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#101318] pb-16 sm:pb-0">
      <MiniMap destination={destination} accent={theme.accent} zoom={zoom} />

      {/* Top Turn-by-Turn Banner */}
      <div className="absolute left-4 right-4 top-4 z-10 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
        <div className="pointer-events-auto flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to dashboard"
            className="flex h-12 w-12 items-center justify-center rounded-full border border-white/[0.14] bg-[#0b0d12]/90 text-white backdrop-blur-md hover:bg-white/15"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>

          <div className="flex items-center gap-3.5 rounded-2xl border border-white/[0.12] bg-[#0b0d12]/92 px-5 py-3 backdrop-blur-md shadow-xl">
            <span
              className="flex h-10 w-10 items-center justify-center rounded-xl"
              style={{ backgroundColor: `rgba(${theme.accentRgb}, 0.2)`, color: theme.accent }}
            >
              <CornerUpRight className="h-6 w-6" />
            </span>
            <div>
              <div className="font-mono-num text-xs font-semibold text-zinc-400">
                In {destination.turnDistance}
              </div>
              <div className="font-display text-base sm:text-lg font-semibold text-white">
                {destination.nextTurn}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openGoogleMaps(`${destination.name} ${destination.subtitle}`, true)}
            className="flex min-h-[48px] items-center gap-2 rounded-full bg-white px-5 text-xs font-semibold tracking-[0.06em] text-[#08090c] shadow-lg transition-transform hover:scale-[1.03] active:scale-[0.97] whitespace-nowrap"
          >
            <ExternalLink className="h-4 w-4" />
            <span>Open in Google Maps</span>
          </button>
        </div>

        {/* Zoom Buttons */}
        <div className="pointer-events-auto flex flex-col gap-2">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.6, z + 0.15))}
            aria-label="Zoom in"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.14] bg-[#0b0d12]/90 text-white backdrop-blur-md hover:bg-white/15"
          >
            <Plus className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.85, z - 0.15))}
            aria-label="Zoom out"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.14] bg-[#0b0d12]/90 text-white backdrop-blur-md hover:bg-white/15"
          >
            <Minus className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Bottom Destination Picker & ETA Strip */}
      <div className="absolute bottom-20 sm:bottom-5 left-4 right-4 z-10 flex flex-col gap-3">
        <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
          {NAV_DESTINATIONS.map((dest) => {
            const active = dest.id === destination.id;
            return (
              <button
                key={dest.id}
                type="button"
                onClick={() => onSelectDestination(dest)}
                className={`flex min-h-[60px] shrink-0 items-center gap-3 rounded-2xl border px-4 py-2.5 backdrop-blur-md transition-all ${
                  active
                    ? 'bg-[#141821]/95 text-white'
                    : 'border-white/[0.1] bg-[#0b0d12]/88 text-zinc-300 hover:bg-[#171b24]'
                }`}
                style={active ? { borderColor: theme.accent } : undefined}
              >
                <Navigation
                  className="h-4.5 w-4.5 shrink-0"
                  style={{ color: active ? theme.accent : '#9ca3af' }}
                />
                <div className="text-left">
                  <div className="text-sm font-semibold whitespace-nowrap">{dest.name}</div>
                  <div className="text-[11px] font-mono-num text-zinc-400">
                    {dest.etaMin} min · {dest.distanceKm} km
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
