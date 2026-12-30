import React, { useState } from 'react';
import { ChevronLeft, Plug } from 'lucide-react';
import { METRIC_DEFINITIONS } from '../data/catalog';
import {
  AppSettings,
  ColorTheme,
  ObdMode,
  TelemetryState,
  WidgetMetricId,
} from '../types';
import { formatWidgetDisplay } from './HomeView';

interface WidgetsViewProps {
  settings: AppSettings;
  theme: ColorTheme;
  telemetry: TelemetryState;
  initialSlot?: number;
  onSave: (partial: Partial<AppSettings>) => void;
  onCancel: () => void;
}

export const WidgetsView: React.FC<WidgetsViewProps> = ({
  settings,
  theme,
  telemetry,
  initialSlot = 0,
  onSave,
  onCancel,
}) => {
  const [selectedSlot, setSelectedSlot] = useState<number>(initialSlot);
  const [draftWidgets, setDraftWidgets] = useState<
    [WidgetMetricId, WidgetMetricId, WidgetMetricId, WidgetMetricId]
  >([...settings.widgets] as [WidgetMetricId, WidgetMetricId, WidgetMetricId, WidgetMetricId]);
  const [draftObdMode, setDraftObdMode] = useState<ObdMode>(settings.obdMode);
  const [draftAddress, setDraftAddress] = useState(settings.obdAddress);
  const [connected, setConnected] = useState(settings.obdMode !== 'off');

  const everyCarMetrics = METRIC_DEFINITIONS.filter((m) => m.group === 'every-car');
  const obdMetrics = METRIC_DEFINITIONS.filter((m) => m.group === 'obd');

  const assignMetric = (metricId: WidgetMetricId) => {
    const next = [...draftWidgets] as [
      WidgetMetricId,
      WidgetMetricId,
      WidgetMetricId,
      WidgetMetricId,
    ];
    next[selectedSlot] = metricId;
    setDraftWidgets(next);
  };

  const handleSave = () => {
    onSave({
      widgets: draftWidgets,
      obdMode: draftObdMode,
      obdAddress: draftAddress,
    });
  };

  return (
    <div className="flex h-full w-full flex-col bg-[#08090c] p-4 lg:p-6 pb-20 sm:pb-6 overflow-y-auto">
      {/* Header */}
      <div className="flex items-center gap-3 pb-4 shrink-0">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Back"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.12] bg-[#12151b] text-white hover:bg-white/15"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="font-display text-lg font-semibold tracking-[0.16em] text-white uppercase leading-tight">
            HOME WIDGETS
          </h1>
          <p className="text-xs text-zinc-400">
            Tap a tile slot below, then pick what it shows. You can also hold a tile on the home screen.
          </p>
        </div>
      </div>

      {/* Top Row: 4 Active Home Tile Slots */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5 shrink-0">
        {draftWidgets.map((mId, idx) => {
          const { value, label } = formatWidgetDisplay(mId, telemetry, settings);
          const isSelected = selectedSlot === idx;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => setSelectedSlot(idx)}
              className={`flex min-h-[72px] flex-col justify-center rounded-2xl border px-4 py-3 text-left transition-all ${
                isSelected ? 'bg-[#171b24]' : 'border-white/[0.08] bg-[#11141a] hover:border-white/25'
              }`}
              style={isSelected ? { borderColor: theme.accent, boxShadow: `0 0 0 1px ${theme.accent}` } : undefined}
            >
              <span className="font-display text-2xl font-medium text-white tabular-nums leading-tight">
                {value}
              </span>
              <span className="mt-0.5 text-[10px] font-semibold tracking-[0.14em] text-zinc-400 uppercase">
                Slot {idx + 1} · {label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Split: Left Metric Picker | Right OBD Adapter Panel */}
      <div className="flex flex-1 flex-col lg:flex-row gap-5 min-h-0">
        <div className="flex-1 flex flex-col gap-5 overflow-y-auto dark-scroll pr-1">
          {/* Group 1: On every car */}
          <div>
            <h2 className="text-[11px] font-semibold tracking-[0.18em] text-zinc-400 uppercase mb-2.5">
              On every car
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {everyCarMetrics.map((m) => {
                const { value } = formatWidgetDisplay(m.id, telemetry, settings);
                const isUsedHere = draftWidgets[selectedSlot] === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => assignMetric(m.id)}
                    className={`flex min-h-[68px] flex-col justify-between rounded-2xl border p-3.5 text-left transition-all ${
                      isUsedHere
                        ? 'bg-[#181d27]'
                        : 'border-white/[0.08] bg-[#11141a] hover:border-white/25'
                    }`}
                    style={isUsedHere ? { borderColor: theme.accent } : undefined}
                  >
                    <span className="font-display text-sm font-semibold text-white">{m.label}</span>
                    <span className="text-[11px] text-zinc-400 font-mono-num">Now {value}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Group 2: From your car · Needs OBD adapter */}
          <div>
            <h2 className="text-[11px] font-semibold tracking-[0.18em] text-zinc-400 uppercase mb-2.5">
              From your car · Needs an OBD adapter
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {obdMetrics.map((m) => {
                const { value } = formatWidgetDisplay(m.id, telemetry, settings);
                const isUsedHere = draftWidgets[selectedSlot] === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => assignMetric(m.id)}
                    className={`flex min-h-[68px] flex-col justify-between rounded-2xl border p-3.5 text-left transition-all ${
                      isUsedHere
                        ? 'bg-[#181d27]'
                        : 'border-white/[0.08] bg-[#11141a] hover:border-white/25'
                    }`}
                    style={isUsedHere ? { borderColor: theme.accent } : undefined}
                  >
                    <span className="font-display text-sm font-semibold text-white">{m.label}</span>
                    <span className="text-[11px] text-zinc-400 font-mono-num">
                      {connected ? `Now ${value}` : 'Not connected'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right OBD Adapter Card + Save/Cancel */}
        <div className="flex w-full lg:w-[320px] shrink-0 flex-col justify-between gap-4">
          <div className="flex flex-col gap-4 rounded-3xl border border-white/[0.08] bg-[#11141a] p-5">
            <div className="flex items-center gap-2.5">
              <Plug className="h-5 w-5" style={{ color: theme.accent }} />
              <div>
                <h2 className="text-xs font-semibold tracking-[0.14em] text-zinc-300 uppercase">
                  OBD Adapter
                </h2>
                <p className="text-xs text-zinc-400">
                  {connected
                    ? `${draftObdMode === 'demo' ? 'Test adapter' : `${draftObdMode.toUpperCase()} adapter`} · Connected`
                    : 'Disconnected'}
                </p>
              </div>
            </div>

            {/* Mode Segmented Toggle */}
            <div className="grid grid-cols-4 gap-1 rounded-full border border-white/[0.08] bg-[#0b0d12] p-1">
              {(['off', 'bluetooth', 'wifi', 'demo'] as ObdMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setDraftObdMode(mode);
                    setConnected(mode !== 'off');
                  }}
                  className={`min-h-[36px] rounded-full text-[11px] font-semibold capitalize transition-colors ${
                    draftObdMode === mode
                      ? 'bg-white text-[#08090c]'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {mode === 'bluetooth' ? 'BT' : mode === 'wifi' ? 'Wi-Fi' : mode}
                </button>
              ))}
            </div>

            {draftObdMode === 'wifi' && (
              <input
                type="text"
                value={draftAddress}
                onChange={(e) => setDraftAddress(e.target.value)}
                aria-label="OBD Wi-Fi host and port"
                placeholder="192.168.0.10:35000"
                className="h-11 rounded-xl border border-white/[0.12] bg-[#0b0d12] px-3.5 font-mono-num text-xs text-white focus:outline-none focus:border-white/30"
              />
            )}

            <button
              type="button"
              onClick={() => {
                if (draftObdMode === 'off') {
                  setDraftObdMode('demo');
                  setConnected(true);
                } else {
                  setConnected((c) => !c);
                }
              }}
              className="min-h-[46px] rounded-full border border-white/[0.14] bg-white/[0.08] text-xs font-semibold tracking-[0.12em] text-white transition-colors hover:bg-white/15"
            >
              {connected ? 'DISCONNECT' : 'CONNECT'}
            </button>

            <p className="text-xs leading-relaxed text-zinc-500">
              Supports standard ELM327 Bluetooth or Wi-Fi adapters (typically 192.168.0.10:35000). Use Demo mode anytime to preview live engine gauges without hardware.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleSave}
              className="min-h-[48px] rounded-full bg-white text-xs font-semibold tracking-[0.12em] text-[#08090c] hover:opacity-90"
            >
              DONE
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[48px] rounded-full border border-white/[0.14] bg-[#14171f] text-xs font-semibold tracking-[0.12em] text-zinc-200 hover:bg-white/10"
            >
              CANCEL
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
