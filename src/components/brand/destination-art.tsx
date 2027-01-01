'use client';

import { useId } from 'react';

const PALETTES: Record<string, [string, string, string]> = {
  Manali: ['#23252d', '#8c93a6', '#e9eaf0'],
  Goa: ['#2a2d33', '#9aa0a8', '#efe9e0'],
  Kashmir: ['#262a36', '#9aa0c4', '#ecebf5'],
  Rajasthan: ['#2e2b2a', '#a39a92', '#efe8df'],
};

export function DestinationArt({
  destination,
  height = 130,
}: {
  destination: string;
  height?: number;
}) {
  const uid = useId().replace(/:/g, '');
  const palette = PALETTES[destination] ?? ['#25252b', '#9a97b8', '#eceaf3'];
  const gradientId = `g${uid}`;
  const blurId = `bl${uid}`;
  const noiseId = `nz${uid}`;

  return (
    <svg
      viewBox={`0 0 400 ${height}`}
      preserveAspectRatio="xMidYMid slice"
      style={{ width: '100%', height, display: 'block' }}
      aria-hidden
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={palette[0]} />
          <stop offset=".6" stopColor={palette[1]} />
          <stop offset="1" stopColor={palette[2]} />
        </linearGradient>
        <filter id={blurId}>
          <feGaussianBlur stdDeviation="14" />
        </filter>
        <filter id={noiseId}>
          <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" />
          <feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .5 0" />
        </filter>
      </defs>
      <rect width="400" height={height} fill={`url(#${gradientId})`} />
      <circle
        cx="300"
        cy={height * 0.62}
        r={height * 0.28}
        fill={palette[2]}
        opacity=".75"
        filter={`url(#${blurId})`}
      />
      <ellipse
        cx="90"
        cy={height * 1.02}
        rx="190"
        ry={height * 0.34}
        fill={palette[0]}
        opacity=".7"
        filter={`url(#${blurId})`}
      />
      <ellipse
        cx="340"
        cy={height * 1.08}
        rx="170"
        ry={height * 0.3}
        fill={palette[0]}
        opacity=".55"
        filter={`url(#${blurId})`}
      />
      <rect width="400" height={height} filter={`url(#${noiseId})`} opacity=".07" />
    </svg>
  );
}
