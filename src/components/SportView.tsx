import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, Flag, RotateCcw, Trophy, X } from 'lucide-react';
import {
  AppSettings,
  CarModel,
  ColorTheme,
  PersonalBests,
  RunResult,
  TelemetryState,
} from '../types';
import { formatSpeed } from '../utils/storage';
import { ArcGauge } from './ArcGauge';

interface SportViewProps {
  car: CarModel;
  theme: ColorTheme;
  settings: AppSettings;
  telemetry: TelemetryState;
  onUpdateBests: (bests: PersonalBests) => void;
  onBack: () => void;
}

type TargetKey = '0-60' | '0-80' | '0-100';

export const SportView: React.FC<SportViewProps> = ({
  car,
  theme,
  settings,
  telemetry,
  onUpdateBests,
  onBack,
}) => {
  const [mode, setMode] = useState<'speed' | 'timer'>('timer');
  const [target, setTarget] = useState<TargetKey>('0-100');
  const [running, setRunning] = useState(false);
  const [simSpeed, setSimSpeed] = useState<number | null>(null);
  const [simRpm, setSimRpm] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState<number>(settings.bests['0-100'] ?? 0);
  const [splits, setSplits] = useState<{ t60: number | null; t80: number | null; t100: number | null }>({
    t60: settings.bests['0-60'],
    t80: settings.bests['0-80'],
    t100: settings.bests['0-100'],
  });
  const [lastResult, setLastResult] = useState<RunResult | null>(null);
  const [showResultCard, setShowResultCard] = useState(false);
  const [newBestFlag, setNewBestFlag] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  const targetSpeedKmh = target === '0-60' ? 60 : target === '0-80' ? 80 : 100;

  const startSimulatedRun = () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    setRunning(true);
    setNewBestFlag(false);
    setShowResultCard(false);
    setElapsed(0);
    setSimSpeed(0);
    setSimRpm(1800);

    const startTs = performance.now();
    // Scale acceleration curve realistically to selected car's 0-100 time
    const ref0100 = car.zeroToHundredRef * (0.94 + Math.random() * 0.12);
    let t60: number | null = null;
    let t80: number | null = null;
    let t100: number | null = null;
    let peakRpm = 0;

    timerRef.current = window.setInterval(() => {
      const sec = (performance.now() - startTs) / 1000;
      // Realistic gear-shifted acceleration curve
      const speedKmh = Math.min(200, Math.pow(sec / ref0100, 0.78) * 100);
      const gearRatio = speedKmh < 48 ? 1 : speedKmh < 88 ? 2 : 3;
      const rpmBase =
        gearRatio === 1
          ? 2400 + (speedKmh / 48) * (car.redlineRpm - 2800)
          : gearRatio === 2
            ? 3800 + ((speedKmh - 48) / 40) * (car.redlineRpm - 4100)
            : 4300 + ((speedKmh - 88) / 55) * (car.redlineRpm - 4600);
      const clampedRpm = Math.min(car.redlineRpm - 150, Math.max(1200, rpmBase));
      peakRpm = Math.max(peakRpm, clampedRpm);

      if (t60 === null && speedKmh >= 60) t60 = Number(sec.toFixed(1));
      if (t80 === null && speedKmh >= 80) t80 = Number(sec.toFixed(1));
      if (t100 === null && speedKmh >= 100) t100 = Number(sec.toFixed(1));

      setElapsed(Number(sec.toFixed(1)));
      setSimSpeed(speedKmh);
      setSimRpm(clampedRpm);
      setSplits({ t60, t80, t100 });

      if (speedKmh >= targetSpeedKmh) {
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setRunning(false);
        const finalSec = Number(sec.toFixed(1));
        const prevBest = settings.bests[target];
        const isBest = prevBest === null || finalSec < prevBest;
        const nextBests: PersonalBests = {
          '0-60': t60 !== null && (settings.bests['0-60'] === null || t60 < settings.bests['0-60']!) ? t60 : settings.bests['0-60'],
          '0-80': t80 !== null && (settings.bests['0-80'] === null || t80 < settings.bests['0-80']!) ? t80 : settings.bests['0-80'],
          '0-100': t100 !== null && (settings.bests['0-100'] === null || t100 < settings.bests['0-100']!) ? t100 : settings.bests['0-100'],
        };
        if (isBest) {
          nextBests[target] = finalSec;
          setNewBestFlag(true);
        }
        onUpdateBests(nextBests);
        setLastResult({
          target,
          elapsed: finalSec,
          t60,
          t80,
          t100,
          peakSpeed: Math.round(speedKmh),
          peakRpm: Math.round(peakRpm),
          isNewBest: isBest,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
      }
    }, 50);
  };

  const displaySpeedKmh = running || simSpeed !== null ? (simSpeed ?? 0) : telemetry.speed;
  const displaySpeed = formatSpeed(displaySpeedKmh, settings.unitsSpeed);
  const displayRpm = running || simRpm !== null ? (simRpm ?? 850) : telemetry.rpm;
  const speedUnit = settings.unitsSpeed === 'mph' ? 'MPH' : 'KM/H';
  const maxGaugeSpeed = settings.unitsSpeed === 'mph' ? Math.round(car.maxSpeed * 0.62) : car.maxSpeed;

  return (
    <div className="flex h-full w-full flex-col justify-between bg-[#08090c] p-4 lg:p-6 pb-20 sm:pb-6 overflow-y-auto">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to dashboard"
            className="flex h-12 w-12 items-center justify-center rounded-full border border-white/[0.12] bg-[#12151b] text-white transition-colors hover:bg-white/15"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <span className="font-display text-lg font-semibold tracking-[0.18em] text-zinc-200 uppercase">
            SPORT
          </span>
        </div>

        {/* SPEED | TIMER Segmented Control */}
        <div className="flex items-center rounded-full border border-white/[0.1] bg-[#12151b] p-1">
          {(['speed', 'timer'] as const).map((tab) => {
            const active = mode === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setMode(tab)}
                className={`min-h-[40px] rounded-full px-6 text-xs font-semibold tracking-[0.14em] uppercase transition-all whitespace-nowrap ${
                  active ? 'bg-white text-[#08090c]' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <span className="hidden md:block text-[11px] font-medium tracking-[0.16em] text-zinc-500 uppercase">
          {settings.obdMode === 'off' ? 'SPEED FROM GPS' : 'SPEED FROM YOUR CAR'}
        </span>
      </div>

      {/* Main Dual Gauge Stage */}
      <div className="my-auto flex flex-col lg:flex-row items-center justify-center gap-4 lg:gap-8 py-4">
        <ArcGauge
          value={displaySpeed}
          max={maxGaugeSpeed}
          unit={speedUnit}
          accent={theme.accent}
          size={typeof window !== 'undefined' && window.innerWidth < 640 ? 250 : 300}
          tickStep={settings.unitsSpeed === 'mph' ? 30 : 40}
        />

        {/* Center Timer Panel (visible in TIMER mode) */}
        {mode === 'timer' && (
          <div className="flex flex-col items-center gap-4 min-w-[260px]">
            {/* Target Selector */}
            <div className="flex items-center rounded-full border border-white/[0.1] bg-[#12151b] p-1">
              {(['0-60', '0-80', '0-100'] as TargetKey[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  disabled={running}
                  onClick={() => {
                    setTarget(t);
                    setNewBestFlag(false);
                    setElapsed(settings.bests[t] ?? 0);
                  }}
                  className={`min-h-[38px] rounded-full px-4 text-xs font-semibold tabular-nums transition-all ${
                    target === t
                      ? 'bg-white/15 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {/* Big Elapsed Readout */}
            <div className="flex flex-col items-center text-center">
              <span className="font-display text-6xl sm:text-7xl font-medium tracking-tight text-white tabular-nums leading-none">
                {elapsed.toFixed(1)}
              </span>
              <span className="mt-1.5 text-[11px] font-medium tracking-[0.24em] text-zinc-400 uppercase">
                SECONDS
              </span>
              {newBestFlag && (
                <span
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold"
                  style={{ color: theme.accent }}
                >
                  <Trophy className="h-3.5 w-3.5" />
                  New best
                </span>
              )}
            </div>

            {/* Splits Row */}
            <div className="flex items-center gap-5 border-t border-white/[0.08] pt-3 text-center">
              <div>
                <div className="font-mono-num text-sm font-semibold text-white">
                  {splits.t60 !== null ? splits.t60.toFixed(1) : '--'}
                </div>
                <div className="text-[10px] tracking-[0.12em] text-zinc-500">0-60</div>
              </div>
              <div>
                <div className="font-mono-num text-sm font-semibold text-white">
                  {splits.t80 !== null ? splits.t80.toFixed(1) : '--'}
                </div>
                <div className="text-[10px] tracking-[0.12em] text-zinc-500">0-80</div>
              </div>
              <div>
                <div className="font-mono-num text-sm font-semibold text-white">
                  {settings.bests[target] !== null ? settings.bests[target]!.toFixed(1) : '--'}
                </div>
                <div className="text-[10px] tracking-[0.12em] text-zinc-500">BEST</div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={startSimulatedRun}
                disabled={running}
                className="flex min-h-[48px] items-center gap-2 rounded-full bg-white px-6 text-xs font-semibold tracking-[0.12em] text-[#08090c] transition-transform hover:scale-[1.03] active:scale-[0.97] disabled:opacity-50 whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{running ? 'RUNNING...' : 'GO AGAIN'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowResultCard(true)}
                className="flex min-h-[48px] items-center gap-2 rounded-full border border-white/[0.14] bg-[#14171f] px-6 text-xs font-semibold tracking-[0.12em] text-white transition-colors hover:bg-white/15 whitespace-nowrap"
              >
                <Flag className="h-4 w-4" style={{ color: theme.accent }} />
                <span>RESULT</span>
              </button>
            </div>
          </div>
        )}

        <ArcGauge
          value={displayRpm}
          max={Math.ceil(car.redlineRpm / 1000) * 1000}
          unit="RPM"
          label="× 1000"
          accent={theme.accent}
          size={typeof window !== 'undefined' && window.innerWidth < 640 ? 250 : 300}
          tickStep={1000}
          tickDivisor={1000}
          warnThreshold={car.redlineRpm - 600}
        />
      </div>

      {/* Bottom Safety Note */}
      <p className="text-center text-xs text-zinc-500">
        Timer for a track or closed road only. Keep your eyes on the road.
      </p>

      {/* Result Summary Modal */}
      {showResultCard && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setShowResultCard(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-white/[0.12] bg-[#0e1016] p-6 shadow-2xl animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] font-medium tracking-[0.22em] text-zinc-400 uppercase">
                  {car.brand} {car.model}
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-white">
                  {target} Run Summary
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowResultCard(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.06] text-zinc-300 hover:bg-white/15"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="my-6 flex flex-col items-center rounded-2xl border border-white/[0.08] bg-[#14171f] py-6">
              <span
                className="font-display text-6xl font-medium tabular-nums"
                style={{ color: theme.accent }}
              >
                {(lastResult?.elapsed ?? settings.bests[target] ?? 0).toFixed(1)}
              </span>
              <span className="mt-1 text-xs tracking-[0.22em] text-zinc-400 uppercase">
                Seconds · {target} km/h
              </span>
              {(lastResult?.isNewBest ?? false) && (
                <span className="mt-2 text-xs font-semibold text-emerald-400">
                  Personal Best Set
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl bg-[#14171f] p-3">
                <div className="font-mono-num text-lg font-semibold text-white">
                  {settings.bests['0-60'] !== null ? `${settings.bests['0-60']!.toFixed(1)}s` : '--'}
                </div>
                <div className="text-[10px] tracking-[0.12em] text-zinc-500 uppercase">Best 0-60</div>
              </div>
              <div className="rounded-2xl bg-[#14171f] p-3">
                <div className="font-mono-num text-lg font-semibold text-white">
                  {settings.bests['0-80'] !== null ? `${settings.bests['0-80']!.toFixed(1)}s` : '--'}
                </div>
                <div className="text-[10px] tracking-[0.12em] text-zinc-500 uppercase">Best 0-80</div>
              </div>
              <div className="rounded-2xl bg-[#14171f] p-3">
                <div className="font-mono-num text-lg font-semibold text-white">
                  {settings.bests['0-100'] !== null ? `${settings.bests['0-100']!.toFixed(1)}s` : '--'}
                </div>
                <div className="text-[10px] tracking-[0.12em] text-zinc-500 uppercase">Best 0-100</div>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowResultCard(false)}
                className="min-h-[46px] rounded-full border border-white/[0.14] px-6 text-xs font-semibold tracking-[0.1em] text-white hover:bg-white/10"
              >
                CLOSE
              </button>
              <button
                type="button"
                onClick={startSimulatedRun}
                className="min-h-[46px] rounded-full bg-white px-6 text-xs font-semibold tracking-[0.1em] text-[#08090c] hover:opacity-90"
              >
                RUN AGAIN
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
