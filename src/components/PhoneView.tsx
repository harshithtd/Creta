import React, { useState } from 'react';
import {
  Bluetooth,
  ChevronLeft,
  Delete,
  Phone,
  X,
} from 'lucide-react';
import { CONTACTS } from '../data/catalog';
import { ColorTheme } from '../types';
import {
  dialPhoneNumber,
  isNativeCarMediaAvailable,
  openHeadUnitPhoneApp,
} from '../utils/bluetoothMedia';

interface PhoneViewProps {
  theme: ColorTheme;
  onBack: () => void;
}

interface RecentCall {
  name: string;
  number: string;
  time: string;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
const RECENTS_STORAGE_KEY = 'my_car_app_recent_calls_v1';

function loadRecents(): RecentCall[] {
  try {
    const raw = window.localStorage.getItem(RECENTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
  } catch {
    return [];
  }
}

function saveRecents(items: RecentCall[]): void {
  try {
    window.localStorage.setItem(RECENTS_STORAGE_KEY, JSON.stringify(items.slice(0, 8)));
  } catch {
    // ignore
  }
}

export const PhoneView: React.FC<PhoneViewProps> = ({ theme, onBack }) => {
  const [digits, setDigits] = useState('');
  const [recents, setRecents] = useState<RecentCall[]>(() => loadRecents());
  const [status, setStatus] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null);
  const isNative = isNativeCarMediaAvailable();

  const handleCall = async (name: string, number: string) => {
    const clean = number.trim();
    if (!clean) return;

    const now = new Date();
    const time = `${now.getHours().toString().padStart(2, '0')}:${now
      .getMinutes()
      .toString()
      .padStart(2, '0')}`;
    const updated: RecentCall[] = [
      { name, number: clean, time },
      ...recents.filter((r) => r.number !== clean),
    ].slice(0, 8);
    setRecents(updated);
    saveRecents(updated);

    const res = await dialPhoneNumber(clean);
    if (res.method === 'call') {
      setStatus({ kind: 'ok', text: `Calling ${clean} through your phone…` });
    } else if (res.method === 'dial') {
      setStatus({ kind: 'ok', text: `Opened dialer with ${clean} — tap Call on your phone screen.` });
    } else if (res.method === 'bt-app') {
      setStatus({
        kind: 'warn',
        text: `Opened your head unit Bluetooth Phone app — dial ${clean} from there.`,
      });
    } else if (res.method === 'web') {
      setStatus({ kind: 'ok', text: `Opening phone dialer for ${clean}…` });
    } else {
      setStatus({
        kind: 'warn',
        text: 'No phone dialer found. Connect your phone via Bluetooth and tap Open BT Phone above.',
      });
    }
  };

  const handleOpenBtPhone = async () => {
    const opened = await openHeadUnitPhoneApp();
    if (!opened) {
      setStatus({
        kind: 'warn',
        text: 'Bluetooth Phone app not found on this device. Use the head unit APK with a phone paired over Bluetooth.',
      });
    }
  };

  return (
    <div className="flex h-full w-full flex-col bg-[#08090c] p-4 lg:p-6 pb-20 sm:pb-6 overflow-y-auto dark-scroll">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 shrink-0 max-w-5xl w-full mx-auto">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to dashboard"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.12] bg-[#12151b] text-white hover:bg-white/15"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <h1 className="font-display text-lg font-semibold tracking-[0.16em] text-white uppercase">
            PHONE
          </h1>
        </div>

        {isNative && (
          <button
            type="button"
            onClick={() => void handleOpenBtPhone()}
            className="flex min-h-[40px] items-center gap-2 rounded-full border border-sky-400/25 bg-sky-500/12 px-4 text-xs font-semibold text-sky-300 hover:bg-sky-500/20 transition-colors"
          >
            <Bluetooth className="h-4 w-4" />
            <span>Open BT Phone</span>
          </button>
        )}
      </div>

      {status && (
        <div
          className={`mx-auto mb-4 flex w-full max-w-5xl items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-xs ${
            status.kind === 'ok'
              ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200'
              : 'border-amber-400/30 bg-amber-500/10 text-amber-200'
          }`}
        >
          <span>{status.text}</span>
          <button
            type="button"
            onClick={() => setStatus(null)}
            aria-label="Dismiss"
            className="shrink-0 opacity-75 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="grid flex-1 gap-5 lg:grid-cols-[1fr_360px] items-start max-w-5xl w-full mx-auto">
        {/* Recents & Quick Contacts */}
        <div className="flex flex-col gap-5">
          {recents.length > 0 && (
            <div className="flex flex-col gap-2.5">
              <h2 className="text-[11px] font-semibold tracking-[0.18em] text-zinc-400 uppercase px-1">
                Recent Calls
              </h2>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {recents.map((r) => (
                  <button
                    key={`${r.number}-${r.time}`}
                    type="button"
                    onClick={() => void handleCall(r.name, r.number)}
                    className="flex min-h-[64px] items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#11141a] px-4 py-3 text-left transition-all hover:border-white/25 hover:bg-[#171b24]"
                  >
                    <div className="min-w-0">
                      <div className="font-display text-sm font-semibold text-white truncate">
                        {r.name}
                      </div>
                      <div className="text-xs font-mono-num text-zinc-400 truncate">
                        {r.number} · {r.time}
                      </div>
                    </div>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
                      <Phone className="h-4.5 w-4.5" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2.5">
            <h2 className="text-[11px] font-semibold tracking-[0.18em] text-zinc-400 uppercase px-1">
              Favorites &amp; Quick Dial
            </h2>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {CONTACTS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => void handleCall(c.name, c.number)}
                  className="flex min-h-[68px] items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#11141a] px-4 py-3 text-left transition-all hover:border-white/25 hover:bg-[#171b24]"
                >
                  <div className="min-w-0">
                    <div className="font-display text-base font-semibold text-white truncate">
                      {c.name}
                    </div>
                    <div className="text-xs font-mono-num text-zinc-400 truncate">
                      {c.number}
                    </div>
                  </div>
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: `rgba(${theme.accentRgb}, 0.16)`,
                      color: theme.accent,
                    }}
                  >
                    <Phone className="h-4.5 w-4.5" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Car-Safe Keypad Dialer */}
        <div className="flex flex-col gap-3 rounded-3xl border border-white/[0.08] bg-[#11141a] p-5">
          <div className="flex h-14 items-center justify-between rounded-2xl bg-[#08090c] px-4">
            <span className="font-mono-num text-2xl font-medium tracking-wider text-white truncate">
              {digits || 'Enter number'}
            </span>
            {digits && (
              <button
                type="button"
                onClick={() => setDigits((d) => d.slice(0, -1))}
                className="flex h-10 w-10 items-center justify-center text-zinc-400 hover:text-white"
                aria-label="Delete digit"
              >
                <Delete className="h-5 w-5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {KEYS.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setDigits((d) => (d.length < 15 ? d + k : d))}
                className="flex h-14 items-center justify-center rounded-2xl border border-white/[0.06] bg-white/[0.04] font-display text-2xl font-medium text-white transition-colors hover:bg-white/[0.12] active:scale-95"
              >
                {k}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void handleCall('Dialed number', digits)}
            disabled={!digits.trim()}
            className="mt-1 flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-emerald-500 text-sm font-semibold text-[#08090c] transition-opacity hover:opacity-90 disabled:opacity-35"
          >
            <Phone className="h-5 w-5 fill-current" />
            <span>Call</span>
          </button>
          <p className="text-center text-[11px] text-zinc-500">
            Calls route through your paired Bluetooth phone or Android dialer.
          </p>
        </div>
      </div>
    </div>
  );
};
