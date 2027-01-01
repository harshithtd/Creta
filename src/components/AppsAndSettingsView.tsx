import React, { useRef } from 'react';
import {
  Activity,
  CarFront,
  ChevronLeft,
  Compass,
  ExternalLink,
  Gauge,
  LayoutGrid,
  Moon,
  Music,
  Palette,
  Phone,
  Play,
  RotateCcw,
  Settings,
  Smartphone,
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
import { DIPLAY_DOWNLOAD_URL, openDiPlay } from '../utils/carplay';
import { openGoogleMaps } from '../utils/maps';

interface AppsViewProps {
  theme: ColorTheme;
  carplayPackage: string;
  onNavigate: (screen: ScreenId) => void;
  onReplayWelcome: () => void;
  onPlayGoodbye: () => void;
  onBack: () => void;
}

export const AppsView: React.FC<AppsViewProps> = ({
  theme,
  carplayPackage,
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
    { title: 'CarPlay (DiPlay)', subtitle: 'Launch DiPlay receiver', icon: Smartphone, action: () => openDiPlay(carplayPackage) },
    { title: 'Sport', subtitle: 'Speed & 0-100 timer', icon: Gauge, action: () => onNavigate('sport') },
    { title: 'Engine', subtitle: 'OBD gauges & codes', icon: Activity, action: () => onNavigate('engine') },
    { title: 'Music', subtitle: '3D wave visualizer', icon: Music, action: () => onNavigate('music') },
    { title: 'Car Library', subtitle: 'Models, paint & plate', icon: CarFront, action: () => onNavigate('car-library') },
    { title: 'Home Widgets', subtitle: 'Configure 4 tiles', icon: LayoutGrid, action: () => onNavigate('widgets') },
    { title: 'Google Maps', subtitle: 'Open Maps app directly', icon: Compass, action: () => openGoogleMaps() },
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
        {/* Android Head Unit Install & Car Launcher Setup */}
        <section className="flex flex-col gap-3 rounded-3xl border border-white/[0.08] bg-[#11141a] p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Android car launcher &amp; install
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                On your Android head unit APK, go to <strong>Settings → Apps → Default apps → Home app → My Car App</strong> to launch automatically when the car starts.
              </p>
            </div>
            <PWAInstallButton compact />
          </div>
          <p className="text-xs text-zinc-500 border-t border-white/[0.06] pt-2.5">
            Tapping the Location card on the home screen or Navigation in the dock opens Google Maps directly.
          </p>
        </section>

        {/* CarPlay Receiver Link (DiPlay) */}
        <section className="cockpit-panel rounded-3xl p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-emerald-400/25 bg-emerald-500/12 text-emerald-400">
                <Smartphone className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  CarPlay link (DiPlay)
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  One-tap launch from the dock or Apps straight into your DiPlay CarPlay receiver APK.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openDiPlay(settings.carplayPackage)}
                className="flex min-h-[42px] items-center gap-1.5 rounded-full bg-emerald-500 px-4 text-xs font-semibold text-[#050608] hover:bg-emerald-400 transition-colors"
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>Open DiPlay</span>
              </button>
              <a
                href={DIPLAY_DOWNLOAD_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[42px] items-center gap-1.5 rounded-full border border-white/[0.14] px-4 text-xs font-semibold text-white hover:bg-white/10 transition-colors"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Download DiPlay APK</span>
              </a>
            </div>
          </div>

          <div className="border-t border-white/[0.06] pt-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <label
              htmlFor="carplay-pkg"
              className="text-xs font-medium text-zinc-400 shrink-0"
            >
              Android package ID
            </label>
            <input
              id="carplay-pkg"
              type="text"
              value={settings.carplayPackage}
              onChange={(e) => onUpdateSettings({ carplayPackage: e.target.value })}
              className="h-10 flex-1 rounded-xl border border-white/[0.12] bg-[#0b0d12] px-3.5 text-xs font-mono-num text-zinc-100 focus:outline-none focus:border-emerald-400/50"
              placeholder="com.shihab.diplay"
            />
          </div>
        </section>

        {/* Colour Themes */}
        <section className="cockpit-panel rounded-3xl p-5">
          <h2 className="font-display text-base font-semibold text-white">Dark theme</h2>
          <p className="text-xs text-zinc-400 mt-0.5 mb-4">
            Transforms the car studio aura, dock, sliders, map route, music waves, and gauges.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {COLOR_THEMES.map((t) => {
              const active = settings.themeId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onUpdateSettings({ themeId: t.id })}
                  className="flex min-h-[66px] items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-all hover:scale-[1.015]"
                  style={{
                    background: active
                      ? `linear-gradient(135deg, rgba(${t.accentRgb}, 0.16) 0%, rgba(10,12,16,0.95) 100%)`
                      : 'rgba(9,11,15,0.92)',
                    borderColor: active ? t.accent : 'rgba(255,255,255,0.08)',
                    boxShadow: active ? `0 0 20px rgba(${t.accentRgb}, 0.22)` : 'none',
                  }}
                >
                  <span
                    className="h-4.5 w-4.5 shrink-0 rounded-full ring-2 ring-white/15"
                    style={{
                      backgroundColor: t.accent,
                      boxShadow: `0 0 12px rgba(${t.accentRgb}, 0.65)`,
                    }}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">{t.name}</div>
                    <div className="text-[10px] text-zinc-400 truncate">{t.description}</div>
                  </div>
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
