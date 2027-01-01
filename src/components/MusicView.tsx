import React, { useEffect, useRef, useState } from 'react';
import {
  Bluetooth,
  ChevronLeft,
  Mic,
  MicOff,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Smartphone,
  Upload,
} from 'lucide-react';
import { ColorTheme, MusicTrack } from '../types';
import { carAudio } from '../utils/audio';

interface MusicViewProps {
  track: MusicTrack;
  tracks: MusicTrack[];
  theme: ColorTheme;
  isPlaying: boolean;
  btActive?: boolean;
  sourceType?: 'carplay' | 'bluetooth' | 'media' | 'none';
  btDeviceName?: string;
  progressSec: number;
  onTogglePlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onSeek: (sec: number) => void;
  onUploadAudio: (file: File) => void;
  onBack: () => void;
}

function fmtSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

export const MusicView: React.FC<MusicViewProps> = ({
  track,
  theme,
  isPlaying,
  btActive = false,
  sourceType = 'none',
  btDeviceName = '',
  progressSec,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  onSeek,
  onUploadAudio,
  onBack,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [micActive, setMicActive] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);

  // Stop mic cleanly when leaving the screen
  useEffect(() => {
    return () => {
      carAudio.stopMic();
    };
  }, []);

  // Real-time 3D glowing mesh wave canvas animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let phase = 0;
    const freqData = new Uint8Array(128);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      // Pure dark base backdrop
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.48, 30, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      bg.addColorStop(0, '#0e1018');
      bg.addColorStop(1, '#040507');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Sample real analyser data if available
      const analyser = carAudio.getAnalyser();
      let bass = 0.25;
      let mid = 0.18;
      if (analyser && (isPlaying || micActive)) {
        analyser.getByteFrequencyData(freqData);
        let bSum = 0;
        for (let i = 0; i < 10; i++) bSum += freqData[i];
        let mSum = 0;
        for (let i = 10; i < 40; i++) mSum += freqData[i];
        bass = bSum / (10 * 255);
        mid = mSum / (30 * 255);
      } else {
        // Gentle idle breathing ripple
        bass = isPlaying ? 0.48 + Math.sin(phase * 3.1) * 0.2 : 0.14;
        mid = isPlaying ? 0.35 + Math.cos(phase * 2.2) * 0.15 : 0.1;
      }

      const speed = isPlaying || micActive ? 0.028 + bass * 0.022 : 0.008;
      phase += speed;

      const palette = [theme.waveA, theme.waveB, theme.waveC];
      const ribbons = 28;
      const centerY = h * 0.5;

      // Ambient radial beat glow behind title
      const glow = ctx.createRadialGradient(w * 0.5, centerY, 10, w * 0.5, centerY, w * 0.42);
      glow.addColorStop(0, `rgba(${theme.accentRgb}, ${0.14 + bass * 0.22})`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Flowing 3D glowing wave mesh lines
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < ribbons; i++) {
        const layerT = i / (ribbons - 1);
        const color = i < 10 ? palette[0] : i < 20 ? palette[1] : palette[2];
        const yOffset = (layerT - 0.5) * (h * 0.26);
        const amp = (28 + bass * 105 + mid * 45) * (0.45 + Math.sin(layerT * Math.PI) * 0.72);
        const freq = 0.0042 + (i % 5) * 0.00055;
        const pShift = i * 0.24;

        ctx.beginPath();
        const step = Math.max(8, Math.floor(w / 90));
        for (let x = 0; x <= w; x += step) {
          const normX = x / w;
          const env = Math.sin(normX * Math.PI);
          const wave1 = Math.sin(x * freq + phase + pShift);
          const wave2 = Math.cos(x * freq * 1.9 - phase * 1.3 + pShift * 0.6) * 0.48;
          const y = centerY + yOffset + (wave1 + wave2) * amp * env;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        ctx.strokeStyle = color;
        ctx.lineWidth = i % 6 === 0 ? 2.1 : 1.1;
        ctx.globalAlpha = 0.16 + Math.sin(layerT * Math.PI) * 0.36;
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;

      // Subtle floating stardust dots along the wave field
      const dots = 42;
      for (let d = 0; d < dots; d++) {
        const dx = ((d * 97.3 + phase * 18) % 100) * (w / 100);
        const dy =
          centerY +
          Math.sin(d * 1.7 + phase * 0.8) * (h * 0.24) +
          Math.cos(dx * 0.008 + phase) * 24;
        ctx.fillStyle = palette[d % palette.length];
        ctx.globalAlpha = 0.2 + bass * 0.35;
        ctx.beginPath();
        ctx.arc(dx, dy, 1.2 + (d % 3) * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [isPlaying, micActive, theme]);

  const handleToggleMic = async () => {
    setMicError(null);
    if (micActive) {
      carAudio.stopMic();
      setMicActive(false);
    } else {
      const ok = await carAudio.enableMic();
      if (ok) {
        setMicActive(true);
      } else {
        setMicError('Microphone access was declined.');
      }
    }
  };

  const pct = track.duration > 0 ? Math.min(100, (progressSec / track.duration) * 100) : 0;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#050608]">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Top Overlay Header */}
      <div className="relative z-10 flex items-center justify-between gap-3 p-4 lg:p-6">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to dashboard"
          className="flex h-12 w-12 items-center justify-center rounded-full border border-white/[0.14] bg-black/45 text-white backdrop-blur-md transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleMic}
            className={`flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-xs font-semibold tracking-[0.1em] backdrop-blur-md transition-colors whitespace-nowrap ${
              micActive
                ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                : 'border-white/[0.14] bg-black/45 text-zinc-200 hover:bg-white/15'
            }`}
          >
            {micActive ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
            <span className="hidden sm:inline">{micActive ? 'MIC LIVE' : 'MIC REACTIVE'}</span>
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex min-h-[44px] items-center gap-2 rounded-full border border-white/[0.14] bg-black/45 px-4 text-xs font-semibold tracking-[0.1em] text-zinc-200 backdrop-blur-md transition-colors hover:bg-white/15 whitespace-nowrap"
          >
            <Upload className="h-4 w-4" />
            <span>OPEN AUDIO</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onUploadAudio(f);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      {/* Centered Floating Track Typography */}
      <div className="pointer-events-none relative z-10 flex h-[calc(100%-220px)] flex-col items-center justify-center px-6 text-center">
        {btActive && !micActive && (
          <div
            className={`mb-3 flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.22em] uppercase ${
              sourceType === 'carplay' ? 'text-emerald-400' : 'text-sky-400'
            }`}
          >
            {sourceType === 'carplay' ? (
              <>
                <Smartphone className="h-3.5 w-3.5" />
                <span>CarPlay · DiPlay</span>
              </>
            ) : (
              <>
                <Bluetooth className="h-3.5 w-3.5" />
                <span>{btDeviceName ? `Bluetooth · ${btDeviceName}` : 'Bluetooth Audio'}</span>
              </>
            )}
          </div>
        )}
        <h1
          className="font-display text-3xl sm:text-5xl lg:text-6xl font-normal tracking-[0.26em] text-white uppercase drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]"
          style={{ textWrap: 'balance' }}
        >
          {micActive ? 'LISTENING LIVE' : track.title}
        </h1>
        <p className="mt-3 text-sm sm:text-base font-medium tracking-[0.06em] text-zinc-200/90 drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]">
          {micActive ? 'Reacting to audio in your cabin · Nothing is recorded' : track.artist}
        </p>
        {micError && (
          <p className="mt-3 text-xs font-medium text-amber-300">{micError}</p>
        )}
      </div>

      {/* Bottom Floating Seek + Transport Controls */}
      <div className="relative z-10 mx-auto flex max-w-xl flex-col items-center gap-5 px-6 pb-24 sm:pb-8">
        <div className="flex w-full items-center gap-3">
          <span className="font-mono-num text-xs text-zinc-300 w-10 text-right">
            {fmtSec(progressSec)}
          </span>
          <input
            type="range"
            aria-label="Seek track"
            min={0}
            max={track.duration}
            value={progressSec}
            onChange={(e) => onSeek(Number(e.target.value))}
            className="car-slider w-full"
            style={{
              background: `linear-gradient(to right, #ffffff ${pct}%, rgba(255,255,255,0.22) ${pct}%)`,
              height: 5,
              borderRadius: 999,
            }}
          />
          <span className="font-mono-num text-xs text-zinc-300 w-10">
            {fmtSec(track.duration)}
          </span>
        </div>

        <div className="flex items-center justify-center gap-6">
          <button
            type="button"
            onClick={onPrevTrack}
            aria-label="Previous song"
            className="flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-black/50 text-white backdrop-blur-md transition-transform hover:bg-white/15 active:scale-95"
          >
            <SkipBack className="h-6 w-6 fill-current" />
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="flex h-16 w-16 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white backdrop-blur-md shadow-[0_0_32px_rgba(255,255,255,0.2)] transition-transform hover:scale-105 active:scale-95"
          >
            {isPlaying ? (
              <Pause className="h-7 w-7 fill-current" />
            ) : (
              <Play className="h-7 w-7 fill-current translate-x-0.5" />
            )}
          </button>
          <button
            type="button"
            onClick={onNextTrack}
            aria-label="Next song"
            className="flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-black/50 text-white backdrop-blur-md transition-transform hover:bg-white/15 active:scale-95"
          >
            <SkipForward className="h-6 w-6 fill-current" />
          </button>
        </div>
      </div>
    </div>
  );
};
