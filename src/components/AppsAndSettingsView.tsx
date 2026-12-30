import React, { useRef } from 'react';
import {
  Activity,
  CarFront,
  ChevronLeft,
  Compass,
  Gauge,
  LayoutGrid,
  Moon,
  Music,
  Palette,
  Phone,
  Play,
  RotateCcw,
  Settings,
  Sparkles,
  Upload,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { COLOR_THEMES } from '../data/catalog';
import {
  AppSettings,
  BadgeStyleId,
  ColorTheme,
  DriveMode,
  ScreenId,
} from '../types';

interface AppsViewProps {
  theme: ColorTheme;
  onNavigate: (screen: ScreenId) => void;
  onReplayWelcome: () => void;
  onPlayGoodbye: () => void;
  onBack: () => void;
}

export const AppsView: React.FC<AppsViewProps> = ({
  theme,
  onNavigate,
  onReplayWelcome,
  onPlayGoodbye,
  onBack,
}) => {
  const tiles: Array<{
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    action: () => void;
  }> = [
    { title: 'Sport', subtitle: 'Speed & 0-100 timer', icon: Gauge, action: () => onNavigate('sport') },
    { title: 'Engine', subtitle: 'OBD gauges & codes', icon: Activity, action: () => onNavigate('engine') },
    { title: 'Music', subtitle: '3D wave visualizer', icon: Music, action: () => onNavigate('music') },
    { title: 'Car Library', subtitle: 'Models, paint & plate', icon: CarFront, action: () => onNavigate('car-library') },
    { title: 'Home Widgets', subtitle: 'Configure 4 tiles', icon: LayoutGrid, action: () => onNavigate('widgets') },
    { title: 'Navigation', subtitle: 'Full dark map', icon: Compass, action: () => onNavigate('navigation') },
    { title: 'Phone', subtitle: 'Dialer & favorites', icon: Phone, action: () => onNavigate('phone') },
    { title: 'Themes', subtitle: '7 dashboard colours', icon: Palette, action: () => onNavigate('settings') },
    { title: 'Welcome', subtitle: 'Replay startup glow', icon: Sparkles, action: onReplayWelcome },
    { title: 'Goodbye', subtitle: 'Park & blink lights', icon: Moon, action: onPlayGoodbye },
    { title: 'Settings', subtitle: 'Name, audio & units', icon: Settings, action: () => onNavigate('settings') },
  ];

  return (
    <div className="flex h-full w-full flex-col bg-[#08090c] p-4 lg:p-6 pb-20 sm:pb-6 overflow-y-auto">
      <div className="flex items-center gap-3 pb-5 shrink-0">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.12] bg-[#12151b] text-white hover:bg-white/15"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <h1 className="font-display text-lg font-semibold tracking-[0.16em] text-white uppercase">
          APPS
        </h1>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 max-w-5xl w-full mx-auto">
        {tiles.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.title}
              type="button"
              onClick={t.action}
              className="group flex min-h-[116px] flex-col justify-between rounded-3xl border border-white/[0.08] bg-[#11141a] p-5 text-left transition-all hover:border-white/25 hover:bg-[#171b24] active:scale-[0.98]"
            >
              <span
                className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/[0.05] transition-transform group-hover:scale-105"
                style={{ color: theme.accent }}
              >
                <Icon className="h-5.5 w-5.5" />
              </span>
              <div>
                <div className="font-display text-base font-semibold text-white">{t.title}</div>
                <div className="text-xs text-zinc-400">{t.subtitle}</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

interface SettingsViewProps {
  settings: AppSettings;
  theme: ColorTheme;
  driveMode: DriveMode;
  onChangeDriveMode: (mode: DriveMode) => void;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onReplayWelcome: () => void;
  onPlayGoodbye: () => void;
  onResetAll: () => void;
  onBack: () => void;
}

const BADGE_OPTIONS: BadgeStyleId[] = [
  'initial',
  'Honda',
  'Toyota',
  'Suzuki',
  'Hyundai',
  'Kia',
  'BMW',
  'Porsche',
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  theme,
  driveMode,
  onChangeDriveMode,
  onUpdateSettings,
  onReplayWelcome,
  onPlayGoodbye,
  onResetAll,
  onBack,
}) => {
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  const handleAudioUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateSettings({
          customWelcomeAudio: reader.result,
          customWelcomeAudioName: file.name,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex h-full w-full flex-col bg-[#08090c] p-4 lg:p-6 pb-20 sm:pb-6 overflow-y-auto dark-scroll">
      <div className="flex items-center justify-between gap-3 pb-5 shrink-0 max-w-4xl w-full mx-auto">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.12] bg-[#12151b] text-white hover:bg-white/15"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <h1 className="font-display text-lg font-semibold tracking-[0.16em] text-white uppercase">
            SETTINGS
          </h1>
        </div>
        <button
          type="button"
          onClick={onResetAll}
          className="flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/[0.12] px-4 text-xs text-zinc-300 hover:bg-white/10"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset defaults</span>
        </button>
      </div>

      <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 pb-6">
        {/* Android Head Unit Install */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-white/[0.08] bg-[#11141a] p-5">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Install on Android head unit
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Save My Car App to your car screen so it opens full-screen and works offline.
            </p>
          </div>
          <PWAInstallButton compact />
        </section>

        {/* Colour Themes */}
        <section className="rounded-3xl border border-white/[0.08] bg-[#11141a] p-5">
          <h2 className="font-display text-base font-semibold text-white">Colour theme</h2>
          <p className="text-xs text-zinc-400 mt-0.5 mb-4">
            Match your paint or your dashboard lights. Updates icons, sliders, map route, and dials.
          </p>
          <div className="flex flex-wrap gap-2.5">
            {COLOR_THEMES.map((t) => {
              const active = settings.themeId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onUpdateSettings({ themeId: t.id })}
                  className={`flex min-h-[46px] items-center gap-2.5 rounded-full border px-4 text-sm font-medium transition-all ${
                    active
                      ? 'border-white bg-white/12 text-white'
                      : 'border-white/[0.1] bg-[#0b0d12] text-zinc-300 hover:border-white/30'
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full"
                    style={{ backgroundColor: t.accent }}
                  />
                  <span>{t.name}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Driver Profile & Badge */}
        <section className="rounded-3xl border border-white/[0.08] bg-[#11141a] p-5 grid sm:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="driver-name"
              className="block font-display text-base font-semibold text-white mb-1"
            >
              Your name
            </label>
            <p className="text-xs text-zinc-400 mb-3">
              Shown during Welcome and Goodbye animations.
            </p>
            <input
              id="driver-name"
              type="text"
              value={settings.driverName}
              maxLength={24}
              onChange={(e) => onUpdateSettings({ driverName: e.target.value })}
              className="h-12 w-full rounded-2xl border border-white/[0.12] bg-[#0b0d12] px-4 text-sm text-white focus:outline-none focus:border-white/30"
              placeholder="Driver"
            />
          </div>

          <div>
            <h3 className="font-display text-base font-semibold text-white mb-1">
              Startup emblem
            </h3>
            <p className="text-xs text-zinc-400 mb-3">
              Glows in before your car rises out of the dark.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {BADGE_OPTIONS.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => onUpdateSettings({ badgeStyle: b })}
                  className={`min-h-[36px] rounded-full border px-3 text-xs font-medium transition-colors ${
                    settings.badgeStyle === b
                      ? 'border-white bg-white text-[#08090c]'
                      : 'border-white/[0.1] bg-[#0b0d12] text-zinc-300 hover:bg-white/10'
                  }`}
                >
                  {b === 'initial' ? 'Initial' : b}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Welcome & Goodbye Sequences */}
        <section className="rounded-3xl border border-white/[0.08] bg-[#11141a] p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Welcome &amp; goodbye
              </h2>
              <p className="text-xs text-zinc-400">
                Play startup car glow with chime, or park sequence with blinking headlights.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onReplayWelcome}
                className="flex min-h-[42px] items-center gap-1.5 rounded-full bg-white px-4 text-xs font-semibold text-[#08090c] hover:opacity-90"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Preview welcome</span>
              </button>
              <button
                type="button"
                onClick={onPlayGoodbye}
                className="flex min-h-[42px] items-center gap-1.5 rounded-full border border-white/[0.14] px-4 text-xs font-semibold text-white hover:bg-white/10"
              >
                <Moon className="h-3.5 w-3.5" />
                <span>Preview goodbye</span>
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => onUpdateSettings({ welcomeSpeech: !settings.welcomeSpeech })}
              className="flex min-h-[54px] items-center justify-between rounded-2xl border border-white/[0.08] bg-[#0b0d12] px-4 text-xs font-medium text-zinc-200"
            >
              <span>Spoken greeting</span>
              <span style={{ color: settings.welcomeSpeech ? theme.accent : '#6b7280' }}>
                {settings.welcomeSpeech ? 'ON' : 'OFF'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ goodbyeEnabled: !settings.goodbyeEnabled })}
              className="flex min-h-[54px] items-center justify-between rounded-2xl border border-white/[0.08] bg-[#0b0d12] px-4 text-xs font-medium text-zinc-200"
            >
              <span>Goodbye blink</span>
              <span style={{ color: settings.goodbyeEnabled ? theme.accent : '#6b7280' }}>
                {settings.goodbyeEnabled ? 'ON' : 'OFF'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => audioInputRef.current?.click()}
              className="flex min-h-[54px] items-center justify-between gap-2 rounded-2xl border border-white/[0.08] bg-[#0b0d12] px-4 text-xs font-medium text-zinc-200 hover:bg-white/[0.06]"
            >
              <span className="truncate">
                {settings.customWelcomeAudioName ?? 'Upload welcome audio'}
              </span>
              <Upload className="h-4 w-4 shrink-0 text-zinc-400" />
            </button>
            <input
              ref={audioInputRef}
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleAudioUpload(f);
                e.target.value = '';
              }}
            />
          </div>
        </section>

        {/* Units & Test Driving Mode */}
        <section className="rounded-3xl border border-white/[0.08] bg-[#11141a] p-5 grid sm:grid-cols-2 gap-5">
          <div>
            <h2 className="font-display text-base font-semibold text-white mb-1">Units</h2>
            <p className="text-xs text-zinc-400 mb-3">Choose speed and temperature units.</p>
            <div className="flex flex-wrap gap-2">
              <div className="flex rounded-full border border-white/[0.1] bg-[#0b0d12] p-1">
                {(['kmh', 'mph'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => onUpdateSettings({ unitsSpeed: u })}
                    className={`min-h-[36px] rounded-full px-4 text-xs font-semibold uppercase ${
                      settings.unitsSpeed === u ? 'bg-white text-[#08090c]' : 'text-zinc-400'
                    }`}
                  >
                    {u === 'kmh' ? 'km/h' : 'mph'}
                  </button>
                ))}
              </div>
              <div className="flex rounded-full border border-white/[0.1] bg-[#0b0d12] p-1">
                {(['c', 'f'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => onUpdateSettings({ unitsTemp: u })}
                    className={`min-h-[36px] rounded-full px-4 text-xs font-semibold uppercase ${
                      settings.unitsTemp === u ? 'bg-white text-[#08090c]' : 'text-zinc-400'
                    }`}
                  >
                    °{u}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <h2 className="font-display text-base font-semibold text-white mb-1">
              Test engine profile
            </h2>
            <p className="text-xs text-zinc-400 mb-3">
              Changes simulated OBD readings across Home, Sport, and Engine.
            </p>
            <div className="grid grid-cols-4 gap-1 rounded-full border border-white/[0.1] bg-[#0b0d12] p-1">
              {(['idle', 'city', 'highway', 'sport'] as DriveMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onChangeDriveMode(m)}
                  className={`min-h-[36px] rounded-full text-xs font-semibold capitalize ${
                    driveMode === m ? 'bg-white text-[#08090c]' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
