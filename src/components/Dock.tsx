import React from 'react';
import {
  Compass,
  Grid,
  Music,
  Phone,
  Settings,
  Smartphone,
  Sun,
  Wifi,
} from 'lucide-react';
import { ScreenId } from '../types';
import { formatClockTime } from '../utils/storage';

interface DockProps {
  activeScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  onOpenGoogleMaps: () => void;
  onOpenCarPlay: () => void;
  phoneLinkMode?: 'carplay' | 'android-auto';
  daylightBoost: boolean;
  onToggleDaylight: () => void;
  now: Date;
}

const NAV_ITEMS: Array<{
  id: ScreenId;
  label: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
}> = [
  { id: 'navigation', label: 'Navigation', icon: Compass },
  { id: 'music', label: 'Music', icon: Music },
  { id: 'phone', label: 'Phone', icon: Phone },
  { id: 'apps', label: 'Apps', icon: Grid },
];

export const Dock: React.FC<DockProps> = ({
  activeScreen,
  onNavigate,
  onOpenGoogleMaps,
  onOpenCarPlay,
  phoneLinkMode = 'carplay',
  daylightBoost,
  onToggleDaylight,
  now,
}) => {
  const isAndroidAuto = phoneLinkMode === 'android-auto';
  const linkShortLabel = isAndroidAuto ? 'Auto' : 'CarPlay';
  const linkTitle = isAndroidAuto ? 'Open Android Auto' : 'Open CarPlay (DiPlay)';
  const timeStr = formatClockTime(now);

  return (
    <>
      {/* Desktop / Landscape Car Head-Unit Left Dock */}
      <aside className="hidden sm:flex h-full w-[82px] lg:w-[92px] shrink-0 flex-col items-center justify-between cockpit-dock py-4 px-2">
        {/* Top Clock + Signal */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex flex-col items-center gap-1 rounded-2xl px-2 py-2 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white min-h-[48px]"
          title="Home"
        >
          <span className="font-display font-semibold tabular-nums text-[19px] lg:text-[21px] leading-none text-white">
            {timeStr}
          </span>
          <Wifi className="h-3.5 w-3.5 text-zinc-500" />
        </button>

        {/* Primary 4 Nav Destinations */}
        <nav className="flex flex-col items-center gap-3 lg:gap-4" aria-label="Primary car navigation">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive =
              activeScreen === id ||
              (activeScreen === 'home' && id === 'navigation');
            return (
              <button
                key={id}
                type="button"
                onClick={() => (id === 'navigation' ? onOpenGoogleMaps() : onNavigate(id))}
                className="group flex flex-col items-center gap-1.5 rounded-2xl px-2 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white min-w-[60px] min-h-[56px] justify-center"
              >
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-full transition-all duration-150 ${
                    isActive
                      ? 'text-white shadow-[0_0_20px_var(--accent-glow)]'
                      : 'text-zinc-300 bg-transparent group-hover:bg-white/[0.07]'
                  }`}
                  style={
                    isActive
                      ? { backgroundColor: 'var(--accent)', color: '#08090c' }
                      : undefined
                  }
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span
                  className={`text-[11px] font-medium tracking-tight whitespace-nowrap ${
                    isActive ? 'text-white' : 'text-zinc-400 group-hover:text-zinc-200'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={onOpenCarPlay}
            title={linkTitle}
            aria-label={linkTitle}
            className="group flex flex-col items-center gap-1.5 rounded-2xl px-2 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white min-w-[60px] min-h-[56px] justify-center"
          >
            <span
              className={`flex h-11 w-11 items-center justify-center rounded-full border transition-all duration-150 ${
                isAndroidAuto
                  ? 'border-sky-400/25 bg-sky-500/12 text-sky-400 group-hover:bg-sky-500/22 group-hover:shadow-[0_0_18px_rgba(56,189,248,0.35)]'
                  : 'border-emerald-400/25 bg-emerald-500/12 text-emerald-400 group-hover:bg-emerald-500/22 group-hover:shadow-[0_0_18px_rgba(16,185,129,0.35)]'
              }`}
            >
              <Smartphone className="h-5 w-5" />
            </span>
            <span className="text-[11px] font-medium tracking-tight whitespace-nowrap text-zinc-300 group-hover:text-white">
              {linkShortLabel}
            </span>
          </button>
        </nav>

        {/* Bottom Utility Row: Daylight & Settings */}
        <div className="flex items-center justify-center gap-1">
          <button
            type="button"
            onClick={onToggleDaylight}
            title={daylightBoost ? 'Switch to deep night mode' : 'Boost brightness for daylight'}
            aria-label="Toggle screen brightness mode"
            className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-white ${
              daylightBoost
                ? 'bg-white/15 text-amber-300'
                : 'text-zinc-400 hover:bg-white/[0.07] hover:text-white'
            }`}
          >
            <Sun className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            title="Settings"
            aria-label="Open Settings"
            className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-white ${
              activeScreen === 'settings'
                ? 'bg-white/15 text-white'
                : 'text-zinc-400 hover:bg-white/[0.07] hover:text-white'
            }`}
          >
            <Settings className="h-4.5 w-4.5" />
          </button>
        </div>
      </aside>

      {/* Mobile Portrait Bottom Bar */}
      <nav
        className="sm:hidden fixed bottom-0 left-0 right-0 z-40 flex h-16 items-center justify-around border-t border-white/[0.08] bg-[#07090c]/96 px-2 backdrop-blur-md"
        aria-label="Primary car navigation mobile"
      >
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex min-h-[44px] min-w-[56px] flex-col items-center justify-center gap-1 text-[10px] font-medium text-zinc-400"
        >
          <span
            className="font-display text-sm font-semibold tabular-nums"
            style={activeScreen === 'home' ? { color: 'var(--accent)' } : { color: '#fff' }}
          >
            {timeStr}
          </span>
          <span>Home</span>
        </button>
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeScreen === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => (id === 'navigation' ? onOpenGoogleMaps() : onNavigate(id))}
              className="flex min-h-[44px] min-w-[56px] flex-col items-center justify-center gap-1 text-[10px] font-medium"
            >
              <Icon
                className="h-5 w-5"
                style={{ color: isActive ? 'var(--accent)' : '#a1a8b5' }}
              />
              <span className={isActive ? 'text-white' : 'text-zinc-400'}>{label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={onOpenCarPlay}
          aria-label={linkTitle}
          className={`flex min-h-[44px] min-w-[52px] flex-col items-center justify-center gap-1 text-[10px] font-medium ${
            isAndroidAuto ? 'text-sky-400' : 'text-emerald-400'
          }`}
        >
          <Smartphone className="h-5 w-5" />
          <span>{linkShortLabel}</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="flex min-h-[44px] min-w-[52px] flex-col items-center justify-center gap-1 text-[10px] font-medium text-zinc-400"
        >
          <Settings
            className="h-5 w-5"
            style={{ color: activeScreen === 'settings' ? 'var(--accent)' : '#a1a8b5' }}
          />
          <span>Set</span>
        </button>
      </nav>
    </>
  );
};
