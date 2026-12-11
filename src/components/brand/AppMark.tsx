import React from 'react';

interface AppMarkProps {
  size?: number;
  className?: string;
}

/**
 * Compact ALERTAYO Civic Emblem (Icon Mark for Headers, Sidebar, Mobile Dock & PWA).
 * Faithfully distills the official brand logo into a razor-sharp Liquid Glass porcelain squircle:
 * - Midnight-navy open circular arcs framing the mark
 * - Signature solid midnight-navy "A" triangle with crisp storm cloud + lightning bolt cutout
 * - Deep crimson brand accent dots echoing the ALERT / O crimson palette
 */
export const AppMark: React.FC<AppMarkProps> = ({ size = 40, className = '' }) => {
  const uid = React.useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 drop-shadow-[0_4px_12px_rgba(15,35,60,0.24)] ${className}`}
    >
      <defs>
        <linearGradient
          id={`alr-squircle-${uid}`}
          x1="8"
          y1="4"
          x2="88"
          y2="92"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#F6F9FC" />
          <stop offset="100%" stopColor="#E6EEF6" />
        </linearGradient>
        <linearGradient
          id={`alr-navy-${uid}`}
          x1="48"
          y1="24"
          x2="48"
          y2="72"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#1D334A" />
          <stop offset="100%" stopColor="#122336" />
        </linearGradient>
      </defs>

      {/* Luminous Porcelain-White Liquid Glass Squircle */}
      <rect
        x="2"
        y="2"
        width="92"
        height="92"
        rx="25"
        fill={`url(#alr-squircle-${uid})`}
        stroke="#FFFFFF"
        strokeWidth="2.5"
      />
      <rect
        x="3.25"
        y="3.25"
        width="89.5"
        height="89.5"
        rx="23.75"
        stroke="#1B2E43"
        strokeOpacity="0.12"
        strokeWidth="1.25"
      />

      {/* Top Open Circular Arc (Midnight Navy) */}
      <path
        d="M21 34 A31 31 0 0 1 75 34"
        stroke="#1B2E43"
        strokeWidth="3.6"
        strokeLinecap="round"
      />

      {/* Bottom Open Circular Arc (Deep Crimson Accent for instant brand recognition) */}
      <path
        d="M75 62 A31 31 0 0 1 21 62"
        stroke="#9B0F18"
        strokeWidth="3.6"
        strokeLinecap="round"
      />

      {/* Signature Solid Midnight-Navy Storm Triangle "A" */}
      <path
        d="M48 25.5 L71 67.5 H25 L48 25.5 Z"
        fill={`url(#alr-navy-${uid})`}
        strokeLinejoin="round"
      />

      {/* Crisp White Storm Cloud Cutout */}
      <path
        d="M39.5 53.5 H56.8 C59.8 53.5 62 51.4 62 48.7 C62 46.2 60.1 44.3 57.7 44 C57 40.3 53.7 37.6 49.8 37.6 C46.7 37.6 44 39.4 42.7 42 C42.1 41.8 41.4 41.7 40.7 41.7 C37.6 41.7 35.1 44.2 35.1 47.4 C35.1 50.8 36.9 53.5 39.5 53.5 Z"
        fill="#FFFFFF"
      />

      {/* Crisp White Jagged Lightning Bolt Emerging from Cloud */}
      <path
        d="M49.2 51.8 L44.3 60.5 H48.7 L45.8 68.5 L54.6 57.6 H49.8 L52.6 51.8 Z"
        fill="#FFFFFF"
      />
    </svg>
  );
};

interface AlertayoLogoLockupProps {
  variant?: 'mobile' | 'desktop';
  bare?: boolean;
  className?: string;
}

/**
 * Full Official ALERTAYO Brand Crest Lockup (Login Hero & Showcase).
 * Pixel-faithful scalable SVG reproduction of the official circular-arc wordmark:
 * - Top & bottom open midnight-navy circular arcs
 * - "ALERT" (crimson #9B0F18) + storm-cloud-lightning triangle "A" (#1B2E43) + "Y" (#1B2E43) + "O" (#9B0F18)
 * - "DISASTER PREPAREDNESS • WEATHER ALERT" tracked subtitle
 */
export const AlertayoLogoLockup: React.FC<AlertayoLogoLockupProps> = ({
  variant = 'desktop',
  bare = false,
  className = '',
}) => {
  const isMobile = variant === 'mobile';
  const svgEl = (
    <svg
      viewBox="0 0 420 176"
      fill="none"
      role="img"
      aria-label="ALERTAYO — Disaster Preparedness • Weather Alert"
      className={isMobile ? 'h-auto w-[264px]' : 'h-auto w-[348px]'}
    >
      {/* Top Open Circular Arc */}
      <path
        d="M126 48 A98 98 0 0 1 294 48"
        stroke="#1B2E43"
        strokeWidth="3.6"
        strokeLinecap="butt"
      />

      {/* Bottom Open Circular Arc */}
      <path
        d="M294 122 A98 98 0 0 1 126 122"
        stroke="#1B2E43"
        strokeWidth="3.6"
        strokeLinecap="butt"
      />

      {/* Wordmark Group mathematically centered on x=210 inside circular arcs */}
      <g transform="translate(-15, -6)">
        {/* Wordmark: A L E R T (Deep Crimson #9B0F18) */}
        <text
          x="241"
          y="100"
          textAnchor="end"
          fill="#9B0F18"
          fontFamily="var(--font-display), 'Plus Jakarta Sans', system-ui, sans-serif"
          fontSize="43"
          fontWeight="800"
          letterSpacing="5.5"
        >
          ALERT
        </text>

        {/* Iconic Midnight-Navy Storm Triangle "A" */}
        <g transform="translate(245, 65)">
          <path d="M21 1.5 L41.5 35.5 H0.5 L21 1.5 Z" fill="#1B2E43" />
          {/* Fluffy White Storm Cloud */}
          <path
            d="M13.8 25.2 H28.2 C30.6 25.2 32.5 23.4 32.5 21.1 C32.5 19 30.9 17.4 28.9 17.1 C28.3 14.1 25.6 11.9 22.3 11.9 C19.8 11.9 17.6 13.4 16.5 15.5 C16 15.3 15.4 15.2 14.8 15.2 C12.2 15.2 10.2 17.3 10.2 19.9 C10.2 22.8 11.7 25.2 13.8 25.2 Z"
            fill="#FFFFFF"
          />
          {/* Crisp White Lightning Bolt */}
          <path
            d="M21.8 23.8 L17.9 30.6 H21.4 L19.1 36.2 L26.2 28.4 H22.4 L24.6 23.8 Z"
            fill="#FFFFFF"
          />
        </g>

        {/* Y (Midnight Navy #1B2E43) */}
        <text
          x="293"
          y="100"
          fill="#1B2E43"
          fontFamily="var(--font-display), 'Plus Jakarta Sans', system-ui, sans-serif"
          fontSize="43"
          fontWeight="800"
        >
          Y
        </text>

        {/* O (Deep Crimson #9B0F18) */}
        <text
          x="331"
          y="100"
          fill="#9B0F18"
          fontFamily="var(--font-display), 'Plus Jakarta Sans', system-ui, sans-serif"
          fontSize="43"
          fontWeight="800"
        >
          O
        </text>
      </g>

      {/* Subtitle: DISASTER PREPAREDNESS • WEATHER ALERT */}
      <text
        x="210"
        y="113"
        textAnchor="middle"
        fill="#1B2E43"
        fontFamily="var(--font-sans), 'Inter Tight', system-ui, sans-serif"
        fontSize="9.8"
        fontWeight="600"
        letterSpacing="2.45"
      >
        DISASTER PREPAREDNESS • WEATHER ALERT
      </text>
    </svg>
  );

  if (bare) {
    return <div className={`inline-flex items-center justify-center ${className}`}>{svgEl}</div>;
  }

  return (
    <div
      className={`inline-flex items-center justify-center rounded-[28px] border border-white/85 bg-white/95 shadow-[0_18px_44px_-8px_rgba(15,35,60,0.34),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-xl dark:border-white/20 dark:bg-[#f8fafc]/95 ${
        isMobile ? 'px-5 py-3.5' : 'px-7 py-4'
      } ${className}`}
    >
      {svgEl}
    </div>
  );
};
