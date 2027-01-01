import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  Bluetooth,
  CarFront,
  ChevronLeft,
  Compass,
  ExternalLink,
  Gauge,
  Home,
  LayoutGrid,
  Moon,
  Music,
  Palette,
  Phone,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  Smartphone,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { COLOR_THEMES } from '../data/catalog';
import {
  AppSettings,
  ColorTheme,
  DriveMode,
  ScreenId,
} from '../types';
import {
  BluetoothMediaState,
  InstalledApp,
  btOpenBluetoothSettings,
  btOpenNotificationSettings,
  getInstalledHeadUnitApps,
  isNativeCarMediaAvailable,
  launchHeadUnitApp,
  openHomeLauncherSettings,
} from '../utils/bluetoothMedia';
import {
  ANDROID_AUTO_DOWNLOAD_URL,
  DIPLAY_DOWNLOAD_URL,
  HEADUNIT_RELOADED_URL,
  openAndroidAuto,
  openDiPlay,
  openPhoneLinkUrl,
} from '../utils/carplay';
import { openGoogleMaps } from '../utils/maps';

interface AppsViewProps {
  theme: ColorTheme;
  onOpenCarPlay: () => void;
  onOpenAndroidAuto: () => void;
  onNavigate: (screen: ScreenId) => void;
  onReplayWelcome: () => void;
  onPlayGoodbye: () => void;
  onBack: () => void;
}

export const AppsView: React.FC<AppsViewProps> = ({
  theme,
  onOpenCarPlay,
  onOpenAndroidAuto,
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
    { title: 'CarPlay (DiPlay)', subtitle: 'iPhone wireless/wired', icon: Smartphone, action: onOpenCarPlay },
    { title: 'Android Auto', subtitle: 'Android phone link', icon: Smartphone, action: onOpenAndroidAuto },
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

  const [installedApps, setInstalledApps] = useState<InstalledApp[]>([]);
  const [loadingApps, setLoadingApps] = useState(false);
  const [search, setSearch] = useState('');
  const isNative = isNativeCarMediaAvailable();

  const loadApps = useCallback(async () => {
    if (!isNative) return;
    setLoadingApps(true);
    try {
      const apps = await getInstalledHeadUnitApps();
      setInstalledApps(apps);
    } finally {
      setLoadingApps(false);
    }
  }, [isNative]);

  useEffect(() => {
    void loadApps();
  }, [loadApps]);

  const query = search.trim().toLowerCase();
  const filteredApps = query
    ? installedApps.filter(
        (a) =>
          a.label.toLowerCase().includes(query) ||
          a.packageName.toLowerCase().includes(query)
      )
    : installedApps;

  return (
    <div className="flex h-full w-full flex-col bg-[#050608] p-4 lg:p-6 pb-20 sm:pb-6 overflow-y-auto dark-scroll">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 shrink-0 max-w-6xl w-full mx-auto">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="cockpit-panel cockpit-panel-hover flex h-11 w-11 items-center justify-center rounded-full text-white"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <h1 className="font-display text-lg font-semibold tracking-[0.16em] text-white uppercase">
            APPS
          </h1>
        </div>

        {isNative && (
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search apps"
                className="h-10 w-44 sm:w-56 rounded-full border border-white/[0.1] bg-[#0c0f15] pl-9 pr-3.5 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/25"
              />
            </div>
            <button
              type="button"
              onClick={() => void loadApps()}
              aria-label="Refresh installed apps"
              className="cockpit-panel cockpit-panel-hover flex h-10 w-10 items-center justify-center rounded-full text-zinc-300 hover:text-white"
            >
              <RefreshCw className={`h-4 w-4 ${loadingApps ? 'animate-spin' : ''}`} />
            </button>
          </div>
        )}
      </div>

      <div className="max-w-6xl w-full mx-auto flex flex-col gap-6 pb-6">
        {/* Installed Car Head-Unit Apps */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-[11px] font-semibold tracking-[0.22em] text-zinc-400 uppercase">
              Head-Unit Apps {installedApps.length > 0 ? `(${filteredApps.length})` : ''}
            </h2>
          </div>

          {!isNative ? (
            <div className="cockpit-panel rounded-2xl px-4 py-3.5 text-xs text-zinc-400">
              All apps installed on your Android car head unit (Spotify, YouTube, Radio, Bluetooth Music, DiPlay, Settings, and more) appear automatically here with their real icons inside the installed APK.
            </div>
          ) : loadingApps && installedApps.length === 0 ? (
            <div className="cockpit-panel rounded-2xl px-4 py-6 text-center text-xs text-zinc-400">
              Loading apps installed on your head unit…
            </div>
          ) : filteredApps.length === 0 ? (
            <div className="cockpit-panel rounded-2xl px-4 py-6 text-center text-xs text-zinc-400">
              {query ? `No apps matching "${search}"` : 'No launchable apps found. Tap refresh to scan again.'}
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2.5 sm:gap-3">
              {filteredApps.map((app) => (
                <button
                  key={app.packageName}
                  type="button"
                  onClick={() => void launchHeadUnitApp(app.packageName)}
                  className="cockpit-panel cockpit-panel-hover group flex min-h-[104px] flex-col items-center justify-center gap-2 rounded-2xl p-3 text-center active:scale-[0.96]"
                >
                  {app.icon ? (
                    <img
                      src={app.icon}
                      alt={app.label}
                      className="h-12 w-12 rounded-xl object-contain transition-transform group-hover:scale-105"
                      draggable={false}
                    />
                  ) : (
                    <span
                      className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/[0.06] font-display text-lg font-semibold text-white"
                      style={{ color: theme.accent }}
                    >
                      {app.label.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="line-clamp-2 text-[11px] font-medium leading-tight text-zinc-200 group-hover:text-white">
                    {app.label}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Built-in Dashboard Shortcuts */}
        <section className="flex flex-col gap-3">
          <h2 className="px-1 text-[11px] font-semibold tracking-[0.22em] text-zinc-400 uppercase">
            Dashboard Controls
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {tiles.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.title}
                  type="button"
                  onClick={t.action}
                  className="cockpit-panel cockpit-panel-hover group flex min-h-[108px] flex-col justify-between rounded-3xl p-4 sm:p-5 text-left active:scale-[0.98]"
                >
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/[0.05] transition-transform group-hover:scale-105"
                    style={{ color: theme.accent }}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="font-display text-sm sm:text-base font-semibold text-white">
                      {t.title}
                    </div>
                    <div className="text-[11px] text-zinc-400">{t.subtitle}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};

interface SettingsViewProps {
  settings: AppSettings;
  theme: ColorTheme;
  driveMode: DriveMode;
  btState: BluetoothMediaState;
  onChangeDriveMode: (mode: DriveMode) => void;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onReplayWelcome: () => void;
  onPlayGoodbye: () => void;
  onOpenCarLibrary?: () => void;
  onResetAll: () => void;
  onBack: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  theme,
  driveMode,
  btState,
  onChangeDriveMode,
  onUpdateSettings,
  onReplayWelcome,
  onPlayGoodbye,
  onOpenCarLibrary,
  onResetAll,
  onBack,
}) => {
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const [linkStatus, setLinkStatus] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);
  const [pickerTarget, setPickerTarget] = useState<'carplay' | 'android-auto' | null>(null);
  const [pickerApps, setPickerApps] = useState<InstalledApp[]>([]);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const isNative = isNativeCarMediaAvailable();

  const openAppPicker = async (target: 'carplay' | 'android-auto') => {
    setPickerTarget(target);
    setPickerSearch('');
    if (!isNative) return;
    setPickerLoading(true);
    try {
      const apps = await getInstalledHeadUnitApps();
      setPickerApps(apps);
    } finally {
      setPickerLoading(false);
    }
  };

  const handleTryOpenCarPlay = async () => {
    setLinkStatus(null);
    const res = await openDiPlay(settings.carplayPackage);
    if (res.viaNative && !res.launched) {
      setLinkStatus({
        kind: 'error',
        text: 'DiPlay was not found on this head unit. Tap Pick app to choose the installed CarPlay app, or tap Download DiPlay.',
      });
    } else if (res.viaNative && res.matchedPackage && res.matchedPackage !== settings.carplayPackage) {
      onUpdateSettings({ carplayPackage: res.matchedPackage });
      setLinkStatus({
        kind: 'info',
        text: `Opened and saved ${res.matchedPackage}.`,
      });
    }
  };

  const handleTryOpenAndroidAuto = async () => {
    setLinkStatus(null);
    const res = await openAndroidAuto(settings.androidAutoPackage);
    if (res.viaNative && !res.launched) {
      setLinkStatus({
        kind: 'error',
        text: 'No Android Auto receiver found (Android Auto, Headunit Reloaded, ZLink, TLink, or CarLink). Tap Pick app or install one below.',
      });
    } else if (res.viaNative && res.matchedPackage && res.matchedPackage !== settings.androidAutoPackage) {
      onUpdateSettings({ androidAutoPackage: res.matchedPackage });
      setLinkStatus({
        kind: 'info',
        text: `Opened and saved ${res.matchedPackage}.`,
      });
    }
  };

  const pickerQuery = pickerSearch.trim().toLowerCase();
  const filteredPickerApps = pickerQuery
    ? pickerApps.filter(
        (a) =>
          a.label.toLowerCase().includes(pickerQuery) ||
          a.packageName.toLowerCase().includes(pickerQuery)
      )
    : pickerApps;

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
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void openHomeLauncherSettings()}
                className="flex min-h-[42px] items-center gap-1.5 rounded-full bg-white px-4 text-xs font-semibold text-[#050608] hover:opacity-90 transition-opacity"
              >
                <Home className="h-3.5 w-3.5" />
                <span>Set as Home Launcher</span>
              </button>
              <PWAInstallButton compact />
            </div>
          </div>
          <p className="text-xs text-zinc-500 border-t border-white/[0.06] pt-2.5">
            After installing the updated APK, tap <strong>Set as Home Launcher</strong> above and choose <strong>My Car App</strong> so it launches automatically on every car start.
          </p>
        </section>

        {/* CarPlay (DiPlay) & Android Auto */}
        <section className="cockpit-panel rounded-3xl p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                CarPlay &amp; Android Auto
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Use <strong>DiPlay</strong> for iPhone CarPlay and <strong>Android Auto</strong> (or ZLink / Headunit Reloaded / CarLink) for Android phones.
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-full border border-white/[0.1] bg-[#0b0d12] p-1">
              <button
                type="button"
                onClick={() => onUpdateSettings({ defaultPhoneLink: 'carplay' })}
                className={`min-h-[34px] rounded-full px-3 text-[11px] font-semibold transition-colors ${
                  settings.defaultPhoneLink === 'carplay'
                    ? 'bg-emerald-500 text-[#050608]'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Dock: CarPlay
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ defaultPhoneLink: 'android-auto' })}
                className={`min-h-[34px] rounded-full px-3 text-[11px] font-semibold transition-colors ${
                  settings.defaultPhoneLink === 'android-auto'
                    ? 'bg-sky-500 text-[#050608]'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Dock: Android Auto
              </button>
            </div>
          </div>

          {linkStatus && (
            <div
              className={`flex items-start justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-xs ${
                linkStatus.kind === 'error'
                  ? 'border-amber-400/30 bg-amber-500/10 text-amber-200'
                  : 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200'
              }`}
            >
              <span>{linkStatus.text}</span>
              <button
                type="button"
                onClick={() => setLinkStatus(null)}
                aria-label="Dismiss"
                className="shrink-0 opacity-75 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Apple CarPlay (DiPlay) Row */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#0b0d12] p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/25 bg-emerald-500/12 text-emerald-400">
                  <Smartphone className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-sm font-semibold text-white">Apple CarPlay (DiPlay)</div>
                  <div className="text-[11px] text-zinc-400">For iPhone</div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleTryOpenCarPlay()}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-full bg-emerald-500 px-3.5 text-xs font-semibold text-[#050608] hover:bg-emerald-400 transition-colors"
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>Open DiPlay</span>
                </button>
                {isNative && (
                  <button
                    type="button"
                    onClick={() => void openAppPicker('carplay')}
                    className="flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/[0.14] px-3.5 text-xs font-semibold text-white hover:bg-white/10 transition-colors"
                  >
                    <span>Pick app</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void openPhoneLinkUrl(DIPLAY_DOWNLOAD_URL)}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/[0.14] px-3.5 text-xs font-semibold text-zinc-200 hover:bg-white/10 transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Download</span>
                </button>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
              <label htmlFor="carplay-pkg" className="text-[11px] font-medium text-zinc-400 shrink-0">
                Package ID
              </label>
              <input
                id="carplay-pkg"
                type="text"
                value={settings.carplayPackage}
                onChange={(e) => onUpdateSettings({ carplayPackage: e.target.value })}
                className="h-9 flex-1 rounded-xl border border-white/[0.1] bg-[#06080b] px-3 text-xs font-mono-num text-zinc-100 focus:outline-none focus:border-emerald-400/50"
                placeholder="com.shihab.diplay"
              />
            </div>
          </div>

          {/* Android Auto Row */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#0b0d12] p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-500/12 text-sky-400">
                  <Smartphone className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-sm font-semibold text-white">Android Auto</div>
                  <div className="text-[11px] text-zinc-400">
                    For Android phones · auto-detects ZLink, Headunit Reloaded, TLink &amp; CarLink
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleTryOpenAndroidAuto()}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-full bg-sky-500 px-3.5 text-xs font-semibold text-[#050608] hover:bg-sky-400 transition-colors"
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>Open Android Auto</span>
                </button>
                {isNative && (
                  <button
                    type="button"
                    onClick={() => void openAppPicker('android-auto')}
                    className="flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/[0.14] px-3.5 text-xs font-semibold text-white hover:bg-white/10 transition-colors"
                  >
                    <span>Pick app</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void openPhoneLinkUrl(HEADUNIT_RELOADED_URL)}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/[0.14] px-3.5 text-xs font-semibold text-zinc-200 hover:bg-white/10 transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Headunit Reloaded</span>
                </button>
                <button
                  type="button"
                  onClick={() => void openPhoneLinkUrl(ANDROID_AUTO_DOWNLOAD_URL)}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/[0.14] px-3.5 text-xs font-semibold text-zinc-200 hover:bg-white/10 transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Play Store</span>
                </button>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
              <label htmlFor="aa-pkg" className="text-[11px] font-medium text-zinc-400 shrink-0">
                Package ID
              </label>
              <input
                id="aa-pkg"
                type="text"
                value={settings.androidAutoPackage}
                onChange={(e) => onUpdateSettings({ androidAutoPackage: e.target.value })}
                className="h-9 flex-1 rounded-xl border border-white/[0.1] bg-[#06080b] px-3 text-xs font-mono-num text-zinc-100 focus:outline-none focus:border-sky-400/50"
                placeholder="com.google.android.projection.gearhead"
              />
            </div>
          </div>

          {/* Inline App Picker Modal */}
          {pickerTarget && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
              <div className="flex max-h-[80vh] w-full max-w-2xl flex-col rounded-3xl border border-white/[0.12] bg-[#0c0f15] p-5 shadow-2xl">
                <div className="flex items-center justify-between gap-3 pb-3">
                  <div>
                    <h3 className="font-display text-base font-semibold text-white">
                      Choose {pickerTarget === 'carplay' ? 'Apple CarPlay (DiPlay)' : 'Android Auto'} app
                    </h3>
                    <p className="text-xs text-zinc-400">
                      Tap the receiver app installed on your head unit.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPickerTarget(null)}
                    aria-label="Close app picker"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.12] text-zinc-300 hover:bg-white/10"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="relative pb-3">
                  <Search className="pointer-events-none absolute left-3 top-3 h-3.5 w-3.5 text-zinc-500" />
                  <input
                    type="text"
                    value={pickerSearch}
                    onChange={(e) => setPickerSearch(e.target.value)}
                    placeholder="Search installed apps…"
                    className="h-9 w-full rounded-full border border-white/[0.1] bg-[#06080b] pl-9 pr-3.5 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/25"
                  />
                </div>

                <div className="overflow-y-auto dark-scroll flex-1">
                  {pickerLoading ? (
                    <div className="py-10 text-center text-xs text-zinc-400">
                      Loading installed apps…
                    </div>
                  ) : filteredPickerApps.length === 0 ? (
                    <div className="py-10 text-center text-xs text-zinc-400">
                      No matching apps found on this head unit.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {filteredPickerApps.map((app) => (
                        <button
                          key={app.packageName}
                          type="button"
                          onClick={() => {
                            if (pickerTarget === 'carplay') {
                              onUpdateSettings({ carplayPackage: app.packageName });
                            } else {
                              onUpdateSettings({ androidAutoPackage: app.packageName });
                            }
                            setLinkStatus({
                              kind: 'info',
                              text: `Saved ${app.label} (${app.packageName}).`,
                            });
                            setPickerTarget(null);
                          }}
                          className="flex items-center gap-2.5 rounded-2xl border border-white/[0.08] bg-[#07090d] p-2.5 text-left hover:bg-white/[0.06] transition-colors"
                        >
                          {app.icon ? (
                            <img
                              src={app.icon}
                              alt={app.label}
                              className="h-9 w-9 shrink-0 rounded-lg object-contain"
                              draggable={false}
                            />
                          ) : (
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-xs font-semibold text-white">
                              {app.label.charAt(0).toUpperCase()}
                            </span>
                          )}
                          <div className="min-w-0">
                            <div className="truncate text-xs font-semibold text-white">{app.label}</div>
                            <div className="truncate text-[10px] text-zinc-500">{app.packageName}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Bluetooth Music Sync (Android APK) */}
        <section className="cockpit-panel rounded-3xl p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-sky-400/25 bg-sky-500/12 text-sky-400">
                <Bluetooth className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Bluetooth music sync
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {btState.carplayActive
                    ? 'CarPlay (DiPlay) active · prioritizing CarPlay audio ahead of Bluetooth'
                    : btState.connected
                    ? `Connected to ${btState.deviceName || 'your phone'} · switches to CarPlay automatically when active`
                    : btState.available
                    ? 'Automatically plays CarPlay first when active, or Bluetooth music when your phone connects.'
                    : 'Available inside the Android head-unit APK (prioritizes CarPlay first, then Bluetooth audio).'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void btOpenBluetoothSettings()}
                className="flex min-h-[42px] items-center gap-1.5 rounded-full border border-white/[0.14] px-4 text-xs font-semibold text-white hover:bg-white/10 transition-colors"
              >
                <Bluetooth className="h-3.5 w-3.5 text-sky-400" />
                <span>Bluetooth settings</span>
              </button>
              <button
                type="button"
                onClick={() => void btOpenNotificationSettings()}
                className="flex min-h-[42px] items-center gap-1.5 rounded-full bg-sky-500 px-4 text-xs font-semibold text-[#050608] hover:bg-sky-400 transition-colors"
              >
                <span>
                  {btState.hasNotificationAccess ? 'Track access enabled' : 'Enable track info'}
                </span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onUpdateSettings({ btAutoPlay: !settings.btAutoPlay })}
            className="flex min-h-[50px] items-center justify-between rounded-2xl border border-white/[0.08] bg-[#0b0d12] px-4 text-xs font-medium text-zinc-200 hover:bg-white/[0.05] transition-colors"
          >
            <span>Auto-play Bluetooth music when phone connects</span>
            <span style={{ color: settings.btAutoPlay ? theme.accent : '#6b7280' }}>
              {settings.btAutoPlay ? 'ON' : 'OFF'}
            </span>
          </button>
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

        {/* Driver Name & Custom Startup Greeting */}
        <section className="rounded-3xl border border-white/[0.08] bg-[#11141a] p-5 flex flex-col gap-5">
          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="driver-name"
                className="block font-display text-base font-semibold text-white mb-1"
              >
                Your name
              </label>
              <p className="text-xs text-zinc-400 mb-3">
                Shown during Welcome and Goodbye screens.
              </p>
              <input
                id="driver-name"
                type="text"
                value={settings.driverName}
                maxLength={28}
                onChange={(e) => onUpdateSettings({ driverName: e.target.value })}
                className="h-12 w-full rounded-2xl border border-white/[0.12] bg-[#0b0d12] px-4 text-sm text-white focus:outline-none focus:border-white/30"
                placeholder="Driver"
              />
            </div>

            <div>
              <label
                htmlFor="welcome-title"
                className="block font-display text-base font-semibold text-white mb-1"
              >
                Startup greeting line
              </label>
              <p className="text-xs text-zinc-400 mb-3">
                Shown under your car at startup (leave blank for &ldquo;Welcome back, {settings.driverName || 'Driver'}&rdquo;).
              </p>
              <input
                id="welcome-title"
                type="text"
                value={settings.welcomeTitle}
                maxLength={60}
                onChange={(e) => onUpdateSettings({ welcomeTitle: e.target.value })}
                className="h-12 w-full rounded-2xl border border-white/[0.12] bg-[#0b0d12] px-4 text-sm text-white focus:outline-none focus:border-white/30"
                placeholder={`Welcome back, ${settings.driverName || 'Driver'}`}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-3">
            <p className="text-xs text-zinc-400">
              Startup now shows your selected vehicle from the <strong>Car Library</strong> instead of a logo symbol.
            </p>
            {onOpenCarLibrary && (
              <button
                type="button"
                onClick={onOpenCarLibrary}
                className="flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/[0.14] px-4 text-xs font-semibold text-white hover:bg-white/10 transition-colors"
              >
                <CarFront className="h-3.5 w-3.5" />
                <span>Change car</span>
              </button>
            )}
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
