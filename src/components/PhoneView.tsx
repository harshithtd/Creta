import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  Delete,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Volume2,
} from 'lucide-react';
import { CONTACTS } from '../data/catalog';
import { ColorTheme } from '../types';

interface PhoneViewProps {
  theme: ColorTheme;
  onBack: () => void;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

export const PhoneView: React.FC<PhoneViewProps> = ({ theme, onBack }) => {
  const [digits, setDigits] = useState('');
  const [activeCall, setActiveCall] = useState<{ name: string; number: string } | null>(null);
  const [callSeconds, setCallSeconds] = useState(0);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    if (!activeCall) return;
    setCallSeconds(0);
    const id = window.setInterval(() => setCallSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [activeCall]);

  const fmt = (s: number) =>
    `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;

  return (
    <div className="flex h-full w-full flex-col bg-[#08090c] p-4 lg:p-6 pb-20 sm:pb-6 overflow-y-auto">
      <div className="flex items-center gap-3 pb-4 shrink-0">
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

      {activeCall ? (
        <div className="my-auto mx-auto flex w-full max-w-md flex-col items-center gap-6 rounded-3xl border border-white/[0.1] bg-[#11141a] p-8 text-center">
          <div
            className="flex h-20 w-20 items-center justify-center rounded-full text-3xl font-display font-semibold text-white"
            style={{ backgroundColor: `rgba(${theme.accentRgb}, 0.25)` }}
          >
            {activeCall.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="font-display text-2xl font-semibold text-white">{activeCall.name}</h2>
            <p className="mt-1 font-mono-num text-sm text-zinc-400">{activeCall.number}</p>
            <p className="mt-2 font-mono-num text-base font-medium text-emerald-400">
              {fmt(callSeconds)}
            </p>
          </div>
          <div className="flex items-center gap-5 pt-2">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className={`flex h-14 w-14 items-center justify-center rounded-full border transition-colors ${
                muted
                  ? 'border-white/40 bg-white/15 text-white'
                  : 'border-white/[0.12] bg-white/[0.05] text-zinc-300'
              }`}
              aria-label="Toggle mute"
            >
              {muted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
            </button>
            <button
              type="button"
              onClick={() => setActiveCall(null)}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-red-600 text-white shadow-lg hover:bg-red-500 active:scale-95"
              aria-label="End call"
            >
              <PhoneOff className="h-7 w-7" />
            </button>
            <button
              type="button"
              className="flex h-14 w-14 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.05] text-zinc-300"
              aria-label="Speaker"
            >
              <Volume2 className="h-6 w-6" />
            </button>
          </div>
        </div>
      ) : (
        <div className="grid flex-1 gap-5 lg:grid-cols-[1fr_360px] items-start max-w-5xl w-full mx-auto">
          {/* Contacts / Recents List */}
          <div className="flex flex-col gap-2.5">
            <h2 className="text-[11px] font-semibold tracking-[0.18em] text-zinc-400 uppercase px-1">
              Favorites & Recents
            </h2>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {CONTACTS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveCall({ name: c.name, number: c.number })}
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
                  onClick={() => setDigits((d) => (d.length < 14 ? d + k : d))}
                  className="flex h-14 items-center justify-center rounded-2xl border border-white/[0.06] bg-white/[0.04] font-display text-2xl font-medium text-white transition-colors hover:bg-white/[0.12] active:scale-95"
                >
                  {k}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                digits.trim() && setActiveCall({ name: 'Dialing', number: digits.trim() })
              }
              disabled={!digits.trim()}
              className="mt-1 flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-emerald-500 text-sm font-semibold text-[#08090c] transition-opacity hover:opacity-90 disabled:opacity-35"
            >
              <Phone className="h-5 w-5 fill-current" />
              <span>Call</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
