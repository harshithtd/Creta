import React, { useEffect, useRef, useState } from 'react';
import { Pencil, SkipForward } from 'lucide-react';
import { AppSettings, CarModel, ColorTheme, TelemetryState } from '../types';
import { CarStage } from './CarStage';

const WELCOME_VIDEO_SRC = '/assets/aistudio/gemini_generated_video_d8e4cb6b_6d1e6a94.mp4';

interface WelcomeOverlayProps {
  settings: AppSettings;
  car: CarModel;
  theme: ColorTheme;
  onFinish: () => void;
  onEditName?: () => void;
}

function getTimeOfDayGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'GOOD MORNING';
  if (hour < 17) return 'GOOD AFTERNOON';
  return 'GOOD EVENING';
}

export const WelcomeOverlay: React.FC<WelcomeOverlayProps> = ({
  settings,
  car,
  theme,
  onFinish,
  onEditName,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const finishedRef = useRef(false);
  const [phase, setPhase] = useState<'logo' | 'beam' | 'reveal' | 'subtitle' | 'exit'>('logo');
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [useFallback, setUseFallback] = useState(false);

  const finishOnce = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinish();
  };

  useEffect(() => {
    const vid = videoRef.current;
    if (vid) {
      void vid.play().catch(() => {
        setUseFallback(true);
        setPhase('subtitle');
      });
    }

    // If video hasn't started playing within 1.8s (e.g. WebView codec stall), show CarStage fallback instead of black screen
    const stallTimer = window.setTimeout(() => {
      const current = videoRef.current;
      if (!current || current.paused || current.currentTime === 0) {
        setUseFallback(true);
        setPhase('subtitle');
      }
    }, 1800);

    // Safety fallback timer so the user is never stuck on the welcome screen
    const fallbackTimer = window.setTimeout(() => {
      setPhase('exit');
      window.setTimeout(finishOnce, 400);
    }, 8200);

    return () => {
      window.clearTimeout(stallTimer);
      window.clearTimeout(fallbackTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid || finishedRef.current) return;
    const t = vid.currentTime;
    const dur = vid.duration && Number.isFinite(vid.duration) ? vid.duration : 6.8;

    if (dur - t <= 0.45) {
      setPhase('exit');
    } else if (t >= 4.2) {
      setPhase('subtitle');
    } else if (t >= 3.4) {
      setPhase('reveal');
    } else if (t >= 2.4) {
      setPhase('beam');
    } else {
      setPhase('logo');
    }
  };

  const handleVideoEnded = () => {
    setPhase('exit');
    window.setTimeout(finishOnce, 280);
  };

  const greetingLine =
    (typeof settings.welcomeTitle === 'string' ? settings.welcomeTitle.trim() : '') ||
    `Welcome back, ${(typeof settings.driverName === 'string' ? settings.driverName.trim() : '') || 'Driver'}`;

  const showBeam = useFallback || phase === 'beam' || phase === 'reveal' || phase === 'subtitle';
  const showTitle = useFallback || phase === 'reveal' || phase === 'subtitle';
  const showSubtitle = useFallback || phase === 'subtitle';

  return (
    <div
      onClick={finishOnce}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#050608] cursor-pointer overflow-hidden transition-opacity duration-500 ${
        phase === 'exit' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Full-bleed startup animation video */}
      {!useFallback && (
        <video
          ref={videoRef}
          src={WELCOME_VIDEO_SRC}
          muted
          autoPlay
          playsInline
          preload="auto"
          onPlaying={() => setVideoPlaying(true)}
          onTimeUpdate={handleTimeUpdate}
          onEnded={handleVideoEnded}
          onError={() => {
            setUseFallback(true);
            setPhase('subtitle');
            window.setTimeout(finishOnce, 3200);
          }}
          className={`h-full w-full object-contain sm:object-cover bg-[#050608] select-none transition-opacity duration-300 ${
            videoPlaying ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {/* Instant car fallback shown if video is slow, unsupported, or blocked */}
      {(useFallback || !videoPlaying) && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6 bg-[#050608]">
          <CarStage
            car={car}
            paintId={settings.paintId}
            rimId={settings.rimId}
            plateStyle={settings.plateStyle}
            plateText={settings.plateText}
            customPhoto={settings.customCarPhoto}
            customHeadlights={settings.customHeadlights}
            headlightsOn
            showReflection
            className="max-h-[60vh]"
          />
        </div>
      )}

      {/* Subtle bottom vignette so animated greeting text stays crisp over video */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-[38%] transition-opacity duration-700 ${
          showBeam ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'linear-gradient(to top, rgba(5,6,8,0.92) 0%, rgba(5,6,8,0.68) 48%, transparent 100%)',
        }}
      />

      {/* Top-right controls: Edit name & Skip */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
        {onEditName && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEditName();
            }}
            className="flex items-center gap-1.5 rounded-full border border-white/15 bg-black/60 px-3.5 py-2 text-[11px] font-medium text-zinc-200 backdrop-blur-md hover:border-white/35 hover:text-white transition-colors"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit name</span>
          </button>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            finishOnce();
          }}
          className="flex items-center gap-1 rounded-full border border-white/15 bg-black/60 px-3.5 py-2 text-[11px] font-medium text-zinc-200 backdrop-blur-md hover:border-white/35 hover:text-white transition-colors"
        >
          <span>Skip</span>
          <SkipForward className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Video-synchronized animated greeting overlay */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[8vh] sm:bottom-[9vh] z-10 flex flex-col items-center px-6 text-center">
        <div
          className="mb-4 h-[1.5px] w-48 sm:w-72 origin-center transition-all duration-700 ease-out"
          style={{
            background: `linear-gradient(to right, transparent, ${theme.accent}, #fde68a, ${theme.accent}, transparent)`,
            transform: showBeam ? 'scaleX(1)' : 'scaleX(0)',
            opacity: showBeam ? 0.9 : 0,
            boxShadow: `0 0 18px rgba(${theme.accentRgb}, 0.55)`,
          }}
        />
        <p
          className={`font-display text-2xl sm:text-4xl font-normal text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.95)] transition-all duration-700 ease-out ${
            showTitle
              ? 'opacity-100 translate-y-0 tracking-[0.04em] blur-0'
              : 'opacity-0 translate-y-5 tracking-[0.18em] blur-[4px]'
          }`}
        >
          {greetingLine}
        </p>
        <p
          className={`mt-2.5 text-[11px] font-medium uppercase text-zinc-300/90 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] transition-all duration-700 delay-150 ease-out ${
            showSubtitle
              ? 'opacity-100 translate-y-0 tracking-[0.28em]'
              : 'opacity-0 translate-y-3 tracking-[0.38em]'
          }`}
        >
          {getTimeOfDayGreeting()} · ALL SYSTEMS READY
        </p>
      </div>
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
