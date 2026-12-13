import React from 'react';
import { MarketColorMode } from '../types/stock';
import { getDirectionClasses, getSentimentTone } from '../utils/colorTheme';

interface SentimentGaugeProps {
  score: number;
  label: string;
  colorMode: MarketColorMode;
}

export const SentimentGauge: React.FC<SentimentGaugeProps> = ({
  score,
  label,
  colorMode,
}) => {
  const clamped = Math.max(0, Math.min(100, score));
  const tone = getSentimentTone(clamped);
  const toneStyle = getDirectionClasses(tone, colorMode);

  // Semi-circle geometry
  const cx = 110;
  const cy = 108;
  const r = 82;
  const circumference = Math.PI * r;
  const dashOffset = circumference * (1 - clamped / 100);

  // Endpoint indicator dot on the arc (180 deg = left, 0 deg = right)
  const angleRad = Math.PI * (1 - clamped / 100);
  const dotX = cx + r * Math.cos(angleRad);
  const dotY = cy - r * Math.sin(angleRad);

  const ticks = [0, 25, 50, 75, 100];

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-full max-w-[230px]">
        <svg
          viewBox="0 0 220 128"
          className="h-auto w-full overflow-visible"
          role="img"
          aria-label={`多空情緒分數 ${clamped} 分，${label}`}
        >
          <defs>
            <filter id="gaugeGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle tick marks */}
          {ticks.map((t) => {
            const a = Math.PI * (1 - t / 100);
            const x1 = cx + (r - 12) * Math.cos(a);
            const y1 = cy - (r - 12) * Math.sin(a);
            const x2 = cx + (r - 7) * Math.cos(a);
            const y2 = cy - (r - 7) * Math.sin(a);
            return (
              <line
                key={t}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#334155"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            );
          })}

          {/* Track arc */}
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            fill="none"
            stroke="#1F2937"
            strokeWidth="12"
            strokeLinecap="round"
          />

          {/* Active score arc */}
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            fill="none"
            stroke={toneStyle.hex}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{
              transition:
                'stroke-dashoffset 700ms cubic-bezier(0.22, 1, 0.36, 1), stroke 300ms ease',
            }}
          />

          {/* Glowing marker dot */}
          <circle
            cx={dotX}
            cy={dotY}
            r="6"
            fill="#0B0F19"
            stroke={toneStyle.hex}
            strokeWidth="3"
            filter="url(#gaugeGlow)"
            style={{ transition: 'all 700ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />

          {/* Scale endpoints */}
          <text
            x={cx - r}
            y={cy + 16}
            textAnchor="middle"
            className="fill-slate-500 text-[10px] font-medium"
          >
            0
          </text>
          <text
            x={cx}
            y={cy - r - 14}
            textAnchor="middle"
            className="fill-slate-500 text-[10px] font-medium"
          >
            50
          </text>
          <text
            x={cx + r}
            y={cy + 16}
            textAnchor="middle"
            className="fill-slate-500 text-[10px] font-medium"
          >
            100
          </text>
        </svg>

        {/* Center score readout */}
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex flex-col items-center">
          <div className="flex items-baseline gap-1">
            <span className="tabular-nums text-3xl font-bold tracking-tight text-slate-50">
              {clamped}
            </span>
            <span className="text-xs font-medium text-slate-500">/ 100</span>
          </div>
          <span
            className={`mt-1 inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${toneStyle.bg} ${toneStyle.border} ${toneStyle.text}`}
          >
            {label}
          </span>
        </div>
      </div>
    </div>
  );
};
