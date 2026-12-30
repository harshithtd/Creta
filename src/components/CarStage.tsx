import React, { useState } from 'react';
import { CarFront } from 'lucide-react';
import { PAINT_COLORS, PLATE_STYLES } from '../data/catalog';
import { CarModel, HeadlightPoint, PlateStyleId, RimFinishId } from '../types';

interface CarStageProps {
  car: CarModel;
  paintId: string;
  rimId?: RimFinishId;
  plateStyle: PlateStyleId;
  plateText: string;
  customPhoto?: string | null;
  customHeadlights?: [HeadlightPoint, HeadlightPoint];
  headlightsOn?: boolean;
  blinking?: boolean;
  calibratingIndex?: 0 | 1 | null;
  onCalibratePoint?: (point: HeadlightPoint) => void;
  className?: string;
}

export const CarStage: React.FC<CarStageProps> = ({
  car,
  paintId,
  rimId = 'silver',
  plateStyle,
  plateText,
  customPhoto,
  customHeadlights,
  headlightsOn = false,
  blinking = false,
  calibratingIndex = null,
  onCalibratePoint,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  const paint = PAINT_COLORS.find((p) => p.id === paintId) ?? PAINT_COLORS[0];
  const plateCfg = PLATE_STYLES.find((p) => p.id === plateStyle) ?? PLATE_STYLES[0];
  const activeSrc = customPhoto || car.image;
  const lights = customPhoto && customHeadlights ? customHeadlights : car.headlights;

  const filterParts: string[] = [];
  if (paint.brightness) filterParts.push(`brightness(${paint.brightness})`);
  if (paint.contrast) filterParts.push(`contrast(${paint.contrast})`);
  if (paint.saturate !== undefined) filterParts.push(`saturate(${paint.saturate})`);
  const imgFilter = filterParts.length > 0 ? filterParts.join(' ') : undefined;

  const rimTintMap: Record<RimFinishId, string> = {
    silver: 'transparent',
    machined: 'rgba(180,190,205,0.18)',
    gunmetal: 'rgba(40,46,56,0.42)',
    black: 'rgba(10,12,16,0.68)',
    bronze: 'rgba(150,104,58,0.45)',
  };

  const handleClickStage = (e: React.MouseEvent<HTMLDivElement>) => {
    if (calibratingIndex === null || !onCalibratePoint) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    onCalibratePoint({
      x: Math.max(2, Math.min(98, Number(x.toFixed(1)))),
      y: Math.max(5, Math.min(92, Number(y.toFixed(1)))),
    });
  };

  return (
    <div
      onClick={handleClickStage}
      className={`relative w-full aspect-video max-h-full overflow-hidden select-none bg-[#08090c] ${
        calibratingIndex !== null ? 'cursor-crosshair' : ''
      } ${className}`}
    >
      {/* Subtle studio ambient radial glow behind car */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(62% 52% at 50% 56%, rgba(255,255,255,0.06) 0%, rgba(16,18,24,0.22) 48%, rgba(8,9,12,0) 78%)',
        }}
      />

      {!imgError ? (
        <div className="relative h-full w-full">
          <img
            src={activeSrc}
            alt={`${car.brand} ${car.model}`}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-contain object-center transition-all duration-300"
            style={{ filter: imgFilter }}
            draggable={false}
          />

          {/* Reflection-preserving paint color tint overlay */}
          {paint.tintHex && !customPhoto && (
            <div
              className="pointer-events-none absolute inset-0 transition-all duration-300"
              style={{
                background: `radial-gradient(76% 50% at 50% 50%, ${paint.tintHex} 0%, ${paint.tintHex} 58%, transparent 88%)`,
                mixBlendMode: 'color',
                opacity: paint.opacity,
                WebkitMaskImage:
                  'linear-gradient(to bottom, transparent 10%, black 26%, black 67%, transparent 94%)',
                maskImage:
                  'linear-gradient(to bottom, transparent 10%, black 26%, black 67%, transparent 94%)',
              }}
            />
          )}

          {/* Subtle painted floor reflection hint */}
          {paint.tintHex && !customPhoto && (
            <div
              className="pointer-events-none absolute inset-x-[12%] bottom-[2%] h-[20%] transition-all duration-300"
              style={{
                background: `radial-gradient(50% 80% at 50% 20%, ${paint.tintHex} 0%, transparent 72%)`,
                mixBlendMode: 'screen',
                opacity: paint.opacity * 0.28,
              }}
            />
          )}

          {/* Subtle rim finish shading indicator (applied subtly to lower wheel band) */}
          {rimId !== 'silver' && !customPhoto && (
            <div
              className="pointer-events-none absolute inset-x-[20%] top-[52%] h-[22%] transition-colors duration-300"
              style={{
                background: `radial-gradient(16% 70% at 28% 50%, ${rimTintMap[rimId]}, transparent 75%), radial-gradient(16% 70% at 81% 48%, ${rimTintMap[rimId]}, transparent 75%)`,
                mixBlendMode: rimId === 'machined' ? 'screen' : 'multiply',
              }}
            />
          )}

          {/* Top & side studio vignette melts any edge softbox cleanly into #08090c */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(to bottom, #08090c 0%, rgba(8,9,12,0.75) 8%, rgba(8,9,12,0) 20%, rgba(8,9,12,0) 86%, #08090c 100%)',
            }}
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(to right, #08090c 0%, rgba(8,9,12,0) 10%, rgba(8,9,12,0) 90%, #08090c 100%)',
            }}
          />
          {/* Subtle corner vignette to keep bottom-right studio floor spotless */}
          <div
            className="pointer-events-none absolute bottom-0 right-0 h-20 w-24"
            style={{
              background:
                'radial-gradient(circle at 82% 82%, #08090c 0%, #08090c 42%, rgba(8,9,12,0) 80%)',
            }}
          />

          {/* Custom number plate badge */}
          {!customPhoto && plateStyle !== 'none' && plateText.trim().length > 0 && (
            <div
              className="pointer-events-none absolute flex items-center justify-center rounded-[2px] border border-black/40 shadow-[0_2px_8px_rgba(0,0,0,0.65)] transition-all duration-200"
              style={{
                left: `${car.platePos.x}%`,
                top: `${car.platePos.y}%`,
                transform: `translate(-50%, -50%) scale(${car.platePos.scale ?? 1}) skewY(${car.platePos.skewY ?? 0}deg)`,
                backgroundColor: plateCfg.bg,
                color: plateCfg.fg,
                minWidth: 'clamp(28px, 4.4vw, 52px)',
                padding: '1px 4px',
              }}
            >
              {plateCfg.band && (
                <span
                  className="mr-1 inline-block rounded-[1px] px-0.5 text-[clamp(5px,0.55vw,7px)] font-bold leading-tight text-white"
                  style={{ backgroundColor: plateCfg.band }}
                >
                  {plateCfg.label}
                </span>
              )}
              <span className="font-mono-num text-[clamp(6px,0.68vw,9px)] font-bold tracking-tight whitespace-nowrap">
                {plateText.toUpperCase().slice(0, 10)}
              </span>
            </div>
          )}

          {/* Realistic headlight glow layers */}
          {(headlightsOn || blinking) &&
            lights.map((pt, i) => (
              <div
                key={i}
                className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 ${
                  blinking ? 'animate-headlight-blink' : 'transition-opacity duration-300'
                }`}
                style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
              >
                {/* Outer soft halogen/LED atmospheric bloom */}
                <div
                  className="h-24 w-32 rounded-full blur-2xl"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(255,250,235,0.88) 0%, rgba(210,230,255,0.42) 38%, rgba(210,230,255,0) 75%)',
                    mixBlendMode: 'screen',
                  }}
                />
                {/* Hot projector core */}
                <div
                  className="absolute left-1/2 top-1/2 h-5 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full blur-sm"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(255,246,214,0.85) 55%, transparent 100%)',
                  }}
                />
                {/* Floor forward spill reflection */}
                <div
                  className="absolute left-1/2 top-[135%] h-14 w-32 -translate-x-1/2 rounded-full blur-xl opacity-45"
                  style={{
                    background:
                      'radial-gradient(ellipse, rgba(235,244,255,0.65) 0%, transparent 72%)',
                    mixBlendMode: 'screen',
                  }}
                />
              </div>
            ))}

          {/* Calibration crosshair markers when setting custom headlights */}
          {calibratingIndex !== null &&
            lights.map((pt, i) => (
              <div
                key={`cal-${i}`}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
              >
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-xs font-bold shadow-lg ${
                    calibratingIndex === i
                      ? 'border-white bg-red-500/80 text-white'
                      : 'border-white/70 bg-black/60 text-white/90'
                  }`}
                >
                  {i === 0 ? 'L' : 'R'}
                </div>
              </div>
            ))}
        </div>
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-zinc-500">
          <CarFront className="h-20 w-20 stroke-[1.2]" />
          <p className="font-display text-lg text-zinc-300">
            {car.brand} {car.model}
          </p>
        </div>
      )}
    </div>
  );
};
