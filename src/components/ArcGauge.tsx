import React from 'react';

interface ArcGaugeProps {
  value: number;
  min?: number;
  max: number;
  unit: string;
  label?: string;
  accent: string;
  size?: number;
  tickStep?: number;
  tickDivisor?: number;
  warnThreshold?: number;
}

export const ArcGauge: React.FC<ArcGaugeProps> = ({
  value,
  min = 0,
  max,
  unit,
  label,
  accent,
  size = 300,
  tickStep = 40,
  tickDivisor = 1,
  warnThreshold,
}) => {
  const cx = 160;
  const cy = 160;
  const r = 128;
  const startAngle = 135; // degrees
  const sweepAngle = 270;

  const pct = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const activeAngle = startAngle + sweepAngle * pct;

  const polar = (deg: number, radius: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  };

  // Correct standard angle convention (0deg right, 90deg down)
  const polarStd = (deg: number, radius: number) => {
    const rad = (deg * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  };

  const arcPath = (a0: number, a1: number, radius: number) => {
    const p0 = polarStd(a0, radius);
    const p1 = polarStd(a1, radius);
    const largeArc = a1 - a0 > 180 ? 1 : 0;
    return `M ${p0.x.toFixed(2)} ${p0.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
  };

  const ticks: number[] = [];
  for (let t = min; t <= max; t += tickStep) {
    ticks.push(t);
  }

  const isWarning = warnThreshold !== undefined && value >= warnThreshold;
  const activeStroke = isWarning ? '#ef4444' : accent;
  const dotPos = polarStd(activeAngle, r);

  // avoid unused helper warning
  void polar;

  return (
    <div
      className="relative flex items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 320 320" className="h-full w-full overflow-visible">
        <defs>
          <filter id={`glow-${label ?? unit}`} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Background muted track arc */}
        <path
          d={arcPath(startAngle, startAngle + sweepAngle, r)}
          fill="none"
          stroke="rgba(255,255,255,0.10)"
          strokeWidth="12"
          strokeLinecap="round"
        />

        {/* Subtle inner scale ring */}
        <path
          d={arcPath(startAngle, startAngle + sweepAngle, r - 20)}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="1.5"
        />

        {/* Tick marks and labels */}
        {ticks.map((val) => {
          const frac = (val - min) / (max - min);
          const ang = startAngle + frac * sweepAngle;
          const pOuter = polarStd(ang, r - 12);
          const pInner = polarStd(ang, r - 24);
          const pText = polarStd(ang, r - 42);
          const display = Math.round((val / tickDivisor) * 10) / 10;
          const redTick = warnThreshold !== undefined && val >= warnThreshold;
          return (
            <g key={val}>
              <line
                x1={pOuter.x}
                y1={pOuter.y}
                x2={pInner.x}
                y2={pInner.y}
                stroke={redTick ? '#ef4444' : 'rgba(255,255,255,0.34)'}
                strokeWidth="2"
                strokeLinecap="round"
              />
              <text
                x={pText.x}
                y={pText.y}
                textAnchor="middle"
                dominantBaseline="middle"
                fill={redTick ? '#fca5a5' : 'rgba(255,255,255,0.58)'}
                fontSize="13"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="500"
              >
                {display}
              </text>
            </g>
          );
        })}

        {/* Active theme-colored glowing sweep */}
        {pct > 0.005 && (
          <path
            d={arcPath(startAngle, activeAngle, r)}
            fill="none"
            stroke={activeStroke}
            strokeWidth="12"
            strokeLinecap="round"
            filter={`url(#glow-${label ?? unit})`}
            className="transition-[stroke-dashoffset] duration-100"
          />
        )}

        {/* Glowing tip bead */}
        {pct > 0.01 && (
          <circle
            cx={dotPos.x}
            cy={dotPos.y}
            r="6"
            fill="#ffffff"
            filter={`url(#glow-${label ?? unit})`}
          />
        )}
      </svg>

      {/* Center Readout */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-3">
        <span className="font-display text-[56px] sm:text-[66px] font-medium leading-none tracking-tight text-white tabular-nums">
          {Math.round(value)}
        </span>
        <span className="mt-2 font-mono-num text-[12px] tracking-[0.22em] text-zinc-400 uppercase">
          {unit}
        </span>
        {label && (
          <span className="mt-1 text-[11px] tracking-[0.16em] text-zinc-500 uppercase">
            {label}
          </span>
        )}
      </div>
    </div>
  );
};
