import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Lock,
  Radio,
  ShieldCheck,
} from 'lucide-react';
import { ListenButton } from '../accessibility/ListenButton';
import { useActiveBarangay } from '../../hooks/useActiveBarangay';
import { purokShortName } from '../../data/barangays';
import type { Advisory, AdvisoryFeedItem, AlertLevel, Language } from '../../types/domain';

export function getAdvisoryBannerGradient(level: AlertLevel | 'info'): string {
  if (level === 'red') {
    return 'linear-gradient(135deg, #450a0a 0%, #991b1b 52%, #b91c1c 100%)';
  }
  if (level === 'orange') {
    return 'linear-gradient(135deg, #0f2d4a 0%, #1e4b8a 45%, #9a5b13 100%)';
  }
  if (level === 'yellow') {
    return 'linear-gradient(135deg, #1e3a5f 0%, #2563eb 55%, #b45309 100%)';
  }
  if (level === 'normal') {
    return 'linear-gradient(135deg, #064e3b 0%, #15803d 55%, #16a34a 100%)';
  }
  return 'linear-gradient(135deg, #0f2d4a 0%, #1d4ed8 55%, #0284c7 100%)';
}

export function getAdvisoryLevelBadge(
  level: AlertLevel | 'info',
  isFil: boolean,
): string {
  if (level === 'red') return isFil ? 'RED WARNING (>30mm)' : 'RED WARNING (>30mm)';
  if (level === 'orange') return isFil ? 'ORANGE RAINFALL (24mm)' : 'ORANGE RAINFALL (24mm)';
  if (level === 'yellow') return isFil ? 'YELLOW ADVISORY (12mm)' : 'YELLOW ADVISORY (12mm)';
  if (level === 'normal') return isFil ? 'ALL-CLEAR • LIGTAS NA' : 'ALL-CLEAR • SAFE NORMAL';
  return isFil ? 'OPISYAL NA ABISO' : 'OFFICIAL BULLETIN';
}

interface LiveBannerCarouselProps {
  advisory: Advisory;
  advisoryFeed: AdvisoryFeedItem[];
  lang: Language;
  heading?: string;
  compact?: boolean;
  showVoice?: boolean;
  filterPuroks?: string[];
  purokOptions?: readonly string[];
  onTogglePurok?: (purok: string) => void;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export const LiveBannerCarousel: React.FC<LiveBannerCarouselProps> = ({
  advisory,
  advisoryFeed,
  lang,
  heading,
  compact = false,
  showVoice = false,
  filterPuroks,
  purokOptions,
  onTogglePurok,
  actionLabel,
  onAction,
  className = '',
}) => {
  const isFil = lang === 'fil';
  const barangay = useActiveBarangay();
  const allPurokCount = barangay.puroks.length;

  const slides = useMemo(() => {
    const filtered =
      filterPuroks && filterPuroks.length > 0 && !filterPuroks.includes('All')
        ? advisoryFeed.filter(
            (item) =>
              item.puroks.length >= allPurokCount ||
              item.puroks.some((p) => filterPuroks.includes(p)),
          )
        : advisoryFeed;

    const base = filtered.length > 0 ? filtered : advisoryFeed;
    if (base.length > 0) return base;

    return [
      {
        id: advisory.id,
        title: isFil ? advisory.titleFil : advisory.titleEn,
        level: advisory.level,
        sourceOrg: advisory.sourceOrg,
        timestamp: `${advisory.issuedTime} PHT`,
        status: 'active' as const,
        readOnly: false,
        puroks: advisory.affectedPuroks,
        messageEn: advisory.guidanceEn[0] ?? '',
        messageFil: advisory.guidanceFil[0] ?? '',
      },
    ];
  }, [advisory, advisoryFeed, filterPuroks, isFil, allPurokCount]);

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const safeIndex = index >= slides.length ? 0 : index;
  const current = slides[safeIndex] ?? slides[0];

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(id);
  }, [slides.length, paused]);

  const handlePrev = () => {
    setIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = () => {
    setIndex((prev) => (prev + 1) % slides.length);
  };

  const bannerGradient = getAdvisoryBannerGradient(current.level);
  const levelBadge = getAdvisoryLevelBadge(current.level, isFil);
  const bodyCopy = isFil ? current.messageFil : current.messageEn;
  const purokSummary =
    current.puroks.length >= allPurokCount
      ? isFil
        ? 'Lahat ng Purok'
        : 'All Puroks'
      : current.puroks.map((p) => purokShortName(barangay, p)).join(' & ');

  const statusPill =
    current.status === 'active'
      ? isFil
        ? 'Aktibo'
        : 'Live Active'
      : current.readOnly
        ? isFil
          ? 'Opisyal (Read-Only)'
          : 'Official Feed'
        : isFil
          ? 'Nakaraan'
          : 'Earlier';

  return (
    <section
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={`liquid-glass-card rounded-[28px] ${compact ? 'p-4' : 'p-5 lg:p-6'} ${className}`}
    >
      {/* Top Bar: Heading + Carousel Controls */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-info-soft)] text-[#1d4ed8] dark:text-[#60a5fa]">
            <Radio className="h-3.5 w-3.5" strokeWidth={2} />
          </span>
          <h2 className="truncate font-display text-[15px] font-semibold text-[var(--color-text-primary)] lg:text-[16.5px]">
            {heading ?? (isFil ? 'Live na Opisyal na Babala' : 'Latest Official Advisories')}
          </h2>
        </div>

        {slides.length > 1 && (
          <div className="flex shrink-0 items-center gap-1.5">
            <span className="mr-1 text-[11px] font-semibold text-[var(--color-text-muted)] tabular-nums">
              {safeIndex + 1}/{slides.length}
            </span>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous advisory banner"
              className="btn-tactile flex h-[28px] w-[28px] items-center justify-center rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)] hover:border-[#1d4ed8]/45"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next advisory banner"
              className="btn-tactile flex h-[28px] w-[28px] items-center justify-center rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)] hover:border-[#1d4ed8]/45"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Optional Purok Filter Row (Resident Live Alerts) */}
      {purokOptions && onTogglePurok && filterPuroks && (
        <div className="mt-3 flex items-center gap-1.5">
          {purokOptions.map((purok) => {
            const active = filterPuroks.includes(purok);
            return (
              <button
                key={purok}
                type="button"
                onClick={() => {
                  onTogglePurok(purok);
                  setIndex(0);
                }}
                className={`btn-tactile flex h-[28px] flex-1 items-center justify-center rounded-full text-[11px] font-semibold transition-colors ${
                  active
                    ? 'bg-[#0f2d4a] text-white dark:bg-white dark:text-[#0f172a]'
                    : 'bg-[var(--color-surface-pill)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                {purok}
              </button>
            );
          })}
        </div>
      )}

      {/* Animated Color-Coded Banner Card */}
      <div className="relative mt-3.5 overflow-hidden rounded-[22px]">
        <AnimatePresence mode="wait" initial={false}>
          <m.div
            key={current.id}
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -18 }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
            className={`relative overflow-hidden rounded-[22px] text-white shadow-md ${
              compact ? 'p-4' : 'p-5'
            }`}
            style={{ background: bannerGradient }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-7 -top-7 h-28 w-28 rounded-full bg-white/15 blur-2xl"
            />
            <div className="relative z-10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/18 px-2.5 py-0.5 text-[10.5px] font-bold tracking-wide backdrop-blur-sm">
                  {current.readOnly ? (
                    <Lock className="h-3 w-3 shrink-0" />
                  ) : (
                    <ShieldCheck className="h-3 w-3 shrink-0" />
                  )}
                  <span>{levelBadge}</span>
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="rounded-full bg-black/20 px-2.5 py-0.5 text-[10px] font-semibold text-white/95">
                    {statusPill}
                  </span>
                  {showVoice && (
                    <ListenButton
                      id={`carousel-voice-${current.id}`}
                      text={`${current.title}. ${bodyCopy}`}
                      lang={lang}
                      variant="glass"
                    />
                  )}
                </div>
              </div>

              <h3 className="mt-2.5 font-display text-[16px] font-bold leading-snug tracking-tight lg:text-[18px]">
                {current.title}
              </h3>

              <div className="mt-0.5 text-[11.5px] font-medium text-white/85">
                {current.sourceOrg} • {purokSummary}
              </div>

              <p className="mt-2.5 text-[12.5px] leading-relaxed text-white/95 lg:text-[13px]">
                {bodyCopy}
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-2.5 text-[10.5px] font-semibold text-white/90 tabular-nums">
                <span>
                  {advisory.issuedDate} • {current.timestamp}
                </span>
                <span>
                  {`${isFil ? barangay.waterway.nameFil : barangay.waterway.nameEn}: ${advisory.riverLevelM.toFixed(1)}m (${advisory.riverTrend})`}
                </span>
              </div>
            </div>
          </m.div>
        </AnimatePresence>
      </div>

      {/* Bottom Dot Indicators & Optional Action CTA */}
      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5" role="tablist" aria-label="Advisory slides">
          {slides.map((slide, idx) => {
            const active = idx === safeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Show advisory ${idx + 1}: ${slide.title}`}
                onClick={() => setIndex(idx)}
                className={`h-2 rounded-full transition-all duration-200 ${
                  active
                    ? 'w-6 bg-[#0f2d4a] dark:bg-white'
                    : 'w-2 bg-[var(--color-border-input)] hover:bg-[var(--color-text-muted)]'
                }`}
              />
            );
          })}
        </div>

        {actionLabel && onAction && (
          <button
            type="button"
            onClick={onAction}
            className="btn-tactile inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#1d4ed8] hover:underline dark:text-[#60a5fa]"
          >
            <span>{actionLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </section>
  );
};
