import React, { useEffect, useState } from 'react';
import { AppSettings, CarModel, ColorTheme, TelemetryState } from '../types';
import { CarStage } from './CarStage';

interface WelcomeOverlayProps {
  settings: AppSettings;
  car: CarModel;
  theme: ColorTheme;
  onFinish: () => void;
}

export const WelcomeOverlay: React.FC<WelcomeOverlayProps> = ({
  settings,
  car,
  theme,
  onFinish,
}) => {
  const [stage, setStage] = useState<'badge' | 'car'>('badge');

  useEffect(() => {
    const t1 = window.setTimeout(() => setStage('car'), 1000);
    const t2 = window.setTimeout(() => onFinish(), 4800);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [onFinish]);

  const badgeLabel =
    settings.badgeStyle === 'initial'
      ? (settings.driverName || 'D').charAt(0).toUpperCase()
      : settings.badgeStyle;

  return (
    <div
      onClick={onFinish}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#050608] p-6 cursor-pointer overflow-hidden"
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(55% 45% at 50% 50%, rgba(var(--accent-rgb), 0.14) 0%, transparent 72%)',
        }}
      />
      {stage === 'badge' ? (
        <div className="relative z-10 flex flex-col items-center gap-6 animate-fade-in">
          <div
            className="flex h-28 w-28 items-center justify-center rounded-full border border-white/25 bg-gradient-to-b from-zinc-700/40 via-zinc-900 to-black"
            style={{ boxShadow: `0 0 65px rgba(${theme.accentRgb}, 0.25)` }}
          >
            <span className="font-display text-3xl font-semibold tracking-[0.14em] text-zinc-100 uppercase">
              {badgeLabel.length > 1 ? badgeLabel.slice(0, 1) : badgeLabel}
            </span>
          </div>
          {badgeLabel.length > 1 && (
            <span className="font-display text-sm tracking-[0.38em] text-zinc-300 uppercase">
              {badgeLabel}
            </span>
          )}
          <div
            className="h-[2px] w-72 sm:w-96 origin-center animate-beam-expand"
            style={{
              background: `linear-gradient(to right, transparent, ${theme.accent}, #ffffff, ${theme.accent}, transparent)`,
            }}
          />
        </div>
      ) : (
        <div className="relative z-10 flex w-full max-w-5xl flex-col items-center animate-welcome-rise">
          <CarStage
            car={car}
            paintId={settings.paintId}
            rimId={settings.rimId}
            plateStyle={settings.plateStyle}
            plateText={settings.plateText}
            customPhoto={settings.customCarPhoto}
            customHeadlights={settings.customHeadlights}
            headlightsOn
            className="max-h-[62vh]"
          />
          <p className="mt-2 font-display text-2xl sm:text-4xl font-normal tracking-wide text-white text-center">
            Welcome back, {settings.driverName || 'Driver'}
          </p>
          <p className="mt-2 text-[11px] font-medium tracking-[0.26em] text-zinc-400 uppercase text-center">
            {car.brand} {car.model} · Tap anywhere to enter
          </p>
        </div>
      )}
    </div>
  );
};

interface GoodbyeOverlayProps {
  settings: AppSettings;
  car: CarModel;
  telemetry: TelemetryState;
  onWake: () => void;
}

export const GoodbyeOverlay: React.FC<GoodbyeOverlayProps> = ({
  settings,
  car,
  telemetry,
  onWake,
}) => {
  const [faded, setFaded] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setFaded(true), 2400);
    return () => window.clearTimeout(t);
  }, []);

  const driveMins = Math.max(1, Math.round(telemetry.driveSeconds / 60));
  const distKm = Math.max(0.4, telemetry.distanceKm).toFixed(1);

  return (
    <div
      onClick={onWake}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#030406] p-6 cursor-pointer overflow-hidden"
    >
      <div
        className={`flex w-full max-w-2xl flex-col items-center transition-opacity duration-1000 ${
          faded ? 'opacity-10' : 'opacity-100'
        }`}
      >
        <CarStage
          car={car}
          paintId={settings.paintId}
          rimId={settings.rimId}
          plateStyle={settings.plateStyle}
          plateText={settings.plateText}
          customPhoto={settings.customCarPhoto}
          customHeadlights={settings.customHeadlights}
          headlightsOn
          blinking
          className="max-h-[360px]"
        />
        <p className="mt-3 font-display text-2xl sm:text-3xl font-normal text-zinc-100">
          Goodbye, {settings.driverName || 'Driver'}
        </p>
        <p className="mt-1.5 font-mono-num text-[11px] tracking-[0.22em] text-zinc-400 uppercase">
          TODAY&apos;S DRIVE · {driveMins} MIN · {distKm} KM
        </p>
      </div>

      {faded && (
        <button
          type="button"
          onClick={onWake}
          className="absolute bottom-12 rounded-full border border-white/15 bg-white/[0.06] px-6 py-3 text-xs font-medium tracking-[0.18em] text-zinc-300 uppercase hover:bg-white/15 transition-colors"
        >
          Tap to start
        </button>
      )}
    </div>
  );
};
