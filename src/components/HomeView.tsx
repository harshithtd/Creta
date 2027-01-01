import React, { useRef } from 'react';
import {
  BatteryCharging,
  Bluetooth,
  Calendar,
  Clock,
  Compass,
  Droplets,
  Flame,
  Gauge,
  Music,
  Palette,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Sliders,
  Smartphone,
  Thermometer,
  Volume2,
  Wind,
  Zap,
} from 'lucide-react';
import { METRIC_DEFINITIONS } from '../data/catalog';
import {
  AppSettings,
  CarModel,
  ColorTheme,
  MusicTrack,
  NavDestination,
  ScreenId,
  TelemetryState,
  WidgetMetricId,
} from '../types';
import { formatDriveMinutes, formatSpeed, formatTemp } from '../utils/storage';
import { CarStage } from './CarStage';
import { MiniMap } from './MiniMap';

interface HomeViewProps {
  settings: AppSettings;
  car: CarModel;
  theme: ColorTheme;
  telemetry: TelemetryState;
  destination: NavDestination;
  track: MusicTrack;
  isPlaying: boolean;
  btActive?: boolean;
  sourceType?: 'carplay' | 'bluetooth' | 'media' | 'none';
  btDeviceName?: string;
  progressSec: number;
  volume: number;
  onTogglePlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onVolumeChange: (v: number) => void;
  onSeek: (sec: number) => void;
  onNavigate: (screen: ScreenId) => void;
  onOpenWidgetsWithSlot: (slotIndex: number) => void;
  onToggleHeadlights: () => void;
  onOpenGoogleMaps: () => void;
  onCycleTheme: () => void;
}

function getMetricIcon(id: WidgetMetricId) {
  switch (id) {
    case 'rpm':
    case 'speed':
    case 'speedGps':
      return Gauge;
    case 'coolant':
    case 'outsideTemp':
    case 'intakeAir':
    case 'oilTemp':
      return Thermometer;
    case 'battery':
      return BatteryCharging;
    case 'fuel':
      return Droplets;
    case 'driveTime':
      return Clock;
    case 'date':
      return Calendar;
    case 'engineLoad':
    case 'throttle':
      return Flame;
    case 'boost':
      return Wind;
    case 'airFuel':
    case 'timing':
      return Zap;
    default:
      return Gauge;
  }
}

export function formatWidgetDisplay(
  id: WidgetMetricId,
  telemetry: TelemetryState,
  settings: AppSettings
): { value: string; label: string } {
  const def = METRIC_DEFINITIONS.find((m) => m.id === id);
  const label = def?.shortLabel ?? id.toUpperCase();
  const tempUnit = settings.unitsTemp === 'f' ? '°F' : '°C';
  const speedUnit = settings.unitsSpeed === 'mph' ? 'mph' : 'km/h';

  switch (id) {
    case 'rpm':
      return { value: `${Math.round(telemetry.rpm)}`, label: 'RPM' };
    case 'speed':
    case 'speedGps':
      return {
        value: `${formatSpeed(telemetry.speed, settings.unitsSpeed)} ${speedUnit}`,
        label: id === 'speedGps' ? 'GPS SPEED' : 'SPEED',
      };
    case 'coolant':
      return {
        value: `${formatTemp(telemetry.coolant, settings.unitsTemp)}${tempUnit}`,
        label: 'COOLANT',
      };
    case 'outsideTemp':
      return {
        value: `${formatTemp(telemetry.outsideTemp, settings.unitsTemp)}${tempUnit}`,
        label: 'OUTSIDE',
      };
    case 'battery':
      return { value: `${telemetry.battery.toFixed(1)} V`, label: 'BATTERY' };
    case 'fuel':
      return { value: `${Math.round(telemetry.fuel)}%`, label: 'FUEL' };
    case 'intakeAir':
      return {
        value: `${formatTemp(telemetry.intakeAir, settings.unitsTemp)}${tempUnit}`,
        label: 'INTAKE AIR',
      };
    case 'engineLoad':
      return { value: `${Math.round(telemetry.engineLoad)}%`, label: 'ENGINE LOAD' };
    case 'throttle':
      return { value: `${Math.round(telemetry.throttle)}%`, label: 'THROTTLE' };
    case 'oilTemp':
      return {
        value: `${formatTemp(telemetry.oilTemp, settings.unitsTemp)}${tempUnit}`,
        label: 'OIL TEMP',
      };
    case 'boost':
      return { value: `${telemetry.boost.toFixed(2)} bar`, label: 'BOOST' };
    case 'airFuel':
      return { value: `${telemetry.airFuel.toFixed(1)} :1`, label: 'AIR-FUEL' };
    case 'timing':
      return { value: `${Math.round(telemetry.timing)}°`, label: 'TIMING' };
    case 'driveTime':
      return { value: formatDriveMinutes(telemetry.driveSeconds), label: 'DRIVE TIME' };
    case 'date': {
      const d = new Date();
      const wd = d.toLocaleDateString('en-US', { weekday: 'short' });
      const day = d.getDate();
      const mo = d.toLocaleDateString('en-US', { month: 'long' });
      return { value: `${wd} ${day}`, label: mo.toUpperCase() };
    }
    default:
      return { value: '--', label };
  }
}

export const HomeView: React.FC<HomeViewProps> = ({
  settings,
  car,
  theme,
  telemetry,
  destination,
  track,
  isPlaying,
  btActive = false,
  sourceType = 'none',
  btDeviceName = '',
  progressSec,
  volume,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  onVolumeChange,
  onSeek,
  onNavigate,
  onOpenWidgetsWithSlot,
  onToggleHeadlights,
  onOpenGoogleMaps,
  onCycleTheme,
}) => {
  const holdTimer = useRef<number | null>(null);

  const startHold = (slotIdx: number) => {
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
    holdTimer.current = window.setTimeout(() => {
      onOpenWidgetsWithSlot(slotIdx);
    }, 450);
  };

  const endHold = () => {
    if (holdTimer.current) {
      window.clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
  };

  const pct = track.duration > 0 ? Math.min(100, (progressSec / track.duration) * 100) : 0;

  return (
    <div className="relative flex h-full w-full flex-col md:flex-row gap-2.5 lg:gap-3.5 p-2.5 lg:p-3.5 pb-20 sm:pb-2.5 lg:pb-3.5 overflow-y-auto md:overflow-hidden bg-[#050608]">
      {/* Subtle top-horizon ambient theme rim light */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-[38vh] opacity-60 transition-all duration-500"
        style={{
          background:
            'radial-gradient(58% 72% at 42% 0%, rgba(var(--accent-rgb), 0.14) 0%, rgba(5,6,8,0) 75%)',
        }}
      />

      {/* Center Main Studio Car Stage + 4 Live Telemetry Tiles */}
      <section className="relative flex flex-1 flex-col justify-between min-w-0 min-h-[360px] md:min-h-0">
        {/* Top Stage Bar: SPORT | Car Kicker & Model Title | Right Quick Controls */}
        <div className="relative z-10 grid grid-cols-[1fr_auto_1fr] items-start gap-2 px-1 pt-0.5">
          <div className="flex items-center justify-start">
            <button
              type="button"
              onClick={() => onNavigate('sport')}
              className="cockpit-panel cockpit-panel-hover flex min-h-[40px] items-center gap-2 rounded-full px-3.5 text-[11px] font-semibold tracking-[0.16em] text-white focus-visible:outline-2 focus-visible:outline-white whitespace-nowrap shrink-0"
            >
              <Gauge
                className="h-3.5 w-3.5"
                style={{
                  color: theme.accent,
                  filter: `drop-shadow(0 0 6px rgba(${theme.accentRgb}, 0.7))`,
                }}
              />
              <span>SPORT</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('car-library')}
            className="group flex flex-col items-center text-center focus-visible:outline-2 focus-visible:outline-white rounded-xl px-2"
            title="Open Car Library"
          >
            <span
              className="text-[10px] lg:text-[11px] font-semibold tracking-[0.34em] uppercase whitespace-nowrap transition-colors"
              style={{ color: `rgba(${theme.accentRgb}, 0.88)` }}
            >
              {car.kicker}
            </span>
            <h1 className="font-display text-2xl md:text-[26px] lg:text-[34px] font-medium tracking-[0.12em] text-white leading-tight drop-shadow-[0_2px_18px_rgba(255,255,255,0.16)] group-hover:opacity-85 transition-opacity">
              {car.displayTitle}
            </h1>
          </button>

          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={onCycleTheme}
              title={`Theme: ${theme.name} — tap to switch`}
              aria-label={`Switch theme (current: ${theme.name})`}
              className="cockpit-panel cockpit-panel-hover flex h-[40px] w-[40px] items-center justify-center rounded-full text-white focus-visible:outline-2 focus-visible:outline-white shrink-0"
            >
              <Palette
                className="h-4 w-4"
                style={{
                  color: theme.accent,
                  filter: `drop-shadow(0 0 6px rgba(${theme.accentRgb}, 0.75))`,
                }}
              />
            </button>
            <button
              type="button"
              onClick={onToggleHeadlights}
              title="Toggle headlights"
              className={`hidden xl:flex min-h-[40px] items-center rounded-full border px-3 text-[10px] font-semibold tracking-[0.14em] transition-all whitespace-nowrap ${
                settings.headlightsOn
                  ? 'border-amber-200/50 bg-amber-100/15 text-amber-100 shadow-[0_0_16px_rgba(254,243,199,0.2)]'
                  : 'cockpit-panel cockpit-panel-hover text-zinc-300'
              }`}
            >
              LIGHTS {settings.headlightsOn ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('engine')}
              className="cockpit-panel cockpit-panel-hover flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 text-[11px] font-semibold tracking-[0.14em] text-white focus-visible:outline-2 focus-visible:outline-white whitespace-nowrap"
            >
              <Sliders
                className="h-3.5 w-3.5"
                style={{
                  color: theme.accent,
                  filter: `drop-shadow(0 0 6px rgba(${theme.accentRgb}, 0.7))`,
                }}
              />
              <span className="hidden lg:inline">ENGINE</span>
            </button>
          </div>
        </div>

        {/* Focal Anchor: Studio-Lit Car */}
        <div
          className="relative flex flex-1 items-center justify-center min-h-[190px] my-0.5 cursor-pointer"
          onClick={() => onNavigate('car-library')}
          title="Tap car to open Car Library"
        >
          <CarStage
            car={car}
            paintId={settings.paintId}
            rimId={settings.rimId}
            plateStyle={settings.plateStyle}
            plateText={settings.plateText}
            customPhoto={settings.customCarPhoto}
            customHeadlights={settings.customHeadlights}
            headlightsOn={settings.headlightsOn}
            className="max-w-[780px] w-full max-h-[340px] lg:max-h-[440px]"
          />
        </div>

        {/* Bottom 4 Telemetry Tiles — machined obsidian row */}
        <div className="relative z-10 grid grid-cols-2 md:grid-cols-4 gap-2 lg:gap-2.5 pt-0.5">
          {settings.widgets.map((metricId, idx) => {
            const Icon = getMetricIcon(metricId);
            const { value, label } = formatWidgetDisplay(metricId, telemetry, settings);
            return (
              <button
                key={`${metricId}-${idx}`}
                type="button"
                onPointerDown={() => startHold(idx)}
                onPointerUp={endHold}
                onPointerLeave={endHold}
                onClick={() => onOpenWidgetsWithSlot(idx)}
                title="Tap or hold to change this tile"
                className="cockpit-panel cockpit-panel-hover group flex min-h-[60px] lg:min-h-[66px] items-center gap-2.5 lg:gap-3 rounded-2xl px-3 lg:px-3.5 py-2.5 text-left active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-white"
              >
                <span
                  className="flex h-8 w-8 lg:h-9 lg:w-9 shrink-0 items-center justify-center rounded-xl border transition-shadow"
                  style={{
                    color: theme.accent,
                    backgroundColor: `rgba(${theme.accentRgb}, 0.12)`,
                    borderColor: `rgba(${theme.accentRgb}, 0.25)`,
                    boxShadow: `0 0 14px rgba(${theme.accentRgb}, 0.14)`,
                  }}
                >
                  <Icon className="h-4 w-4 lg:h-4.5 lg:w-4.5" />
                </span>
                <span className="flex flex-col min-w-0">
                  <span className="font-display text-[17px] lg:text-[20px] font-medium leading-tight text-white tabular-nums truncate">
                    {value}
                  </span>
                  <span className="text-[9.5px] lg:text-[10.5px] font-semibold tracking-[0.16em] text-zinc-400 uppercase truncate">
                    {label}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Right Split Column: Map Card + Music Player Card */}
      <aside className="relative z-10 flex w-full md:w-[270px] lg:w-[320px] xl:w-[356px] shrink-0 flex-col gap-2.5 lg:gap-3.5">
        {/* Top Map Card — launches Google Maps directly on tap */}
        <button
          type="button"
          onClick={onOpenGoogleMaps}
          aria-label="Open Google Maps"
          className="cockpit-panel cockpit-panel-hover group relative flex flex-1 min-h-[175px] md:min-h-0 flex-col overflow-hidden rounded-2xl lg:rounded-3xl text-left focus-visible:outline-2 focus-visible:outline-white"
        >
          <div className="relative flex-1 w-full overflow-hidden">
            <MiniMap destination={destination} accent={theme.accent} compact />
            <div className="absolute left-2.5 top-2.5 flex items-center gap-2 rounded-xl bg-[#07090d]/90 px-3 py-2 backdrop-blur-md border border-white/[0.1] shadow-[0_8px_24px_rgba(0,0,0,0.55)]">
              <Compass
                className="h-4 w-4 shrink-0"
                style={{
                  color: theme.accent,
                  filter: `drop-shadow(0 0 6px rgba(${theme.accentRgb}, 0.7))`,
                }}
              />
              <div className="flex flex-col leading-tight">
                <span className="text-[10px] text-zinc-400">Tap to open</span>
                <span className="text-xs lg:text-[13px] font-semibold text-white">
                  Google Maps
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-white/[0.07] bg-[#0a0d12]/95 px-3.5 py-2.5">
            <span className="flex items-center gap-2 text-[11px] lg:text-xs font-medium text-zinc-200">
              <Compass className="h-3.5 w-3.5 text-zinc-400" />
              Location · Google Maps
            </span>
            <span className="font-mono-num text-[11px] text-zinc-400">
              Open
            </span>
          </div>
        </button>

        {/* Bottom Music Player Card */}
        <div className="cockpit-panel flex flex-col justify-between gap-3 rounded-2xl lg:rounded-3xl p-3.5 lg:p-4">
          <button
            type="button"
            onClick={() => onNavigate('music')}
            className="flex items-center gap-3 rounded-xl text-left transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-white"
          >
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
              style={{
                backgroundColor:
                  sourceType === 'carplay'
                    ? 'rgba(16, 185, 129, 0.16)'
                    : btActive
                    ? 'rgba(56, 189, 248, 0.16)'
                    : `rgba(${theme.accentRgb}, 0.16)`,
                borderColor:
                  sourceType === 'carplay'
                    ? 'rgba(16, 185, 129, 0.35)'
                    : btActive
                    ? 'rgba(56, 189, 248, 0.35)'
                    : `rgba(${theme.accentRgb}, 0.28)`,
                color:
                  sourceType === 'carplay'
                    ? '#34d399'
                    : btActive
                    ? '#38bdf8'
                    : theme.accent,
                boxShadow:
                  sourceType === 'carplay'
                    ? '0 0 18px rgba(16, 185, 129, 0.26)'
                    : btActive
                    ? '0 0 18px rgba(56, 189, 248, 0.24)'
                    : `0 0 18px rgba(${theme.accentRgb}, 0.2)`,
              }}
            >
              {sourceType === 'carplay' ? (
                <Smartphone className="h-5 w-5" />
              ) : btActive ? (
                <Bluetooth className="h-5 w-5" />
              ) : (
                <Music className="h-5 w-5" />
              )}
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="font-display text-sm lg:text-[15px] font-semibold text-white truncate">
                {btActive || isPlaying ? track.title : 'Nothing playing'}
              </span>
              <span className="text-[11px] text-zinc-400 truncate">
                {sourceType === 'carplay'
                  ? track.artist || 'CarPlay (DiPlay)'
                  : btActive
                  ? track.artist || (btDeviceName ? `Bluetooth · ${btDeviceName}` : 'Bluetooth Music')
                  : isPlaying
                  ? track.artist
                  : 'Tap to open Music'}
              </span>
            </div>
          </button>

          {/* Thin Track Progress Line */}
          <input
            type="range"
            aria-label="Track progress"
            min={0}
            max={track.duration}
            value={progressSec}
            onChange={(e) => onSeek(Number(e.target.value))}
            className="car-slider w-full"
            style={{
              background: `linear-gradient(to right, ${theme.accent} ${pct}%, rgba(255,255,255,0.14) ${pct}%)`,
              height: 4,
              borderRadius: 999,
            }}
          />

          {/* Transport Controls */}
          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={onPrevTrack}
              aria-label="Previous track"
              className="flex h-11 w-11 items-center justify-center rounded-full text-zinc-200 transition-colors hover:bg-white/[0.08] active:scale-95 focus-visible:outline-2 focus-visible:outline-white"
            >
              <SkipBack className="h-4.5 w-4.5 fill-current" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause music' : 'Play music'}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#08090c] shadow-lg transition-transform hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {isPlaying ? (
                <Pause className="h-5 w-5 fill-current" />
              ) : (
                <Play className="h-5 w-5 fill-current translate-x-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={onNextTrack}
              aria-label="Next track"
              className="flex h-11 w-11 items-center justify-center rounded-full text-zinc-200 transition-colors hover:bg-white/[0.08] active:scale-95 focus-visible:outline-2 focus-visible:outline-white"
            >
              <SkipForward className="h-4.5 w-4.5 fill-current" />
            </button>
          </div>

          {/* Volume Slider with subtle speaker icons */}
          <div className="flex items-center gap-2.5">
            <Volume2 className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
            <input
              type="range"
              aria-label="Music volume"
              min={0}
              max={1}
              step={0.02}
              value={volume}
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              className="car-slider w-full"
              style={{
                background: `linear-gradient(to right, ${theme.accent} ${volume * 100}%, rgba(255,255,255,0.14) ${volume * 100}%)`,
                height: 4,
                borderRadius: 999,
              }}
            />
            <Volume2 className="h-4 w-4 text-zinc-400 shrink-0" />
          </div>
        </div>
      </aside>
    </div>
  );
};
