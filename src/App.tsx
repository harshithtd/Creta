import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { AppsView, SettingsView } from './components/AppsAndSettingsView';
import { CarLibraryView } from './components/CarLibraryView';
import { Dock } from './components/Dock';
import { EngineView } from './components/EngineView';
import { HomeView } from './components/HomeView';
import { MusicView } from './components/MusicView';
import { NavigationView } from './components/NavigationView';
import { GoodbyeOverlay, WelcomeOverlay } from './components/Overlays';
import { OfflineIndicator } from './components/PWAInstallButton';
import { PhoneView } from './components/PhoneView';
import { SportView } from './components/SportView';
import { WidgetsView } from './components/WidgetsView';
import {
  CAR_MODELS,
  COLOR_THEMES,
  DEMO_TRACKS,
  NAV_DESTINATIONS,
} from './data/catalog';
import {
  AppSettings,
  DriveMode,
  MusicTrack,
  NavDestination,
  PersonalBests,
  ScreenId,
  TelemetryState,
} from './types';
import { carAudio } from './utils/audio';
import { openDiPlay } from './utils/carplay';
import { openGoogleMaps } from './utils/maps';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from './utils/storage';

const INITIAL_TELEMETRY: TelemetryState = {
  rpm: 1680,
  speed: 42,
  coolant: 84,
  outsideTemp: 12,
  battery: 12.6,
  fuel: 62,
  intakeAir: 18,
  intakePressure: 44,
  airflow: 16,
  engineLoad: 31,
  throttle: 16,
  oilTemp: 86,
  boost: 0.0,
  airFuel: 14.5,
  fuelTrim: 2,
  learnedTrim: 4,
  timing: 18,
  driveSeconds: 240,
  distanceKm: 3.9,
};

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [screen, setScreen] = useState<ScreenId>('home');
  const [widgetSlot, setWidgetSlot] = useState<number>(0);
  const [driveMode, setDriveMode] = useState<DriveMode>('city');
  const [telemetry, setTelemetry] = useState<TelemetryState>(INITIAL_TELEMETRY);
  const [peaks, setPeaks] = useState<Record<string, number>>({
    coolant: 88,
    timing: 26,
    engineLoad: 64,
    throttle: 48,
    intakeAir: 26,
  });

  // Live Clock
  const [now, setNow] = useState<Date>(() => new Date());

  // Navigation State
  const [destination, setDestination] = useState<NavDestination>(NAV_DESTINATIONS[0]);

  // Music Player State
  const [tracks, setTracks] = useState<MusicTrack[]>(DEMO_TRACKS);
  const [trackIndex, setTrackIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [progressSec, setProgressSec] = useState<number>(3);
  const [volume, setVolume] = useState<number>(0.72);

  // Welcome / Goodbye Overlay State (auto-shows on start when enabled)
  const [overlay, setOverlay] = useState<'none' | 'welcome' | 'goodbye'>(() =>
    settings.welcomeEnabled ? 'welcome' : 'none'
  );
  const [dismissedWarning, setDismissedWarning] = useState<string | null>(null);
  const lastBeepRef = useRef<number>(0);
  const didAutoWelcomeRef = useRef<boolean>(false);

  const activeCar = useMemo(
    () => CAR_MODELS.find((c) => c.id === settings.carId) ?? CAR_MODELS[0],
    [settings.carId]
  );

  const activeTheme = useMemo(
    () => COLOR_THEMES.find((t) => t.id === settings.themeId) ?? COLOR_THEMES[1],
    [settings.themeId]
  );

  const activeTrack = tracks[trackIndex] ?? DEMO_TRACKS[0];

  // Persist settings
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  // Sync theme CSS custom properties and daylight mode on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--accent', activeTheme.accent);
    root.style.setProperty('--accent-rgb', activeTheme.accentRgb);
    root.style.setProperty('--accent-soft', `rgba(${activeTheme.accentRgb}, 0.16)`);
    root.style.setProperty('--accent-glow', `rgba(${activeTheme.accentRgb}, 0.42)`);
    if (settings.daylightBoost) {
      root.classList.add('daylight');
    } else {
      root.classList.remove('daylight');
    }
  }, [activeTheme, settings.daylightBoost]);

  // Auto-play welcome chime & spoken greeting once on startup
  useEffect(() => {
    if (didAutoWelcomeRef.current || !settings.welcomeEnabled) return;
    didAutoWelcomeRef.current = true;
    const speech = settings.welcomeSpeech
      ? `Welcome back, ${settings.driverName || 'Driver'}`
      : null;
    carAudio.playWelcomeChime(settings.customWelcomeAudio, speech);
  }, [
    settings.welcomeEnabled,
    settings.welcomeSpeech,
    settings.driverName,
    settings.customWelcomeAudio,
  ]);

  // Live clock tick
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 10000);
    return () => window.clearInterval(id);
  }, []);

  // Realistic simulated OBD telemetry loop
  useEffect(() => {
    const id = window.setInterval(() => {
      setTelemetry((prev) => {
        if (settings.obdMode === 'off') {
          return {
            ...prev,
            rpm: 0,
            speed: 0,
            throttle: 0,
            engineLoad: 0,
            driveSeconds: prev.driveSeconds + 1,
          };
        }

        const t = performance.now() / 1000;
        let targetRpm = 860;
        let targetSpeed = 0;
        let targetThrottle = 12;
        let targetLoad = 22;
        let targetBoost = 0;
        let targetTiming = 12;
        let targetAfr = 14.7;
        let targetCoolant = 86;

        if (driveMode === 'idle') {
          targetRpm = 820 + Math.sin(t * 1.4) * 32;
          targetSpeed = 0;
          targetThrottle = 12;
          targetLoad = 19;
          targetBoost = 0;
          targetTiming = 10;
          targetAfr = 14.7;
          targetCoolant = 84;
        } else if (driveMode === 'city') {
          targetRpm = 1750 + Math.sin(t * 0.7) * 520 + Math.cos(t * 1.9) * 140;
          targetSpeed = 42 + Math.sin(t * 0.45) * 18;
          targetThrottle = 22 + Math.abs(Math.sin(t * 0.7)) * 22;
          targetLoad = 34 + Math.abs(Math.sin(t * 0.7)) * 24;
          targetBoost = Math.max(0, Math.sin(t * 0.7) * 0.22);
          targetTiming = 19 + Math.sin(t * 0.7) * 6;
          targetAfr = 14.4 - Math.max(0, Math.sin(t * 0.7)) * 0.8;
          targetCoolant = 86 + Math.sin(t * 0.2) * 3;
        } else if (driveMode === 'highway') {
          targetRpm = 2850 + Math.sin(t * 0.4) * 320;
          targetSpeed = 112 + Math.sin(t * 0.35) * 12;
          targetThrottle = 38 + Math.sin(t * 0.4) * 12;
          targetLoad = 52 + Math.sin(t * 0.4) * 14;
          targetBoost = 0.28 + Math.sin(t * 0.4) * 0.16;
          targetTiming = 28 + Math.sin(t * 0.4) * 4;
          targetAfr = 14.1;
          targetCoolant = 90 + Math.sin(t * 0.2) * 2;
        } else {
          // sport mode
          targetRpm = 5200 + Math.sin(t * 1.1) * 1100;
          targetSpeed = 128 + Math.sin(t * 0.8) * 38;
          targetThrottle = 76 + Math.sin(t * 1.1) * 16;
          targetLoad = 82 + Math.sin(t * 1.1) * 12;
          targetBoost = 0.65 + Math.abs(Math.sin(t * 1.1)) * 0.45;
          targetTiming = 30 + Math.sin(t * 1.1) * 4;
          targetAfr = 13.0 + Math.cos(t * 1.1) * 0.4;
          targetCoolant = 93 + Math.sin(t * 0.25) * 3;
        }

        const lerp = (a: number, b: number, f: number) => a + (b - a) * f;
        const clampedRpm = Math.min(activeCar.redlineRpm - 100, Math.max(650, lerp(prev.rpm, targetRpm, 0.26)));
        const nextSpeed = Math.max(0, lerp(prev.speed, targetSpeed, 0.22));
        const nextCoolant = lerp(prev.coolant, targetCoolant, 0.08);
        const nextThrottle = Math.min(100, Math.max(0, lerp(prev.throttle, targetThrottle, 0.28)));
        const nextLoad = Math.min(100, Math.max(0, lerp(prev.engineLoad, targetLoad, 0.22)));
        const nextTiming = lerp(prev.timing, targetTiming, 0.2);
        const nextIntakeAir = lerp(prev.intakeAir, driveMode === 'sport' ? 36 : 21, 0.05);

        return {
          ...prev,
          rpm: clampedRpm,
          speed: nextSpeed,
          coolant: nextCoolant,
          battery: driveMode === 'idle' ? 12.6 + Math.sin(t * 0.5) * 0.1 : 14.0 + Math.sin(t * 0.6) * 0.15,
          fuel: Math.max(5, prev.fuel - nextSpeed * 0.00003),
          intakeAir: nextIntakeAir,
          intakePressure: Math.round(28 + nextLoad * 0.72),
          airflow: Math.round((clampedRpm / 1000) * (10 + nextLoad * 0.1)),
          engineLoad: nextLoad,
          throttle: nextThrottle,
          oilTemp: lerp(prev.oilTemp, nextCoolant + 4, 0.05),
          boost: lerp(prev.boost, targetBoost, 0.22),
          airFuel: lerp(prev.airFuel, targetAfr, 0.22),
          fuelTrim: lerp(prev.fuelTrim, Math.sin(t * 0.5) * 3.5, 0.12),
          learnedTrim: lerp(prev.learnedTrim, 4 + Math.cos(t * 0.2) * 2, 0.06),
          timing: nextTiming,
          driveSeconds: prev.driveSeconds + 1,
          distanceKm: prev.distanceKm + nextSpeed / 3600,
        };
      });
    }, 550);
    return () => window.clearInterval(id);
  }, [driveMode, settings.obdMode, activeCar.redlineRpm]);

  // Track peak readings for Engine screen bars
  useEffect(() => {
    setPeaks((prev) => ({
      coolant: Math.max(prev.coolant ?? 0, telemetry.coolant),
      timing: Math.max(prev.timing ?? 0, telemetry.timing),
      engineLoad: Math.max(prev.engineLoad ?? 0, telemetry.engineLoad),
      throttle: Math.max(prev.throttle ?? 0, telemetry.throttle),
      intakeAir: Math.max(prev.intakeAir ?? 0, telemetry.intakeAir),
    }));
  }, [telemetry]);

  // Check active warning rules
  const activeWarning = useMemo(() => {
    if (settings.obdMode === 'off') return null;
    return (
      settings.warnings.find((w) => {
        if (!w.enabled || w.id === dismissedWarning) return false;
        const val = telemetry[w.metric];
        return w.direction === 'above' ? val >= w.threshold : val <= w.threshold;
      }) ?? null
    );
  }, [settings.warnings, settings.obdMode, telemetry, dismissedWarning]);

  useEffect(() => {
    if (activeWarning && settings.warningChime) {
      const nowMs = Date.now();
      if (nowMs - lastBeepRef.current > 12000) {
        lastBeepRef.current = nowMs;
        carAudio.playWarningBeep();
      }
    }
  }, [activeWarning, settings.warningChime]);

  // Advance track progress timer when playing
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setProgressSec((prev) => {
        if (prev + 1 >= activeTrack.duration) {
          const nextIdx = (trackIndex + 1) % tracks.length;
          setTrackIndex(nextIdx);
          const nextTrack = tracks[nextIdx];
          if (nextTrack.customUrl) {
            carAudio.playFile(nextTrack.customUrl);
          } else {
            carAudio.playSynthTrack(nextTrack);
          }
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying, activeTrack.duration, trackIndex, tracks]);

  const handleTogglePlay = useCallback(() => {
    if (isPlaying) {
      carAudio.stopAllMusic();
      setIsPlaying(false);
    } else {
      if (activeTrack.customUrl) {
        carAudio.playFile(activeTrack.customUrl);
      } else {
        carAudio.playSynthTrack(activeTrack);
      }
      setIsPlaying(true);
    }
  }, [isPlaying, activeTrack]);

  const handleSwitchTrack = useCallback(
    (delta: number) => {
      const nextIdx = (trackIndex + delta + tracks.length) % tracks.length;
      setTrackIndex(nextIdx);
      setProgressSec(0);
      if (isPlaying) {
        const nextTrack = tracks[nextIdx];
        if (nextTrack.customUrl) {
          carAudio.playFile(nextTrack.customUrl);
        } else {
          carAudio.playSynthTrack(nextTrack);
        }
      }
    },
    [trackIndex, tracks, isPlaying]
  );

  const handleVolumeChange = useCallback((v: number) => {
    setVolume(v);
    carAudio.setVolume(v);
  }, []);

  const handleUploadAudio = useCallback(
    (file: File) => {
      const url = URL.createObjectURL(file);
      const customTrack: MusicTrack = {
        id: `custom-${Date.now()}`,
        title: file.name.replace(/\.[^.]+$/, '').toUpperCase(),
        artist: 'Local Audio File',
        duration: 180,
        bpm: 110,
        baseFreq: 110,
        chord: [110, 164.81, 220],
        palette: [activeTheme.waveA, activeTheme.waveB, activeTheme.waveC],
        customUrl: url,
      };
      setTracks((prev) => [customTrack, ...prev]);
      setTrackIndex(0);
      setProgressSec(0);
      carAudio.playFile(url);
      setIsPlaying(true);
    },
    [activeTheme]
  );

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const handleCycleTheme = useCallback(() => {
    setSettings((prev) => {
      const currentIdx = COLOR_THEMES.findIndex((t) => t.id === prev.themeId);
      const nextTheme = COLOR_THEMES[(currentIdx + 1) % COLOR_THEMES.length];
      return { ...prev, themeId: nextTheme.id };
    });
  }, []);

  const handleReplayWelcome = useCallback(() => {
    setOverlay('welcome');
    const speech = settings.welcomeSpeech
      ? `Welcome back, ${settings.driverName || 'Driver'}`
      : null;
    carAudio.playWelcomeChime(settings.customWelcomeAudio, speech);
  }, [settings.welcomeSpeech, settings.driverName, settings.customWelcomeAudio]);

  const handlePlayGoodbye = useCallback(() => {
    setOverlay('goodbye');
    carAudio.stopAllMusic();
    setIsPlaying(false);
    carAudio.playGoodbyeChime();
  }, []);

  const handleOpenWidgetsWithSlot = useCallback((idx: number) => {
    setWidgetSlot(idx);
    setScreen('widgets');
  }, []);

  const handleUpdateBests = useCallback((bests: PersonalBests) => {
    setSettings((prev) => ({ ...prev, bests }));
  }, []);

  const handleResetAll = useCallback(() => {
    carAudio.stopAllMusic();
    setIsPlaying(false);
    setSettings(DEFAULT_SETTINGS);
    setDriveMode('city');
    setScreen('home');
  }, []);

  const hideDockOnScreen =
    screen === 'music' ||
    screen === 'sport' ||
    screen === 'engine' ||
    screen === 'car-library' ||
    screen === 'widgets';

  return (
    <div className="relative flex h-screen w-screen overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Left Vertical Dock (or Bottom Bar on Mobile) */}
      {!hideDockOnScreen && (
        <Dock
          activeScreen={screen}
          onNavigate={setScreen}
          onOpenGoogleMaps={() => openGoogleMaps(`${destination.name} ${destination.subtitle}`, true)}
          onOpenCarPlay={() => openDiPlay(settings.carplayPackage)}
          daylightBoost={settings.daylightBoost}
          onToggleDaylight={() => updateSettings({ daylightBoost: !settings.daylightBoost })}
          now={now}
        />
      )}

      {/* Main Content Area */}
      <main className="relative flex-1 h-full min-w-0 overflow-hidden">
        {/* Non-blocking live warning toast banner */}
        {activeWarning && (
          <div className="fixed top-3 left-1/2 z-40 -translate-x-1/2 flex items-center gap-3 rounded-full border border-red-500/45 bg-red-950/90 px-4 py-2 text-xs font-medium text-red-100 backdrop-blur-md shadow-xl">
            <AlertTriangle className="h-4 w-4 text-red-400 shrink-0" />
            <span>
              {activeWarning.label} ({activeWarning.metric === 'battery'
                ? telemetry[activeWarning.metric].toFixed(1)
                : Math.round(telemetry[activeWarning.metric])}{' '}
              {activeWarning.unit})
            </span>
            <button
              type="button"
              onClick={() => setDismissedWarning(activeWarning.id)}
              aria-label="Dismiss alert"
              className="ml-1 text-red-200 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {screen === 'home' && (
          <HomeView
            settings={settings}
            car={activeCar}
            theme={activeTheme}
            telemetry={telemetry}
            destination={destination}
            track={activeTrack}
            isPlaying={isPlaying}
            progressSec={progressSec}
            volume={volume}
            onTogglePlay={handleTogglePlay}
            onPrevTrack={() => handleSwitchTrack(-1)}
            onNextTrack={() => handleSwitchTrack(1)}
            onVolumeChange={handleVolumeChange}
            onSeek={(sec) => setProgressSec(sec)}
            onNavigate={setScreen}
            onOpenWidgetsWithSlot={handleOpenWidgetsWithSlot}
            onToggleHeadlights={() => updateSettings({ headlightsOn: !settings.headlightsOn })}
            onOpenGoogleMaps={() => openGoogleMaps(`${destination.name} ${destination.subtitle}`, true)}
            onCycleTheme={handleCycleTheme}
          />
        )}

        {screen === 'navigation' && (
          <NavigationView
            destination={destination}
            theme={activeTheme}
            onSelectDestination={setDestination}
            onBack={() => setScreen('home')}
          />
        )}

        {screen === 'music' && (
          <MusicView
            track={activeTrack}
            tracks={tracks}
            theme={activeTheme}
            isPlaying={isPlaying}
            progressSec={progressSec}
            onTogglePlay={handleTogglePlay}
            onPrevTrack={() => handleSwitchTrack(-1)}
            onNextTrack={() => handleSwitchTrack(1)}
            onSeek={(sec) => setProgressSec(sec)}
            onUploadAudio={handleUploadAudio}
            onBack={() => setScreen('home')}
          />
        )}

        {screen === 'phone' && (
          <PhoneView theme={activeTheme} onBack={() => setScreen('home')} />
        )}

        {screen === 'apps' && (
          <AppsView
            theme={activeTheme}
            carplayPackage={settings.carplayPackage}
            onNavigate={setScreen}
            onReplayWelcome={handleReplayWelcome}
            onPlayGoodbye={handlePlayGoodbye}
            onBack={() => setScreen('home')}
          />
        )}

        {screen === 'sport' && (
          <SportView
            car={activeCar}
            theme={activeTheme}
            settings={settings}
            telemetry={telemetry}
            onUpdateBests={handleUpdateBests}
            onBack={() => setScreen('home')}
          />
        )}

        {screen === 'engine' && (
          <EngineView
            car={activeCar}
            theme={activeTheme}
            settings={settings}
            telemetry={telemetry}
            peaks={peaks}
            onUpdateSettings={updateSettings}
            onBack={() => setScreen('home')}
          />
        )}

        {screen === 'car-library' && (
          <CarLibraryView
            settings={settings}
            theme={activeTheme}
            onSave={(partial) => {
              updateSettings(partial);
              setScreen('home');
            }}
            onCancel={() => setScreen('home')}
          />
        )}

        {screen === 'widgets' && (
          <WidgetsView
            settings={settings}
            theme={activeTheme}
            telemetry={telemetry}
            initialSlot={widgetSlot}
            onSave={(partial) => {
              updateSettings(partial);
              setScreen('home');
            }}
            onCancel={() => setScreen('home')}
          />
        )}

        {screen === 'settings' && (
          <SettingsView
            settings={settings}
            theme={activeTheme}
            driveMode={driveMode}
            onChangeDriveMode={setDriveMode}
            onUpdateSettings={updateSettings}
            onReplayWelcome={handleReplayWelcome}
            onPlayGoodbye={handlePlayGoodbye}
            onResetAll={handleResetAll}
            onBack={() => setScreen('home')}
          />
        )}
      </main>

      {/* Welcome & Goodbye Full-Screen Cinematic Overlays */}
      {overlay === 'welcome' && (
        <WelcomeOverlay
          settings={settings}
          car={activeCar}
          theme={activeTheme}
          onFinish={() => {
            carAudio.cancelWelcomeSpeech();
            setOverlay('none');
          }}
        />
      )}
      {overlay === 'goodbye' && (
        <GoodbyeOverlay
          settings={settings}
          car={activeCar}
          telemetry={telemetry}
          onWake={() => setOverlay('none')}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
