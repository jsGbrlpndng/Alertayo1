import React, { Suspense, lazy, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { m } from 'motion/react';
import { AlertCircle, ChevronRight, CloudSun, PhoneCall, ShieldCheck } from 'lucide-react';
import { ResidentShell } from '../../components/layout/ResidentShell';
import { StormOrb } from '../../components/atmosphere/StormOrb';
import { ListenButton } from '../../components/accessibility/ListenButton';
import { LiveBannerCarousel } from '../../components/advisory/LiveBannerCarousel';
import { getCopy } from '../../data/i18n';
import { getEmergencyHotlines, getPurokFilterList } from '../../data/barangays';
import { useActiveBarangay } from '../../hooks/useActiveBarangay';
import { getIncidentSpotlight } from '../../utils/incidentSpotlight';
import { useAlertayoStore } from '../../store/useAlertayoStore';

const BarangaySafeMap = lazy(() =>
  import('../../components/map/BarangaySafeMap').then((mod) => ({
    default: mod.BarangaySafeMap,
  })),
);

const CARD_ENTER = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.28, ease: [0.23, 1, 0.32, 1] as const },
};

export const PublicHomePage: React.FC = () => {
  const navigate = useNavigate();
  const {
    lang,
    textScale,
    theme,
    calmMode,
    advisory,
    advisoryFeed,
    shelters,
    safeRoutes,
    selectedPuroks,
    togglePurokFilter,
    toggleCalmMode,
  } = useAlertayoStore();

  const [quickCode, setQuickCode] = useState(
    () => getIncidentSpotlight(useAlertayoStore.getState().incidents).sampleCodes[0] ?? '',
  );
  const barangay = useActiveBarangay();
  const incidentsForCode = useAlertayoStore((s) => s.incidents);
  const t = getCopy(lang, barangay);
  const EMERGENCY_HOTLINES = getEmergencyHotlines(barangay);
  const PUROK_LIST = getPurokFilterList(barangay);
  const gaugeLabel =
    lang === 'fil'
      ? barangay.waterway.gaugeLabel.replace('River Level Gauge', 'Sukatan ng Tubig sa Ilog')
      : barangay.waterway.gaugeLabel;
  const coveredCourt = shelters[0];
  const coveredPct = Math.round((coveredCourt.occupancy / coveredCourt.capacity) * 100);
  const voiceSummary = calmMode
    ? lang === 'fil'
      ? `Normal ang panahon sa ${barangay.officialName}. ${t.home.normalBody}`
      : `Weather is normal in ${barangay.officialName}. ${t.home.normalBody}`
    : lang === 'fil'
      ? `Babala mula sa ${barangay.officialName}: ${advisory.rainfallMm} millimeters ng ulan. Ang ${barangay.waterway.nameFil} ay nasa ${advisory.riverLevelM.toFixed(1)} metro. ${advisory.guidanceFil[0]} ${advisory.dangerNoteFil}`
      : `Official alert for ${barangay.officialName}: ${advisory.rainfallMm} millimeters per hour rainfall. ${barangay.waterway.nameEn} is at ${advisory.riverLevelM.toFixed(1)} meters and ${advisory.riverTrend}. ${advisory.guidanceEn[0]} ${advisory.dangerNoteEn}`;
  const isLargeAPlus = textScale === 'large';

  const handleQuickTrack = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickCode.trim().toUpperCase();
    navigate(`/track${cleaned ? `?code=${encodeURIComponent(cleaned)}` : ''}`);
  };

  return (
    <ResidentShell backdropVariant={calmMode ? 'calm' : 'storm'}>
      {/* ====================================================================
          MOBILE VIEW (< 1024px) — 100% Exact Penpot 01A + AC-03 A+ + Calm State
          ==================================================================== */}
      <div className="lg:hidden">
        {/* Hero Weather & Alert Block (Exact Penpot y=78..226px) */}
        <m.section {...CARD_ENTER} className="mt-5 px-1">
          <div className="flex items-start justify-between">
            <StormOrb size={44} calm={calmMode} />
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleCalmMode}
                title="Show calm weather view"
                className="liquid-glass-header-pill btn-tactile flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-medium text-white/90"
              >
                <CloudSun className="h-3 w-3" strokeWidth={1.7} />
                <span>{calmMode ? 'Storm' : 'Calm'}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="liquid-glass-header-pill btn-tactile flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold text-white"
              >
                <span>Staff</span>
              </button>
            </div>
          </div>

          <div className="mt-3.5">
            {calmMode ? (
              <>
                <h1 className="font-display tabular-nums text-[3.25rem] font-light leading-[1.04] tracking-[-0.03em] text-white">
                  28°
                </h1>
                <p className="mt-1.5 text-[14px] font-medium text-white/95">
                  {t.home.normalSub}
                </p>
              </>
            ) : (
              <>
                <h1 className="font-display tabular-nums text-[3.25rem] font-light leading-[1.04] tracking-[-0.03em] text-white">
                  {advisory.rainfallMm}mm
                </h1>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                  <span className="inline-flex items-center rounded-full bg-white/92 px-3 py-1 text-[13px] font-bold text-[#c2410c] shadow-xs dark:bg-[#1c1917]/85 dark:text-[#fb923c]">
                    {t.home.orangeWarning}
                  </span>
                  <div className="flex items-center gap-2 text-[12px] font-semibold text-[#fed7aa] tabular-nums drop-shadow-[0_1px_2px_rgba(15,23,42,0.45)]">
                    <span>{advisory.issuedTime}</span>
                    <ListenButton
                      id="home-mobile-voice"
                      text={voiceSummary}
                      lang={lang}
                      variant="glass"
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        </m.section>

        {/* Calm Weather Empty State Card (Exact Penpot Page 06 State) */}
        {calmMode ? (
          <m.section
            {...CARD_ENTER}
            className="liquid-glass-card mt-6 rounded-[28px] p-5"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#fbbf24] shadow-[0_0_20px_rgba(251,191,36,0.45)]">
                <ShieldCheck className="h-5 w-5 text-[#0f2d4a]" strokeWidth={1.8} />
              </div>
              <div>
                <h2 className="font-display text-[17px] font-bold text-[var(--color-text-primary)]">
                  {t.home.normalWeather}
                </h2>
                <p className="text-[12.5px] font-semibold text-[var(--color-success)]">
                  {t.home.normalSub}
                </p>
              </div>
            </div>
            <p className="mt-3.5 text-[13px] leading-relaxed text-[var(--color-text-secondary)]">
              {t.home.normalBody}
            </p>
            <button
              type="button"
              onClick={() => navigate('/preparedness')}
              className="btn-tactile mt-4 flex h-[44px] w-full items-center justify-center rounded-full bg-[#eff6ff] text-[12.5px] font-semibold text-[#1d4ed8] dark:bg-white/10 dark:text-[#60a5fa]"
            >
              {t.home.openGoBag}
            </button>
          </m.section>
        ) : isLargeAPlus ? (
          /* AC-03: Exact Penpot [STATE] A+ 125% Large-Text Simplified Mobile Flow (0 overflow @ 360px) */
          <div className="mt-5 space-y-4">
            <LiveBannerCarousel
              advisory={advisory}
              advisoryFeed={advisoryFeed}
              lang={lang}
              heading={lang === 'fil' ? 'Live na Opisyal na Babala' : 'Latest Official Advisories'}
              showVoice
              compact
            />

            <m.section {...CARD_ENTER} className="liquid-glass-card rounded-[28px] p-5">
              <p className="flex items-start gap-2 text-[0.85rem] font-semibold leading-snug text-[var(--color-danger-ink)]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
                <span>{lang === 'fil' ? advisory.dangerNoteFil : advisory.dangerNoteEn}</span>
              </p>
              <button
                type="button"
                onClick={() => navigate('/report')}
                className="btn-tactile btn-emergency-cta mt-4 flex min-h-[52px] w-full items-center justify-center rounded-full px-4 text-[0.95rem] font-bold"
              >
                {t.home.requestHelpCta}
              </button>
            </m.section>

            {/* Emergency Hotlines in A+ mode */}
            <m.section {...CARD_ENTER} className="liquid-glass-card rounded-[28px] p-5">
              <div className="flex items-center gap-2">
                <PhoneCall className="h-4.5 w-4.5 text-[var(--color-danger-ink)]" />
                <h2 className="font-display text-[1.05rem] font-bold text-[var(--color-text-primary)]">
                  {t.preparedness.hotlinesTitle}
                </h2>
              </div>
              <div className="mt-3 space-y-2.5">
                {EMERGENCY_HOTLINES.map((hl) => (
                  <a
                    key={hl.id}
                    href={hl.telHref}
                    className="btn-tactile flex items-center justify-between gap-3 rounded-[18px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-4 py-3"
                  >
                    <div className="min-w-0">
                      <div className="font-display text-[0.92rem] font-bold text-[var(--color-text-primary)]">
                        {hl.shortNameEn}
                      </div>
                      <div className="text-[0.82rem] font-semibold text-[#1d4ed8] tabular-nums dark:text-[#60a5fa]">
                        {hl.number}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-[var(--color-success-soft)] px-3 py-1.5 text-[0.8rem] font-bold text-[var(--color-success)]">
                      {t.preparedness.callNow}
                    </span>
                  </a>
                ))}
              </div>
            </m.section>

            <m.section {...CARD_ENTER} className="liquid-glass-card rounded-[28px] p-5">
              <h2 className="font-display text-[1.05rem] font-bold text-[var(--color-text-primary)]">
                {t.home.evacuationShelters}
              </h2>
              <p className="mt-2 font-display text-[0.95rem] font-semibold text-[var(--color-text-primary)]">
                {coveredCourt.name}
              </p>
              <p className="mt-1 text-[0.85rem] font-semibold text-[var(--color-success)] tabular-nums">
                {coveredCourt.occupancy} / {coveredCourt.capacity} • {t.home.statusOpen} ({coveredPct}%)
              </p>
              <button
                type="button"
                onClick={() => navigate('/map')}
                className="btn-tactile mt-4 flex min-h-[52px] w-full items-center justify-center rounded-full bg-[#0f2d4a] px-4 text-[0.95rem] font-bold text-white dark:bg-white dark:text-[#0f172a]"
              >
                {t.home.viewMap}
              </button>
            </m.section>
          </div>
        ) : (
          /* Standard Penpot [LIQUID LIGHT / DARK] 01 / Public Home Mobile Layout */
          <div className="mt-6 space-y-4">
            {/* 2-Column Bento KPI Row (Exact Penpot 166x134px r=26 cards) */}
            <div className="grid grid-cols-2 gap-3.5">
              {/* Covered Court Card */}
              <m.button
                {...CARD_ENTER}
                type="button"
                onClick={() => navigate('/map')}
                className="liquid-glass-card btn-tactile flex flex-col justify-between rounded-[26px] p-4 text-left"
              >
                <span className="text-[12px] font-medium text-[var(--color-text-muted)]">
                  {coveredCourt.shortName}
                </span>
                <div className="mt-2 font-display tabular-nums text-[30px] font-medium leading-none tracking-[-0.02em] text-[var(--color-text-primary)]">
                  {coveredPct}%
                </div>
                <div className="mt-3.5 flex items-center gap-2.5">
                  <span className="text-[12px] font-medium text-[var(--color-success)]">
                    {t.home.statusOpen}
                  </span>
                  <div className="h-[10px] flex-1 overflow-hidden rounded-full bg-[var(--color-border-subtle)]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${coveredPct}%`,
                        background:
                          'linear-gradient(90deg, #22c55e 0%, #fbbf24 55%, #ef4444 100%)',
                      }}
                    />
                  </div>
                </div>
              </m.button>

              {/* Waterway Gauge Card with Animated Wave Shimmer */}
              <m.div
                {...CARD_ENTER}
                className="liquid-glass-card flex flex-col justify-between rounded-[26px] p-4"
              >
                <span className="text-[12px] font-medium text-[var(--color-text-muted)]">
                  {t.home.sanIsidroRiver}
                </span>
                <div className="mt-2 font-display tabular-nums text-[30px] font-medium leading-none tracking-[-0.02em] text-[var(--color-text-primary)]">
                  {advisory.riverLevelM.toFixed(1)}m
                </div>
                <div className="mt-1 text-[10px] font-medium text-[var(--color-text-muted)]">
                  {gaugeLabel}
                </div>
                <div className="mt-2 flex items-center gap-2.5">
                  <span className="text-[12px] font-medium text-[var(--color-warning-ink)]">
                    {t.home.statusRising}
                  </span>
                  <div className="relative h-[10px] flex-1 overflow-hidden rounded-full bg-[#e2e8f0] dark:bg-white/10">
                    <div
                      className="relative h-full overflow-hidden rounded-full"
                      style={{
                        width: '72%',
                        background: 'linear-gradient(90deg, #60a5fa 0%, #f59e0b 100%)',
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="animate-river-shimmer absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent"
                      />
                    </div>
                  </div>
                </div>
              </m.div>
            </div>

            {/* Live Public Banner Preview (Cards) Carousel — Replaces static Purok Evacuation Guidance */}
            <LiveBannerCarousel
              advisory={advisory}
              advisoryFeed={advisoryFeed}
              lang={lang}
              heading={lang === 'fil' ? 'Live na Opisyal na Babala' : 'Latest Official Advisories'}
              filterPuroks={selectedPuroks}
              purokOptions={PUROK_LIST.slice(0, 6)}
              onTogglePurok={togglePurokFilter}
              showVoice
              compact
            />

            {/* 1-Tap Emergency Hotlines Card directly on Live Alerts */}
            <m.section {...CARD_ENTER} className="liquid-glass-card rounded-[28px] p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-danger-soft)] text-[var(--color-danger-ink)]">
                    <PhoneCall className="h-3.5 w-3.5" strokeWidth={2} />
                  </span>
                  <h2 className="font-display text-[15px] font-semibold text-[var(--color-text-primary)]">
                    {t.preparedness.hotlinesTitle}
                  </h2>
                </div>
                <span className="text-[10.5px] font-semibold text-[var(--color-success)]">
                  24/7 Direct Dial
                </span>
              </div>

              <div className="mt-3 space-y-2">
                {EMERGENCY_HOTLINES.map((hl) => (
                  <a
                    key={hl.id}
                    href={hl.telHref}
                    className="btn-tactile flex items-center justify-between gap-2 rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-display text-[13px] font-semibold text-[var(--color-text-primary)]">
                        {hl.shortNameEn}
                      </div>
                      <div className="text-[11px] text-[var(--color-text-muted)] tabular-nums">
                        {hl.displaySub}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-[var(--color-success-soft)] px-3 py-1 text-[11px] font-bold text-[var(--color-success)]">
                      {t.preparedness.callNow}
                    </span>
                  </a>
                ))}
              </div>
            </m.section>

            {/* Evacuation Shelters Card (Exact Penpot 346x178px r=28) */}
            <m.section {...CARD_ENTER} className="liquid-glass-card rounded-[28px] p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-[15px] font-semibold text-[var(--color-text-primary)]">
                  {t.home.evacuationShelters}
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('/map')}
                  className="btn-tactile flex items-center gap-0.5 text-[12px] font-semibold text-[#1d4ed8] dark:text-[#60a5fa]"
                >
                  <span>{t.home.viewMap}</span>
                  <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} />
                </button>
              </div>

              <div className="mt-3.5 divide-y divide-[var(--color-border-subtle)]">
                {shelters.map((shelter) => {
                  const pct = Math.round((shelter.occupancy / shelter.capacity) * 100);
                  const statusLabel =
                    shelter.status === 'full'
                      ? t.home.statusFull
                      : shelter.status === 'nearly_full'
                        ? `${pct}%`
                        : t.home.statusOpen;
                  const statusColor =
                    shelter.status === 'full'
                      ? 'text-[var(--color-danger-ink)]'
                      : shelter.status === 'nearly_full'
                        ? 'text-[var(--color-warning-ink)]'
                        : 'text-[var(--color-success)]';

                  return (
                    <button
                      key={shelter.id}
                      type="button"
                      onClick={() => {
                        useAlertayoStore.getState().setSelectedShelterId(shelter.id);
                        navigate('/map');
                      }}
                      className="btn-tactile flex w-full items-center justify-between py-2.5 text-left first:pt-0 last:pb-0"
                    >
                      <span className="text-[13px] font-medium text-[var(--color-text-primary)]">
                        {shelter.shortName}
                      </span>
                      <div className="flex items-center gap-5 tabular-nums">
                        <span className="text-[12px] text-[var(--color-text-muted)]">
                          {shelter.occupancy} / {shelter.capacity}
                        </span>
                        <span className={`min-w-[34px] text-right text-[12px] font-semibold ${statusColor}`}>
                          {statusLabel}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </m.section>
          </div>
        )}
      </div>

      {/* ====================================================================
          DESKTOP VIEW (>= 1024px) — 100% Exact Penpot 01B 1440x960 Bento Grid
          ==================================================================== */}
      <div className="hidden lg:block">
        {/* Top Hero Strip (Exact Penpot y=124..340px) */}
        <m.section
          {...CARD_ENTER}
          className="mt-7 flex items-end justify-between gap-8 px-2"
        >
          <div>
            <StormOrb size={62} calm={calmMode} />
            <div className="mt-5 font-display tabular-nums text-[72px] font-light leading-[0.98] tracking-[-0.03em] text-white">
              {calmMode ? '28°' : `${advisory.rainfallMm}mm`}
            </div>
            <h1
              className={`mt-2 font-display text-[22px] font-bold tracking-[-0.01em] ${
                calmMode
                  ? 'text-white drop-shadow-[0_1px_3px_rgba(15,45,74,0.35)]'
                  : 'text-[#c2410c] drop-shadow-[0_1px_1px_rgba(255,255,255,0.65)] dark:text-[#fb923c] dark:drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]'
              }`}
            >
              {calmMode ? t.home.normalSub : t.home.orangeWarningFull}
            </h1>
            <p
              className={`mt-1 text-[13.5px] font-semibold ${
                calmMode
                  ? 'text-white/95 drop-shadow-[0_1px_2px_rgba(15,45,74,0.38)] dark:text-[#c2cbd8]'
                  : 'text-[#9a3412] drop-shadow-[0_1px_1px_rgba(255,255,255,0.55)] dark:text-[#fdba74] dark:drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]'
              }`}
            >
              {advisory.sourceOrg} &nbsp;•&nbsp; Issued {advisory.issuedTime} PHT &nbsp;•&nbsp;{' '}
              {advisory.issuedDate}
            </p>
          </div>

          <div className="flex flex-col items-end gap-3 pb-1">
            <div className="flex items-center gap-2">
              <ListenButton
                id="home-desktop-voice"
                text={voiceSummary}
                lang={lang}
                variant="glass"
              />
              <button
                type="button"
                onClick={toggleCalmMode}
                className="liquid-glass-header-pill btn-tactile flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11.5px] font-medium text-white/95 hover:bg-white/30"
              >
                <CloudSun className="h-3.5 w-3.5" strokeWidth={1.7} />
                <span>{calmMode ? 'Show Storm Warning' : 'Show Calm Weather'}</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => navigate('/report')}
              className="btn-tactile btn-emergency-cta flex h-[56px] w-[304px] items-center justify-center rounded-full text-[15px] font-semibold"
            >
              {t.home.requestHelpCta}
            </button>
          </div>
        </m.section>

        {/* 3-Column Bento Grid (Exact Penpot 428px | 480px | 388px proportions) */}
        <div className="mt-7 grid grid-cols-[428px_1fr_388px] gap-6">
          {/* LEFT COLUMN: 2x KPI Tiles + Purok Evacuation Guidance */}
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-5">
              {/* Covered Court 204x156 */}
              <m.button
                {...CARD_ENTER}
                type="button"
                onClick={() => navigate('/map')}
                className="liquid-glass-card btn-tactile flex h-[156px] flex-col justify-between rounded-[28px] p-5 text-left hover:-translate-y-0.5"
              >
                <span className="text-[13px] font-medium text-[var(--color-text-muted)]">
                  {coveredCourt.shortName}
                </span>
                <div className="font-display tabular-nums text-[34px] font-medium leading-none tracking-[-0.02em] text-[var(--color-text-primary)]">
                  {coveredPct}%
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[13px] font-medium text-[var(--color-success)]">
                    {t.home.statusOpen}
                  </span>
                  <div className="h-[10px] flex-1 overflow-hidden rounded-full bg-[var(--color-border-subtle)]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${coveredPct}%`,
                        background:
                          'linear-gradient(90deg, #22c55e 0%, #fbbf24 55%, #ef4444 100%)',
                      }}
                    />
                  </div>
                </div>
              </m.button>

              {/* Waterway Gauge 204x156 */}
              <m.div
                {...CARD_ENTER}
                className="liquid-glass-card flex h-[156px] flex-col justify-between rounded-[28px] p-5"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[13px] font-medium text-[var(--color-text-muted)]">
                    {t.home.sanIsidroRiver}
                  </span>
                </div>
                <div>
                  <div className="font-display tabular-nums text-[34px] font-medium leading-none tracking-[-0.02em] text-[var(--color-text-primary)]">
                    {advisory.riverLevelM.toFixed(1)}m
                  </div>
                  <div className="mt-1 text-[10.5px] font-medium text-[var(--color-text-muted)]">
                    {gaugeLabel}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[13px] font-medium text-[var(--color-warning-ink)]">
                    {t.home.statusRising}
                  </span>
                  <div className="relative h-[10px] flex-1 overflow-hidden rounded-full bg-[#e2e8f0] dark:bg-white/10">
                    <div
                      className="relative h-full overflow-hidden rounded-full"
                      style={{
                        width: '70%',
                        background: 'linear-gradient(90deg, #60a5fa 0%, #f59e0b 100%)',
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="animate-river-shimmer absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent"
                      />
                    </div>
                  </div>
                </div>
              </m.div>
            </div>

            {/* Live Public Banner Preview (Cards) Carousel — Replaces static Purok Evacuation Guidance */}
            <LiveBannerCarousel
              advisory={advisory}
              advisoryFeed={advisoryFeed}
              lang={lang}
              heading={lang === 'fil' ? 'Live na Opisyal na Babala' : 'Latest Official Advisories'}
              filterPuroks={selectedPuroks}
              purokOptions={PUROK_LIST}
              onTogglePurok={togglePurokFilter}
              showVoice
              className="flex-1"
            />
          </div>

          {/* MIDDLE COLUMN: Barangay Safe Routes Mini-Map Card (480x532 r=30) */}
          <m.section
            {...CARD_ENTER}
            className="liquid-glass-card flex flex-col rounded-[30px] p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-[18px] font-semibold text-[var(--color-text-primary)]">
                {t.home.safeRoutesCardTitle}
              </h2>
              <button
                type="button"
                onClick={() => navigate('/map')}
                className="btn-tactile text-[12px] font-semibold text-[#1d4ed8] hover:underline dark:text-[#60a5fa]"
              >
                {t.home.openMap}
              </button>
            </div>

            <div className="mt-4 h-[338px] overflow-hidden rounded-[20px] border border-[var(--color-border-subtle)]">
              <Suspense
                fallback={
                  <div className="flex h-full items-center justify-center bg-[var(--color-surface-subtle)] text-[12px] text-[var(--color-text-muted)]">
                    Loading map…
                  </div>
                }
              >
                <BarangaySafeMap
                  shelters={shelters}
                  routes={safeRoutes}
                  theme={theme}
                  compact
                  onSelectShelter={(id) => {
                    useAlertayoStore.getState().setSelectedShelterId(id);
                    navigate('/map');
                  }}
                  className="h-full w-full"
                />
              </Suspense>
            </div>

            {/* Route Status Legend (Exact Penpot 3 rows below map) */}
            <div className="mt-4 space-y-2.5">
              {safeRoutes.map((route) => {
                const pillColor =
                  route.status === 'passable'
                    ? 'text-[var(--color-success)]'
                    : route.status === 'caution'
                      ? 'text-[var(--color-warning-ink)]'
                      : 'text-[var(--color-danger-ink)]';
                const dotColor =
                  route.status === 'passable'
                    ? 'bg-[#15803d]'
                    : route.status === 'caution'
                      ? 'bg-[#d97706]'
                      : 'bg-[#dc2626]';
                const label =
                  route.status === 'passable'
                    ? t.map.passable
                    : route.status === 'caution'
                      ? t.map.caution
                      : t.map.flooded;

                return (
                  <div
                    key={route.id}
                    className="flex items-center justify-between text-[13px]"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className={`h-2.5 w-2.5 rounded-full ${dotColor}`} />
                      <span className="font-medium text-[var(--color-text-primary)]">
                        {route.shortName}
                      </span>
                    </div>
                    <span className={`text-[12px] font-semibold ${pillColor}`}>
                      {label}
                    </span>
                  </div>
                );
              })}
            </div>
          </m.section>

          {/* RIGHT COLUMN: Evacuation Centers (388x294) + Track Report (388x214) */}
          <div className="flex flex-col gap-6">
            <m.section
              {...CARD_ENTER}
              className="liquid-glass-card rounded-[30px] p-6"
            >
              <h2 className="font-display text-[18px] font-semibold text-[var(--color-text-primary)]">
                {t.home.evacuationCenters}
              </h2>

              <div className="mt-4 space-y-4">
                {shelters.map((shelter) => {
                  const pct = Math.round((shelter.occupancy / shelter.capacity) * 100);
                  const statusLabel =
                    shelter.status === 'full'
                      ? t.home.statusFull
                      : shelter.status === 'nearly_full'
                        ? `${pct}%`
                        : t.home.statusOpen;
                  const statusColor =
                    shelter.status === 'full'
                      ? 'text-[var(--color-danger-ink)]'
                      : shelter.status === 'nearly_full'
                        ? 'text-[var(--color-warning-ink)]'
                        : 'text-[var(--color-success)]';

                  return (
                    <button
                      key={shelter.id}
                      type="button"
                      onClick={() => {
                        useAlertayoStore.getState().setSelectedShelterId(shelter.id);
                        navigate('/map');
                      }}
                      className="btn-tactile flex w-full items-center justify-between rounded-[16px] px-2 py-1 text-left hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                    >
                      <div>
                        <div className="font-display text-[14px] font-semibold text-[var(--color-text-primary)]">
                          {shelter.name}
                        </div>
                        <div className="mt-0.5 text-[12px] text-[var(--color-text-muted)] tabular-nums">
                          {shelter.occupancy} / {shelter.capacity} •{' '}
                          {shelter.status === 'full'
                            ? 'Senior Priority'
                            : `${shelter.families} families`}
                        </div>
                      </div>
                      <span className={`text-[13px] font-semibold tabular-nums ${statusColor}`}>
                        {statusLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </m.section>

            {/* Quick Track Report Card (388x214 r=30) */}
            <m.section
              {...CARD_ENTER}
              className="liquid-glass-card flex flex-1 flex-col justify-between rounded-[30px] p-6"
            >
              <div>
                <h2 className="font-display text-[18px] font-semibold text-[var(--color-text-primary)]">
                  {t.home.trackCardTitle}
                </h2>
                <p className="mt-1 text-[12px] text-[var(--color-text-muted)]">
                  {t.home.trackCardSub}
                </p>

                <form onSubmit={handleQuickTrack} className="mt-4 flex gap-2.5">
                  <input
                    type="text"
                    value={quickCode}
                    onChange={(e) => setQuickCode(e.target.value.toUpperCase())}
                    placeholder={getIncidentSpotlight(incidentsForCode).sampleCodes[0] ?? 'ALR-2026-0000'}
                    aria-label="Tracking Reference Code"
                    className="h-[46px] min-w-0 flex-1 rounded-[16px] border border-[#1d4ed8]/80 bg-[var(--color-surface-input)] px-3.5 font-display text-[15px] font-semibold uppercase tracking-wide text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/35"
                  />
                  <button
                    type="submit"
                    className="btn-tactile h-[46px] shrink-0 rounded-[16px] bg-[#0f2d4a] px-6 text-[13px] font-semibold text-white hover:bg-[#163a5f] dark:bg-white dark:text-[#0f172a]"
                  >
                    {t.home.checkBtn}
                  </button>
                </form>
              </div>

              <p className="mt-4 text-[12px] font-medium text-[var(--color-text-muted)]">
                {t.home.hotlinesInline}
              </p>
            </m.section>
          </div>
        </div>

        {/* Full-Width Emergency Hotlines Strip directly on Desktop Live Alerts */}
        <m.section
          {...CARD_ENTER}
          className="liquid-glass-card mt-6 rounded-[30px] p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-danger-soft)] text-[var(--color-danger-ink)]">
                <PhoneCall className="h-4 w-4" strokeWidth={2} />
              </span>
              <div>
                <h2 className="font-display text-[17px] font-semibold text-[var(--color-text-primary)]">
                  {t.preparedness.hotlinesTitle}
                </h2>
                <p className="text-[11.5px] text-[var(--color-text-muted)]">
                  {lang === 'fil'
                    ? `Direktang 24/7 na linya ng tulong para sa ${barangay.officialName} at San Pedro City`
                    : `Direct 24/7 emergency response numbers for ${barangay.officialName} & San Pedro City`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/preparedness')}
              className="btn-tactile text-[12px] font-semibold text-[#1d4ed8] hover:underline dark:text-[#60a5fa]"
            >
              {lang === 'fil' ? 'Tingnan ang Go-Bag at Gabay →' : 'Open Go-Bag & Guides →'}
            </button>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-4">
            {EMERGENCY_HOTLINES.map((hl) => (
              <a
                key={hl.id}
                href={hl.telHref}
                className="btn-tactile flex items-center justify-between gap-3 rounded-[20px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-5 py-4 hover:border-[#1d4ed8]/40"
              >
                <div className="min-w-0">
                  <div className="truncate font-display text-[14px] font-semibold text-[var(--color-text-primary)]">
                    {lang === 'fil' ? hl.nameFil : hl.nameEn}
                  </div>
                  <div className="mt-0.5 text-[12px] font-medium text-[var(--color-text-muted)] tabular-nums">
                    {hl.displaySub}
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-[var(--color-success-soft)] px-3.5 py-1.5 text-[12px] font-bold text-[var(--color-success)]">
                  {t.preparedness.callNow}
                </span>
              </a>
            ))}
          </div>
        </m.section>
      </div>
    </ResidentShell>
  );
};
