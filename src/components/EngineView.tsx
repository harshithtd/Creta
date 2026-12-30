import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  Info,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { FAULT_CODE_LIBRARY, METRIC_DEFINITIONS } from '../data/catalog';
import {
  AppSettings,
  CarModel,
  ColorTheme,
  FaultCode,
  TelemetryState,
  WarningRule,
  WidgetMetricId,
} from '../types';
import { formatTemp } from '../utils/storage';
import { ArcGauge } from './ArcGauge';

interface EngineViewProps {
  car: CarModel;
  theme: ColorTheme;
  settings: AppSettings;
  telemetry: TelemetryState;
  peaks: Record<string, number>;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onBack: () => void;
}

type EngineTab = 'gauges' | 'codes' | 'warnings';

interface GaugeCardItem {
  key: string;
  label: string;
  value: string;
  pct: number;
  maxText: string;
  explainId?: WidgetMetricId;
  customExplain?: { title: string; body: string; normal: string };
}

export const EngineView: React.FC<EngineViewProps> = ({
  car,
  theme,
  settings,
  telemetry,
  peaks,
  onUpdateSettings,
  onBack,
}) => {
  const [tab, setTab] = useState<EngineTab>('gauges');
  const [selectedExplain, setSelectedExplain] = useState<{
    title: string;
    body: string;
    normal: string;
  } | null>(null);
  const [activeCodes, setActiveCodes] = useState<FaultCode[]>([FAULT_CODE_LIBRARY[1]]);
  const [scanning, setScanning] = useState(false);

  const shiftSegments = 20;
  const activeSegments = Math.round((telemetry.rpm / car.redlineRpm) * shiftSegments);

  const tempUnit = settings.unitsTemp === 'f' ? '°F' : '°C';

  const cards = useMemo<GaugeCardItem[]>(() => {
    const cVal = formatTemp(telemetry.coolant, settings.unitsTemp);
    const cMax = formatTemp(peaks.coolant ?? telemetry.coolant, settings.unitsTemp);
    const iVal = formatTemp(telemetry.intakeAir, settings.unitsTemp);
    const iMax = formatTemp(peaks.intakeAir ?? telemetry.intakeAir, settings.unitsTemp);

    return [
      {
        key: 'coolant',
        label: 'COOLANT',
        value: `${cVal}`,
        pct: Math.min(100, Math.max(0, (telemetry.coolant / 120) * 100)),
        maxText: `MAX ${cMax}${tempUnit}`,
        explainId: 'coolant',
      },
      {
        key: 'battery',
        label: 'BATTERY',
        value: telemetry.battery.toFixed(1),
        pct: Math.min(100, Math.max(0, ((telemetry.battery - 10.5) / 5) * 100)),
        maxText: `V`,
        explainId: 'battery',
      },
      {
        key: 'airFuel',
        label: 'AIR-FUEL',
        value: telemetry.airFuel.toFixed(1),
        pct: Math.min(100, Math.max(0, ((telemetry.airFuel - 10) / 8) * 100)),
        maxText: `:1`,
        explainId: 'airFuel',
      },
      {
        key: 'fuelTrim',
        label: 'FUEL TRIM',
        value: `${telemetry.fuelTrim >= 0 ? '+' : ''}${Math.round(telemetry.fuelTrim)}%`,
        pct: Math.min(100, Math.max(0, 50 + telemetry.fuelTrim * 2)),
        maxText: `SHORT`,
        customExplain: {
          title: 'Short-Term Fuel Trim',
          body: 'Live correction the engine computer adds or removes from fuel delivery to keep combustion near the ideal air-fuel ratio.',
          normal: '-10% to +10%',
        },
      },
      {
        key: 'learnedTrim',
        label: 'LEARNED TRIM',
        value: `${telemetry.learnedTrim >= 0 ? '+' : ''}${Math.round(telemetry.learnedTrim)}%`,
        pct: Math.min(100, Math.max(0, 50 + telemetry.learnedTrim * 2)),
        maxText: `LONG`,
        customExplain: {
          title: 'Long-Term Fuel Trim',
          body: 'Stored fuel adjustment learned over many drives. Values drifting steadily past +15% can indicate a vacuum leak or dirty sensor.',
          normal: '-10% to +10%',
        },
      },
      {
        key: 'timing',
        label: 'TIMING',
        value: `${Math.round(telemetry.timing)}°`,
        pct: Math.min(100, Math.max(0, (telemetry.timing / 45) * 100)),
        maxText: `MAX ${Math.round(peaks.timing ?? telemetry.timing)}°`,
        explainId: 'timing',
      },
      {
        key: 'boost',
        label: 'BOOST',
        value: telemetry.boost.toFixed(2),
        pct: Math.min(100, Math.max(0, (telemetry.boost / 1.5) * 100)),
        maxText: `bar`,
        explainId: 'boost',
      },
      {
        key: 'engineLoad',
        label: 'ENGINE LOAD',
        value: `${Math.round(telemetry.engineLoad)}%`,
        pct: telemetry.engineLoad,
        maxText: `MAX ${Math.round(peaks.engineLoad ?? telemetry.engineLoad)}%`,
        explainId: 'engineLoad',
      },
      {
        key: 'throttle',
        label: 'THROTTLE',
        value: `${Math.round(telemetry.throttle)}%`,
        pct: telemetry.throttle,
        maxText: `MAX ${Math.round(peaks.throttle ?? telemetry.throttle)}%`,
        explainId: 'throttle',
      },
      {
        key: 'intakePressure',
        label: 'INTAKE',
        value: `${Math.round(telemetry.intakePressure)}`,
        pct: Math.min(100, (telemetry.intakePressure / 120) * 100),
        maxText: `kPa`,
        customExplain: {
          title: 'Intake Manifold Pressure',
          body: 'Air pressure inside the intake manifold. Low at idle (25–35 kPa) and rises near atmospheric (~100 kPa) under full throttle.',
          normal: '25–102 kPa',
        },
      },
      {
        key: 'airflow',
        label: 'AIRFLOW',
        value: `${Math.round(telemetry.airflow)}`,
        pct: Math.min(100, (telemetry.airflow / 140) * 100),
        maxText: `g/s`,
        customExplain: {
          title: 'Mass Airflow (MAF)',
          body: 'Grams per second of air entering the engine. Scales smoothly with RPM and throttle position.',
          normal: '2–120 g/s',
        },
      },
      {
        key: 'intakeAir',
        label: 'INTAKE AIR',
        value: `${iVal}°`,
        pct: Math.min(100, Math.max(0, (telemetry.intakeAir / 70) * 100)),
        maxText: `MAX ${iMax}${tempUnit}`,
        explainId: 'intakeAir',
      },
    ];
  }, [telemetry, peaks, settings.unitsTemp, tempUnit]);

  const handleScanCodes = () => {
    setScanning(true);
    window.setTimeout(() => {
      const nextCount = Math.random() > 0.35 ? 2 : 1;
      const shuffled = [...FAULT_CODE_LIBRARY].sort(() => Math.random() - 0.5);
      setActiveCodes(shuffled.slice(0, nextCount));
      setScanning(false);
    }, 900);
  };

  const toggleWarning = (id: string) => {
    const next = settings.warnings.map((w) =>
      w.id === id ? { ...w, enabled: !w.enabled } : w
    );
    onUpdateSettings({ warnings: next });
  };

  const updateWarningThreshold = (id: string, threshold: number) => {
    const next = settings.warnings.map((w) =>
      w.id === id ? { ...w, threshold } : w
    );
    onUpdateSettings({ warnings: next });
  };

  const isRuleTriggered = (w: WarningRule): boolean => {
    if (!w.enabled) return false;
    const val = telemetry[w.metric];
    return w.direction === 'above' ? val >= w.threshold : val <= w.threshold;
  };

  return (
    <div className="flex h-full w-full flex-col bg-[#08090c] pb-20 sm:pb-4 overflow-hidden">
      {/* Top Horizontal Multi-Segment Shift Light Bar */}
      <div className="grid grid-cols-[repeat(20,minmax(0,1fr))] gap-1 px-4 pt-2.5 pb-1 shrink-0">
        {Array.from({ length: shiftSegments }).map((_, i) => {
          const lit = i < activeSegments;
          const color =
            i < 9 ? '#22c55e' : i < 14 ? '#eab308' : i < 17 ? '#f97316' : '#ef4444';
          return (
            <div
              key={i}
              className="h-1.5 rounded-full transition-opacity duration-100"
              style={{
                backgroundColor: lit ? color : 'rgba(255,255,255,0.08)',
                boxShadow: lit ? `0 0 8px ${color}80` : 'none',
              }}
            />
          );
        })}
      </div>

      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 lg:px-6 py-3 shrink-0">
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
            ENGINE
          </span>
        </div>

        {/* GAUGES | CHECK ENGINE | WARNINGS Tabs */}
        <div className="flex items-center rounded-full border border-white/[0.1] bg-[#12151b] p-1">
          {(
            [
              { id: 'gauges', label: 'GAUGES' },
              { id: 'codes', label: 'CHECK ENGINE' },
              { id: 'warnings', label: 'WARNINGS' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[40px] rounded-full px-4 sm:px-5 text-[11px] font-semibold tracking-[0.12em] transition-all whitespace-nowrap ${
                tab === t.id ? 'bg-white text-[#08090c]' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <span className="hidden lg:block text-[11px] font-medium tracking-[0.16em] text-zinc-500 uppercase">
          {settings.obdMode === 'demo' ? 'DEMO OBD ADAPTER' : 'LIVE FROM YOUR CAR'}
        </span>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto dark-scroll px-4 lg:px-6 pb-4">
        {tab === 'gauges' && (
          <div className="flex h-full flex-col lg:flex-row items-center gap-6 py-2">
            {/* Left RPM Tachometer */}
            <div className="flex shrink-0 flex-col items-center justify-center">
              <ArcGauge
                value={telemetry.rpm}
                max={Math.ceil(car.redlineRpm / 1000) * 1000}
                unit="RPM"
                label="× 1000"
                accent={theme.accent}
                size={typeof window !== 'undefined' && window.innerWidth < 640 ? 250 : 290}
                tickStep={1000}
                tickDivisor={1000}
                warnThreshold={car.redlineRpm - 600}
              />
            </div>

            {/* Right 4x3 Grid of Live Readings */}
            <div className="flex-1 w-full">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 lg:gap-3">
                {cards.map((card) => (
                  <button
                    key={card.key}
                    type="button"
                    onClick={() => {
                      if (card.customExplain) {
                        setSelectedExplain(card.customExplain);
                      } else if (card.explainId) {
                        const def = METRIC_DEFINITIONS.find((m) => m.id === card.explainId);
                        if (def) {
                          setSelectedExplain({
                            title: def.label,
                            body: def.explanation,
                            normal: def.normalRange,
                          });
                        }
                      }
                    }}
                    className="flex flex-col justify-between gap-2 rounded-2xl border border-white/[0.08] bg-[#11141a] p-3.5 text-left transition-all hover:border-white/20 hover:bg-[#171b24] active:scale-[0.985]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold tracking-[0.14em] text-zinc-400 uppercase truncate">
                        {card.label}
                      </span>
                      <span className="font-mono-num text-[10px] text-zinc-500 whitespace-nowrap">
                        {card.maxText}
                      </span>
                    </div>
                    <div className="font-display text-2xl lg:text-[26px] font-medium leading-none text-white tabular-nums">
                      {card.value}
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                      <div
                        className="h-full rounded-full transition-all duration-200"
                        style={{
                          width: `${card.pct}%`,
                          backgroundColor:
                            card.key === 'learnedTrim' || card.key === 'fuelTrim'
                              ? '#f59e0b'
                              : theme.accent,
                        }}
                      />
                    </div>
                  </button>
                ))}
              </div>
              <p className="mt-3 text-center text-xs text-zinc-500">
                Tap a reading to see what it means.
              </p>
            </div>
          </div>
        )}

        {tab === 'codes' && (
          <div className="mx-auto flex max-w-4xl flex-col gap-4 py-2">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#11141a] p-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  {activeCodes.length === 0
                    ? 'No fault codes found'
                    : `${activeCodes.length} stored fault code${activeCodes.length > 1 ? 's' : ''}`}
                </h2>
                <p className="text-xs text-zinc-400">
                  Clear codes only while parked. Always trust the car's own warning lights first.
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleScanCodes}
                  disabled={scanning}
                  className="flex min-h-[44px] items-center gap-2 rounded-full bg-white px-5 text-xs font-semibold tracking-[0.08em] text-[#08090c] hover:opacity-90 disabled:opacity-60"
                >
                  <RefreshCw className={`h-4 w-4 ${scanning ? 'animate-spin' : ''}`} />
                  <span>{scanning ? 'SCANNING...' : 'SCAN CODES'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveCodes([])}
                  disabled={activeCodes.length === 0}
                  className="flex min-h-[44px] items-center gap-2 rounded-full border border-white/[0.14] px-5 text-xs font-semibold tracking-[0.08em] text-zinc-200 hover:bg-white/10 disabled:opacity-40"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>CLEAR CODES</span>
                </button>
              </div>
            </div>

            {activeCodes.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-3xl border border-white/[0.08] bg-[#11141a] py-14 text-center">
                <CheckCircle2 className="h-12 w-12 text-emerald-400" />
                <p className="font-display text-xl font-medium text-white">Engine looks clear</p>
                <p className="text-sm text-zinc-400 max-w-md">
                  No active diagnostic trouble codes detected. Tap Scan Codes anytime to re-check.
                </p>
              </div>
            ) : (
              <div className="grid gap-3">
                {activeCodes.map((fc) => (
                  <div
                    key={fc.code}
                    className="flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-[#11141a] p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span className="font-mono-num text-lg font-bold text-white">{fc.code}</span>
                        <span className="font-display text-base font-semibold text-zinc-100">
                          {fc.title}
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                          fc.severity === 'critical'
                            ? 'text-red-400'
                            : fc.severity === 'caution'
                              ? 'text-amber-400'
                              : 'text-sky-400'
                        }`}
                      >
                        {fc.severity === 'critical' ? (
                          <ShieldAlert className="h-4 w-4" />
                        ) : fc.severity === 'caution' ? (
                          <AlertTriangle className="h-4 w-4" />
                        ) : (
                          <Info className="h-4 w-4" />
                        )}
                        {fc.severity === 'critical'
                          ? 'Inspect soon'
                          : fc.severity === 'caution'
                            ? 'Caution'
                            : 'Advisory'}
                      </span>
                    </div>
                    <p className="text-sm text-zinc-300 leading-relaxed">{fc.summary}</p>
                    <div className="grid sm:grid-cols-2 gap-3 pt-1 text-xs">
                      <div className="rounded-xl bg-white/[0.03] p-3">
                        <div className="font-semibold text-zinc-200 mb-1">Likely causes</div>
                        <ul className="space-y-1 text-zinc-400 list-disc list-inside">
                          {fc.causes.map((c) => (
                            <li key={c}>{c}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded-xl bg-white/[0.03] p-3">
                        <div className="font-semibold text-zinc-200 mb-1">Recommended action</div>
                        <p className="text-zinc-400 leading-relaxed">{fc.action}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'warnings' && (
          <div className="mx-auto flex max-w-3xl flex-col gap-3 py-2">
            <div className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#11141a] p-4">
              <div>
                <h2 className="font-display text-base font-semibold text-white">Alert chime</h2>
                <p className="text-xs text-zinc-400">
                  Play a gentle tone if any active threshold is crossed while driving.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onUpdateSettings({ warningChime: !settings.warningChime })}
                className={`flex min-h-[44px] items-center gap-2 rounded-full border px-5 text-xs font-semibold transition-colors ${
                  settings.warningChime
                    ? 'border-white/25 bg-white text-[#08090c]'
                    : 'border-white/[0.12] bg-white/[0.04] text-zinc-300'
                }`}
              >
                {settings.warningChime ? (
                  <Volume2 className="h-4 w-4" />
                ) : (
                  <VolumeX className="h-4 w-4" />
                )}
                <span>{settings.warningChime ? 'ON' : 'OFF'}</span>
              </button>
            </div>

            {settings.warnings.map((rule) => {
              const triggered = isRuleTriggered(rule);
              const current = telemetry[rule.metric];
              return (
                <div
                  key={rule.id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border p-4 transition-colors ${
                    triggered
                      ? 'border-red-500/45 bg-red-950/25'
                      : 'border-white/[0.08] bg-[#11141a]'
                  }`}
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2.5">
                      <span className="font-display text-base font-semibold text-white">
                        {rule.label}
                      </span>
                      {triggered && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-400">
                          <AlertTriangle className="h-3.5 w-3.5" /> Active
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-zinc-400 font-mono-num">
                      Current: {rule.metric === 'battery' ? current.toFixed(1) : Math.round(current)}{' '}
                      {rule.unit} · Alert {rule.direction} {rule.threshold} {rule.unit}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center rounded-full border border-white/[0.1] bg-[#0b0d12]">
                      <button
                        type="button"
                        onClick={() =>
                          updateWarningThreshold(
                            rule.id,
                            Number(
                              (
                                rule.threshold -
                                (rule.metric === 'battery' ? 0.2 : rule.metric === 'rpm' ? 200 : 2)
                              ).toFixed(1)
                            )
                          )
                        }
                        className="flex h-10 w-10 items-center justify-center text-lg text-zinc-200 hover:bg-white/10 rounded-l-full"
                      >
                        −
                      </button>
                      <span className="font-mono-num px-3 text-xs font-semibold text-white">
                        {rule.threshold} {rule.unit}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateWarningThreshold(
                            rule.id,
                            Number(
                              (
                                rule.threshold +
                                (rule.metric === 'battery' ? 0.2 : rule.metric === 'rpm' ? 200 : 2)
                              ).toFixed(1)
                            )
                          )
                        }
                        className="flex h-10 w-10 items-center justify-center text-lg text-zinc-200 hover:bg-white/10 rounded-r-full"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleWarning(rule.id)}
                      className={`min-h-[40px] rounded-full px-4 text-xs font-semibold transition-colors ${
                        rule.enabled
                          ? 'text-[#08090c]'
                          : 'bg-white/[0.06] text-zinc-400 hover:text-white'
                      }`}
                      style={rule.enabled ? { backgroundColor: theme.accent } : undefined}
                    >
                      {rule.enabled ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Plain-Language Explanation Modal */}
      {selectedExplain && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setSelectedExplain(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-white/[0.12] bg-[#11141a] p-6 shadow-2xl animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-display text-xl font-semibold text-white">
                {selectedExplain.title}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedExplain(null)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.08] text-zinc-200"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
            <p className="mt-3 text-sm text-zinc-300 leading-relaxed">{selectedExplain.body}</p>
            <div className="mt-4 flex items-center justify-between border-t border-white/[0.08] pt-3 text-xs">
              <span className="text-zinc-500">Typical range</span>
              <span className="font-mono-num font-semibold text-white">
                {selectedExplain.normal}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
