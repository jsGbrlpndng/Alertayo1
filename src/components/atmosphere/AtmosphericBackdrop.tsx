import React from 'react';
import { WeatherRainCanvas } from './WeatherRainCanvas';
import type { AlertLevel, ThemeMode } from '../../types/domain';

interface AtmosphericBackdropProps {
  variant: 'storm' | 'calm';
  alertLevel: AlertLevel;
  theme: ThemeMode;
  batterySaver?: boolean;
}

/**
 * Exact 5-Layer Penpot Atmospheric Stack:
 * 1. Full-bleed 5-stop Sky Gradient (Light exact Penpot / Dark Neutral Obsidian-Slate)
 * 2. Blurred Atmosphere Glow (blur 56px)
 * 3. Drifting Atmosphere Cloud (blur 42px, 30s GPU loop)
 * 4. Horizon Mist (blur 56px) + Subtle Topographical Contours SVG
 * 5. Lightweight Canvas Rain Layer
 */
export const AtmosphericBackdrop: React.FC<AtmosphericBackdropProps> = ({
  variant,
  alertLevel,
  theme,
  batterySaver = false,
}) => {
  const skyBackground =
    alertLevel === 'red'
      ? 'var(--sky-alert-red)'
      : variant === 'storm' && alertLevel !== 'normal'
        ? 'var(--sky-alert-orange)'
        : 'var(--sky-calm)';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden transition-colors duration-700"
      style={{ background: skyBackground }}
    >
      {/* Layer 2: Atmosphere Glow (Exact Penpot -30,-30 220x220 blur 56px) */}
      <div
        className="absolute -left-8 -top-8 h-[240px] w-[240px] rounded-full transition-opacity duration-700"
        style={{
          background:
            variant === 'storm' && alertLevel !== 'normal'
              ? 'var(--atmosphere-glow-color)'
              : theme === 'dark'
                ? 'rgba(56, 189, 248, 0.16)'
                : 'rgba(251, 191, 36, 0.30)',
          filter: 'blur(56px)',
        }}
      />

      {/* Layer 3: Slow-Drifting Atmosphere Cloud (Exact Penpot blur 42px) */}
      <div
        className="animate-cloud-drift absolute right-[-40px] top-[64px] h-[96px] w-[260px] rounded-full"
        style={{
          background: 'var(--atmosphere-cloud-color)',
          filter: 'blur(42px)',
        }}
      />

      {/* Layer 4: Horizon Mist (Exact Penpot y=226px, blur 56px) */}
      <div
        className="absolute -left-[60px] top-[224px] h-[180px] w-[calc(100%+120px)] rounded-full"
        style={{
          background: 'var(--horizon-mist-color)',
          filter: 'blur(56px)',
        }}
      />

      {/* Subtle Topographical Contours (Matching Penpot Topographical Contours Group) */}
      <svg
        className="absolute inset-x-0 top-0 h-[420px] w-full opacity-[0.14] dark:opacity-[0.07]"
        viewBox="0 0 1440 420"
        preserveAspectRatio="none"
        fill="none"
      >
        <path
          d="M-60 95 C260 40, 520 155, 860 92 C1120 44, 1300 110, 1500 74"
          stroke="#FFFFFF"
          strokeWidth="1.2"
          strokeDasharray="4 6"
        />
        <path
          d="M-40 168 C310 118, 620 228, 980 158 C1220 112, 1360 176, 1500 146"
          stroke="#FFFFFF"
          strokeWidth="1"
        />
        <path
          d="M-80 245 C240 200, 580 296, 940 226 C1180 178, 1340 242, 1520 218"
          stroke="#FFFFFF"
          strokeWidth="0.9"
          strokeOpacity="0.65"
        />
      </svg>

      {/* Layer 5: Dynamic Diagonal Rain Engine */}
      <WeatherRainCanvas
        level={variant === 'calm' ? 'normal' : alertLevel}
        theme={theme}
        paused={batterySaver}
      />
    </div>
  );
};
