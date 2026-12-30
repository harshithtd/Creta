import React, { useEffect, useState } from 'react';
import { NavDestination } from '../types';

interface MiniMapProps {
  destination: NavDestination;
  accent: string;
  compact?: boolean;
  zoom?: number;
  moving?: boolean;
  className?: string;
}

export const MiniMap: React.FC<MiniMapProps> = ({
  destination,
  accent,
  compact = false,
  zoom = 1,
  moving = true,
  className = '',
}) => {
  const [progress, setProgress] = useState(0.28);

  useEffect(() => {
    if (!moving) return;
    const id = window.setInterval(() => {
      setProgress((prev) => {
        const next = prev + 0.008;
        return next > 0.94 ? 0.12 : next;
      });
    }, 180);
    return () => window.clearInterval(id);
  }, [moving, destination.id]);

  // Interpolate vehicle position along route waypoints
  const pts = destination.waypoints;
  const scaled = progress * (pts.length - 1);
  const idx = Math.min(pts.length - 2, Math.floor(scaled));
  const localT = scaled - idx;
  const px = pts[idx][0] + (pts[idx + 1][0] - pts[idx][0]) * localT;
  const py = pts[idx][1] + (pts[idx + 1][1] - pts[idx][1]) * localT;

  const pathD = pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0]} ${p[1]}`)
    .join(' ');

  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-[#101318] ${className}`}
    >
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full transition-transform duration-300"
        style={{ transform: `scale(${zoom})` }}
      >
        {/* Base urban map ground */}
        <rect x="0" y="0" width="100" height="100" fill="#12151a" />

        {/* Subtle dark park zones */}
        <polygon points="56,6 92,10 86,34 52,28" fill="#172019" opacity="0.85" />
        <polygon points="4,36 28,42 20,68 2,62" fill="#172019" opacity="0.7" />
        <polygon points="62,62 96,58 94,94 58,92" fill="#151b1a" opacity="0.8" />

        {/* Minor street grid */}
        <g stroke="#212630" strokeWidth="1.2">
          <line x1="0" y1="20" x2="100" y2="30" />
          <line x1="0" y1="45" x2="100" y2="38" />
          <line x1="0" y1="70" x2="100" y2="62" />
          <line x1="0" y1="88" x2="100" y2="82" />
          <line x1="18" y1="0" x2="26" y2="100" />
          <line x1="42" y1="0" x2="36" y2="100" />
          <line x1="66" y1="0" x2="72" y2="100" />
          <line x1="84" y1="0" x2="88" y2="100" />
        </g>

        {/* Major arterial roads */}
        <g stroke="#2c3340" strokeWidth="2.8" strokeLinecap="round">
          <path d="M -5 82 L 45 64 L 105 22" fill="none" />
          <path d="M 10 -4 L 40 50 L 98 76" fill="none" />
          <path d="M -2 32 L 58 26 L 104 4" fill="none" />
        </g>

        {/* Subtle road name labels */}
        <g fill="#5b6475" fontSize={compact ? '4.1' : '3.2'} fontFamily="Manrope, sans-serif">
          <text x="58" y="21">Parkway North</text>
          <text x="8" y="54">Central Park</text>
          <text x="42" y="76">Mall Road</text>
          {!compact && <text x="64" y="68">Canal Bridge</text>}
          {!compact && <text x="12" y="16">West Blvd</text>}
        </g>

        {/* Route polyline glow + solid line */}
        <path
          d={pathD}
          fill="none"
          stroke={accent}
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.28"
        />
        <path
          d={pathD}
          fill="none"
          stroke={accent}
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Destination pin */}
        <g transform={`translate(${pts[pts.length - 1][0]}, ${pts[pts.length - 1][1]})`}>
          <circle r="3.4" fill="#ffffff" stroke={accent} strokeWidth="1.4" />
        </g>

        {/* Current Vehicle Marker */}
        <g transform={`translate(${px}, ${py})`}>
          <circle r="7.5" fill={accent} opacity="0.2" />
          <circle r="3.8" fill={accent} stroke="#ffffff" strokeWidth="1.3" />
        </g>
      </svg>
    </div>
  );
};
