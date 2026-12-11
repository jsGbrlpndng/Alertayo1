import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, m } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Download,
  Printer,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { ResponderShell } from '../../components/layout/ResponderShell';
import { LiveBannerCarousel } from '../../components/advisory/LiveBannerCarousel';
import { CITY_BARANGAYS } from '../../data/seedData';
import { useAlertayoStore } from '../../store/useAlertayoStore';
import { useLiveBarangaySummaries } from '../../hooks/useActiveBarangay';
import { getIncidentSpotlight } from '../../utils/incidentSpotlight';
import type { AugmentationRequest } from '../../types/domain';
import {
  buildAnonymizedSitRepCsv,
  triggerSitRepCsvDownload,
} from '../../utils/exportSitRep';

const SPRING_PILL = { type: 'spring' as const, bounce: 0, duration: 0.34 };

/**
 * Smooth number counter tween for live City KPI rollups (Batch 4 Motion Spec).
 */
const AnimatedNumber: React.FC<{ value: number; format?: (n: number) => string }> = ({
  value,
  format = (n) => n.toLocaleString(),
}) => {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const start = prevRef.current;
    const end = value;
    if (start === end) return;
    const duration = 360;
    const startTime = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(start + (end - start) * eased));
      if (t < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        prevRef.current = end;
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <span className="tabular-nums">{format(display)}</span>;
};

interface CdrrmoDashboardPageProps {
  defaultTab?: 'situation' | 'requests';
}

export const CdrrmoDashboardPage: React.FC<CdrrmoDashboardPageProps> = ({
  defaultTab = 'situation',
}) => {
  const navigate = useNavigate();
  const {
    lang,
    advisory,
    advisoryFeed,
    augmentationRequests,
    advanceAugmentationStatus,
    recordSitRepExport,
  } = useAlertayoStore();
  const isFil = lang === 'fil';
  const liveBarangays = useLiveBarangaySummaries();

  const activeTab: 'situation' | 'requests' = defaultTab;

  const [expandedBarangayId, setExpandedBarangayId] = useState<string | null>(null);
  const [reqFilter, setReqFilter] = useState<
    'All' | 'Pending' | 'Approved' | 'In Transit' | 'Delivered'
  >('All');

  const sitRepBoxRef = useRef<HTMLElement>(null);

  const toggleBarangayExpand = (id: string) => {
    setExpandedBarangayId((prev) => (prev === id ? null : id));
  };

  const setTab = (next: 'situation' | 'requests') => {
    navigate(next === 'requests' ? '/cdrrmo/requests' : '/cdrrmo/dashboard');
  };

  /* Live Aggregated City KPIs (all live barangays + San Pedro City rollups) */
  const sumOf = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((acc, x) => acc + f(x), 0);
  const liveOcc = sumOf(liveBarangays, (b) => b.evacuees);
  const liveCap = sumOf(liveBarangays, (b) => b.capacity);

  const cityOtherOcc = CITY_BARANGAYS.reduce((sum, b) => sum + b.evacuees, 0);
  const cityOtherActiveCap = CITY_BARANGAYS.filter((b) => b.evacuees > 0).reduce(
    (sum, b) => sum + b.capacity,
    0,
  );
  const totalCityEvacuees = liveOcc + cityOtherOcc;
  const totalCityCap = liveCap + cityOtherActiveCap;
  const cityEvacPct = Math.round((totalCityEvacuees / Math.max(1, totalCityCap)) * 100);

  const liveCriticalCount = sumOf(liveBarangays, (b) => b.criticalIncidents);
  const escalatedCriticalCount = liveCriticalCount + 1; // +1 Landayan boat dispatch
  /* Most urgent unverified report per live barangay (primary barangay first). */
  const escalatedLive = liveBarangays.flatMap((b) => {
    const c = getIncidentSpotlight(b.ops.incidents).critical;
    return c ? [{ barangay: b.profile, incident: c }] : [];
  });

  const openAugRequests = augmentationRequests.filter((r) => r.status !== 'Delivered');
  const filteredAugRequests =
    reqFilter === 'All'
      ? augmentationRequests
      : augmentationRequests.filter((r) => r.status === reqFilter);
  const reqCounts: Record<'All' | 'Pending' | 'Approved' | 'In Transit' | 'Delivered', number> = {
    All: augmentationRequests.length,
    Pending: augmentationRequests.filter((r) => r.status === 'Pending').length,
    Approved: augmentationRequests.filter((r) => r.status === 'Approved').length,
    'In Transit': augmentationRequests.filter((r) => r.status === 'In Transit').length,
    Delivered: augmentationRequests.filter((r) => r.status === 'Delivered').length,
  };
  const waterCriticalCount = liveBarangays.filter((b) => b.waterCritical).length;

  const liveImpassableCount = sumOf(liveBarangays, (b) => b.impassableRoutes);
  const cityClosedRoads = liveImpassableCount + 2; // +2 city lakeshore flooded roads
  const cityPassableRoads =
    14 + sumOf(liveBarangays, (b) => b.ops.safeRoutes.filter((r) => r.status === 'passable').length) - 1;

  const liveOpenShelters = sumOf(liveBarangays, (b) => b.openShelters);
  const totalOpenShelters = liveOpenShelters + 3; // + open centers in Landayan / San Antonio / Nueva
  const totalShelterCount =
    sumOf(liveBarangays, (b) => b.ops.shelters.length) +
    sumOf(CITY_BARANGAYS, (b) => b.shelterBreakdown?.length ?? 0);

  const primaryReq = filteredAugRequests[0];
  const secondaryReqs = filteredAugRequests.slice(1);

  const handleDownloadCsv = () => {
    const csv = buildAnonymizedSitRepCsv({
      advisory,
      liveBarangays,
      augmentationRequests,
      cityBarangays: CITY_BARANGAYS,
    });
    triggerSitRepCsvDownload(csv);
    recordSitRepExport('CSV');
  };

  const handlePrintPdf = () => {
    recordSitRepExport('PDF');
    setTimeout(() => {
      window.print();
    }, 120);
  };

  const getAlertColor = (lvl: string) => {
    if (lvl === 'red') return 'text-[var(--color-danger-ink)]';
    if (lvl === 'orange') return 'text-[var(--color-warning-ink)]';
    if (lvl === 'yellow') return 'text-[#ca8a04] dark:text-[#facc15]';
    return 'text-[var(--color-success)]';
  };

  const getAlertLabel = (lvl: string) => {
    if (lvl === 'red') return 'Red';
    if (lvl === 'orange') return 'Orange';
    if (lvl === 'yellow') return 'Yellow';
    if (lvl === 'normal') return 'Clear';
    return 'Info';
  };

  const getReqStatusColor = (status: AugmentationRequest['status']) => {
    if (status === 'Pending') return 'text-[var(--color-danger-ink)]';
    if (status === 'Approved') return 'text-[#1d4ed8] dark:text-[#60a5fa]';
    if (status === 'In Transit') return 'text-[var(--color-success)]';
    return 'text-[var(--color-text-muted)]';
  };

  const getReqBorderColor = (status: AugmentationRequest['status']) => {
    if (status === 'Pending') return 'border-[#b91c1c]';
    if (status === 'Approved') return 'border-[#1d4ed8]';
    if (status === 'In Transit') return 'border-[#15803d]';
    return 'border-[var(--color-border-subtle)]';
  };

  const rainfallSummaryLabel =
    advisory.level === 'red'
      ? 'Red (>30 mm/hr)'
      : advisory.level === 'orange'
        ? 'Orange (15–30 mm/hr)'
        : advisory.level === 'yellow'
          ? 'Yellow (7.5–15 mm/hr)'
          : 'Normal (Clear)';

  return (
    <>
      {/* Print-Only Official LGU SitRep Document (RA 10173 Anonymized PDF) */}
      <article className="hidden print:block print:bg-white print:p-8 print:text-black">
        <div className="border-b-2 border-slate-900 pb-4">
          <p className="text-[11px] font-bold tracking-widest uppercase text-slate-600">
            REPUBLIC OF THE PHILIPPINES • CITY OF SAN PEDRO, LAGUNA
          </p>
          <h1 className="mt-1 text-2xl font-bold">
            CITY SITUATION REPORT #04 — SAN PEDRO CDRRMO
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Generated via ALERTAYO Operations Hub • {advisory.issuedDate} • {advisory.issuedTime} PHT • Personal details removed (RA 10173)
          </p>
        </div>

        <section className="mt-5 grid grid-cols-4 gap-3 text-sm">
          <div className="rounded border border-slate-300 p-3">
            <div className="text-xs text-slate-500">Alert Level</div>
            <div className="mt-1 font-bold">{rainfallSummaryLabel}</div>
          </div>
          <div className="rounded border border-slate-300 p-3">
            <div className="text-xs text-slate-500">Total City Evacuees</div>
            <div className="mt-1 font-bold">
              {totalCityEvacuees.toLocaleString()} ({cityEvacPct}%)
            </div>
          </div>
          <div className="rounded border border-slate-300 p-3">
            <div className="text-xs text-slate-500">Escalated Critical</div>
            <div className="mt-1 font-bold">{escalatedCriticalCount} Incidents</div>
          </div>
          <div className="rounded border border-slate-300 p-3">
            <div className="text-xs text-slate-500">Personal Details</div>
            <div className="mt-1 font-bold">None Included</div>
          </div>
        </section>

        <section className="mt-6">
          <h2 className="text-sm font-bold uppercase tracking-wide">
            Barangay Status Rollup (Live + City)
          </h2>
          <table className="mt-2 w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-400">
                <th className="py-1.5">Barangay</th>
                <th className="py-1.5">Alert</th>
                <th className="py-1.5">Evacuees</th>
                <th className="py-1.5">Escalations</th>
              </tr>
            </thead>
            <tbody>
              {liveBarangays.map((lb) => (
                <tr key={lb.profile.id} className="border-b border-slate-200">
                  <td className="py-1.5 font-semibold">{lb.profile.shortLabel} (Live)</td>
                  <td className="py-1.5">{getAlertLabel(lb.ops.advisory.level)}</td>
                  <td className="py-1.5">
                    {lb.evacuees} / {lb.capacity} ({lb.occupancyPct}%)
                  </td>
                  <td className="py-1.5">
                    {lb.criticalIncidents} Crit •{' '}
                    {lb.waterCritical ? 'Low on Water' : 'Water OK'}
                  </td>
                </tr>
              ))}
              {CITY_BARANGAYS.map((b) => (
                <tr key={b.id} className="border-b border-slate-200">
                  <td className="py-1.5">{b.name}</td>
                  <td className="py-1.5">{getAlertLabel(b.alertLevel)}</td>
                  <td className="py-1.5">
                    {b.evacuees} / {b.capacity} (
                    {Math.round((b.evacuees / Math.max(1, b.capacity)) * 100)}%)
                  </td>
                  <td className="py-1.5">{b.escalationsLabel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="mt-6">
          <h2 className="text-sm font-bold uppercase tracking-wide">
            Augmentation Request Status
          </h2>
          <ul className="mt-2 space-y-1 text-xs">
            {augmentationRequests.map((req) => (
              <li key={req.id}>
                <strong>{req.code}</strong> — {req.barangayName}:{' '}
                {req.itemsDetail ?? req.summary} — <em>{req.status}</em> ({req.etaText})
              </li>
            ))}
          </ul>
        </section>
      </article>

      <div className="print:hidden">
        <ResponderShell
          title={
            activeTab === 'situation'
              ? isFil
                ? 'Kalagayan ng San Pedro CDRRMO'
                : 'CDRRMO Situation Hub'
              : isFil
                ? 'Hiling na Tulong at Ulat'
                : 'Barangay Requests & SitRep'
          }
          mobileSubline={
            isFil ? '27 Barangay • San Pedro' : 'City Operations Hub • 27 Brgys'
          }
        >
          {/* ====================================================================
              MOBILE VIEW (< 1024px) — Exact Penpot 04A 13A & 13B
              ==================================================================== */}
          <div className="lg:hidden">
            {/* Top Segmented Tab Pill (Exact Penpot 346x44 r=999) */}
            <div className="liquid-glass-card-strong mt-4 flex h-[44px] items-center rounded-full p-1">
              <button
                type="button"
                onClick={() => setTab('situation')}
                className={`btn-tactile relative flex h-full flex-1 items-center justify-center rounded-full text-[12px] transition-colors ${
                  activeTab === 'situation'
                    ? 'font-semibold text-white dark:text-[#0f172a]'
                    : 'font-medium text-[var(--color-text-primary)]'
                }`}
              >
                {activeTab === 'situation' && (
                  <m.span
                    layoutId="cdrrmo-mobile-tab"
                    transition={SPRING_PILL}
                    className="absolute inset-0 rounded-full bg-[#0f2d4a] dark:bg-white"
                  />
                )}
                <span className="relative z-10">
                  {isFil ? 'Kalagayan' : 'City Situation'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setTab('requests')}
                className={`btn-tactile relative flex h-full flex-1 items-center justify-center rounded-full text-[12px] transition-colors ${
                  activeTab === 'requests'
                    ? 'font-semibold text-white dark:text-[#0f172a]'
                    : 'font-medium text-[var(--color-text-primary)]'
                }`}
              >
                {activeTab === 'requests' && (
                  <m.span
                    layoutId="cdrrmo-mobile-tab"
                    transition={SPRING_PILL}
                    className="absolute inset-0 rounded-full bg-[#0f2d4a] dark:bg-white"
                  />
                )}
                <span className="relative z-10">
                  {isFil ? 'Tulong at Ulat' : 'Requests & SitRep'}
                </span>
              </button>
            </div>

            {activeTab === 'situation' ? (
              <>
                {/* 2x2 Interactive Redirecting City KPI Grid (CDRRMO-02) */}
                <div className="mt-4 grid grid-cols-2 gap-3.5">
                  <button
                    type="button"
                    onClick={() => navigate('/cdrrmo/requests')}
                    className="liquid-glass-card btn-tactile rounded-[24px] p-4 text-left"
                  >
                    <div className="flex items-center justify-between text-[11.5px] font-medium text-[var(--color-text-muted)]">
                      <span>Escalated</span>
                      <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between gap-2">
                      <span className="font-display text-[26px] font-semibold leading-none text-[var(--color-text-primary)]">
                        <AnimatedNumber value={escalatedCriticalCount} />
                      </span>
                      <span className="text-[10.5px] font-semibold text-[var(--color-danger-ink)]">
                        High Urgency
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('/cdrrmo/sitrep')}
                    className="liquid-glass-card btn-tactile rounded-[24px] p-4 text-left"
                  >
                    <div className="flex items-center justify-between text-[11.5px] font-medium text-[var(--color-text-muted)]">
                      <span>City Evacuees</span>
                      <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between gap-1">
                      <span className="font-display text-[26px] font-semibold leading-none text-[var(--color-text-primary)]">
                        <AnimatedNumber value={cityEvacPct} format={(n) => `${n}%`} />
                      </span>
                      <span className="text-[10.5px] font-semibold text-[#1d4ed8] tabular-nums dark:text-[#60a5fa]">
                        {totalCityEvacuees.toLocaleString()} /{' '}
                        {(totalCityCap / 1000).toFixed(1)}k
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('/cdrrmo/requests')}
                    className="liquid-glass-card btn-tactile rounded-[24px] p-4 text-left"
                  >
                    <div className="flex items-center justify-between text-[11.5px] font-medium text-[var(--color-text-muted)]">
                      <span>Augmentation Requests</span>
                      <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between gap-1">
                      <span className="font-display text-[26px] font-semibold leading-none text-[var(--color-text-primary)]">
                        <AnimatedNumber value={openAugRequests.length} />
                      </span>
                      <span className="text-[10.5px] font-semibold text-[var(--color-warning-ink)]">
                        {waterCriticalCount ? `${waterCriticalCount} Low on Water` : 'Water OK'}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('/cdrrmo/map')}
                    className="liquid-glass-card btn-tactile rounded-[24px] p-4 text-left"
                  >
                    <div className="flex items-center justify-between text-[11.5px] font-medium text-[var(--color-text-muted)]">
                      <span>Closed Roads</span>
                      <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between gap-1">
                      <span className="font-display text-[26px] font-semibold leading-none text-[var(--color-text-primary)]">
                        <AnimatedNumber value={cityClosedRoads} />
                      </span>
                      <span className="text-[10.5px] font-semibold text-[var(--color-success)]">
                        City Map
                      </span>
                    </div>
                  </button>
                </div>

                {/* Barangay Status Rollup Card — ALL 5 rows clickable & expandable (UI-05) */}
                <section className="liquid-glass-card mt-4 rounded-[28px] p-5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h1 className="font-display text-[16px] font-semibold text-[var(--color-text-primary)]">
                      Barangay Status Rollup
                    </h1>
                    <span className="text-[11px] font-medium text-[#1d4ed8] dark:text-[#60a5fa]">
                      Tap any row
                    </span>
                  </div>

                  <div className="mt-3.5 space-y-2">
                    {/* Live barangays (primary first) — interactive telemetry drill-down */}
                    {liveBarangays.map((lb) => (
                    <div key={lb.profile.id} className="overflow-hidden rounded-[14px] border border-[#b45309] bg-[var(--color-surface-subtle)]">
                      <button
                        type="button"
                        onClick={() => toggleBarangayExpand(lb.profile.id)}
                        className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 font-display text-[12.5px] font-semibold text-[var(--color-text-primary)]">
                            <span>{lb.profile.shortLabel} (Live)</span>
                            <ChevronDown
                              className={`h-3.5 w-3.5 text-[var(--color-text-muted)] transition-transform duration-200 ${
                                expandedBarangayId === lb.profile.id ? 'rotate-180' : ''
                              }`}
                            />
                          </div>
                          <div className="text-[10.5px] text-[var(--color-text-muted)] tabular-nums">
                            {lb.evacuees} / {lb.capacity} •{' '}
                            {lb.criticalIncidents} High
                          </div>
                        </div>
                        <span
                          className={`shrink-0 text-[11px] font-bold ${getAlertColor(lb.ops.advisory.level)}`}
                        >
                          {getAlertLabel(lb.ops.advisory.level)}
                        </span>
                      </button>

                      <AnimatePresence initial={false}>
                        {expandedBarangayId === lb.profile.id && (
                          <m.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                            className="border-t border-[var(--color-border-subtle)] px-3.5 py-2.5"
                          >
                            <div className="space-y-1.5">
                              {lb.ops.shelters.map((sh) => {
                                const pct = Math.round(
                                  (sh.occupancy / Math.max(1, sh.capacity)) * 100,
                                );
                                return (
                                  <div
                                    key={sh.id}
                                    className="flex items-center justify-between gap-2 text-[10.5px]"
                                  >
                                    <span className="truncate text-[var(--color-text-secondary)]">
                                      {sh.shortName}
                                    </span>
                                    <span className="font-semibold text-[var(--color-text-primary)] tabular-nums">
                                      {sh.occupancy}/{sh.capacity} ({pct}%)
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </m.div>
                        )}
                      </AnimatePresence>
                    </div>
                    ))}

                    {CITY_BARANGAYS.map((brgy) => {
                      const isExpanded = expandedBarangayId === brgy.id;
                      return (
                        <div
                          key={brgy.id}
                          className="overflow-hidden rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)]"
                        >
                          <button
                            type="button"
                            onClick={() => toggleBarangayExpand(brgy.id)}
                            className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 truncate font-display text-[12.5px] font-semibold text-[var(--color-text-primary)]">
                                <span className="truncate">
                                  {brgy.name.replace('Barangay ', 'Brgy. ')}
                                </span>
                                <ChevronDown
                                  className={`h-3.5 w-3.5 shrink-0 text-[var(--color-text-muted)] transition-transform duration-200 ${
                                    isExpanded ? 'rotate-180' : ''
                                  }`}
                                />
                              </div>
                              <div className="text-[10.5px] text-[var(--color-text-muted)] tabular-nums">
                                {brgy.mobileSubline}
                              </div>
                            </div>
                            <span
                              className={`shrink-0 text-[11px] font-bold ${getAlertColor(brgy.alertLevel)}`}
                            >
                              {getAlertLabel(brgy.alertLevel)}
                            </span>
                          </button>

                          <AnimatePresence initial={false}>
                            {isExpanded && brgy.shelterBreakdown && (
                              <m.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                                className="border-t border-[var(--color-border-subtle)] px-3.5 py-2.5"
                              >
                                <div className="space-y-1.5">
                                  {brgy.shelterBreakdown.map((sh) => {
                                    const pct = Math.round(
                                      (sh.occupancy / Math.max(1, sh.capacity)) * 100,
                                    );
                                    return (
                                      <div
                                        key={sh.name}
                                        className="flex items-center justify-between gap-2 text-[10.5px]"
                                      >
                                        <span className="truncate text-[var(--color-text-secondary)]">
                                          {sh.name}
                                        </span>
                                        <span className="font-semibold text-[var(--color-text-primary)] tabular-nums">
                                          {sh.occupancy}/{sh.capacity} ({pct}%)
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>
                              </m.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Live Public Banner Preview (Cards) Carousel on Mobile City Hub (CDRRMO-03) */}
                <LiveBannerCarousel
                  advisory={advisory}
                  advisoryFeed={advisoryFeed}
                  lang={lang}
                  heading={isFil ? 'Mga Babalang Nakikita ng Residente' : 'Advisories Residents See Now'}
                  compact
                  actionLabel={isFil ? 'Buksan ang City Advisories' : 'Open Broadcast Center'}
                  onAction={() => navigate('/cdrrmo/advisories')}
                  className="mt-4"
                />

                {/* Escalated Critical Incidents Card (Exact Penpot 346x226 r=28) */}
                <section className="liquid-glass-card mt-4 rounded-[28px] p-5">
                  <h2 className="font-display text-[16px] font-semibold text-[var(--color-text-primary)]">
                    Escalated Critical Incidents
                  </h2>

                  <div className="mt-3.5 space-y-3">
                    {escalatedLive.map(({ barangay: eb, incident: ei }) => (
                    <div
                      key={ei.trackingCode}
                      className="flex items-start gap-3 rounded-[16px] border border-[#b91c1c] bg-[var(--color-surface-subtle)] p-3.5"
                    >
                      <span className="relative mt-1.5 flex h-2.5 w-2.5 shrink-0">
                        <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#dc2626]" />
                        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#dc2626]" />
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-display text-[12.5px] font-semibold text-[var(--color-text-primary)]">
                          {ei.trackingCode} • {eb.shortLabel}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[var(--color-text-muted)]">
                          {ei.categoryLabel} • waiting {ei.ageMinutes ?? 0} min
                        </div>
                      </div>
                    </div>
                    ))}

                    <div className="flex items-start gap-3 rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3.5">
                      <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#d97706]" />
                      <div className="min-w-0">
                        <div className="truncate font-display text-[12.5px] font-semibold text-[var(--color-text-primary)]">
                          ALR-2026-0094 • Brgy. Landayan
                        </div>
                        <div className="mt-0.5 text-[11px] text-[var(--color-text-muted)]">
                          Riverbank Overflow • Boat Dispatch
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              </>
            ) : (
              /* 13B Mobile — Augmentation Pipeline (with Status Filter Tabs) + Banner Carousel + SitRep Export */
              <>
                {/* Status Filter Tabs for Barangay Requests (CDRRMO-04) */}
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {(['All', 'Pending', 'Approved', 'In Transit', 'Delivered'] as const).map(
                    (tab) => {
                      const active = reqFilter === tab;
                      return (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setReqFilter(tab)}
                          className={`btn-tactile rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                            active
                              ? 'bg-[#0f2d4a] text-white dark:bg-white dark:text-[#0f172a]'
                              : 'liquid-glass-card text-[var(--color-text-primary)]'
                          }`}
                        >
                          {tab} ({reqCounts[tab]})
                        </button>
                      );
                    },
                  )}
                </div>

                {/* Primary Augmentation Card (Exact Penpot 346x286 r=28) */}
                {!primaryReq ? (
                  <section className="liquid-glass-card mt-4 rounded-[28px] p-5 text-center text-[12.5px] text-[var(--color-text-muted)]">
                    No barangay requests with status &ldquo;{reqFilter}&rdquo;.
                  </section>
                ) : (
                  <section className="liquid-glass-card mt-4 rounded-[28px] p-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                      <h1 className="font-display text-[15px] font-semibold text-[var(--color-text-primary)]">
                        {primaryReq.code} • {primaryReq.barangayName}
                      </h1>
                      <span
                        className={`shrink-0 text-[11px] font-semibold tabular-nums ${getReqStatusColor(primaryReq.status)}`}
                      >
                        {primaryReq.slaLabel ?? primaryReq.etaText}
                      </span>
                    </div>

                    <p className="mt-1.5 text-[13px] font-semibold text-[#1d4ed8] dark:text-[#60a5fa]">
                      {primaryReq.summary}
                    </p>
                    <p className="mt-1.5 text-[12px] leading-snug text-[var(--color-text-muted)]">
                      {primaryReq.barangayName} • {primaryReq.note}
                    </p>

                    {/* 3-Step Animated Pipeline Buttons */}
                    <div className="mt-4 grid grid-cols-3 gap-2">
                      {(
                        [
                          {
                            step: 'Approved',
                            label: 'Approve',
                            activeCls:
                              'bg-[var(--color-success-soft)] text-[var(--color-success)] border-transparent font-semibold',
                            idleCls:
                              'bg-[var(--color-success-soft)] text-[var(--color-success)] border-transparent font-semibold',
                          },
                          {
                            step: 'In Transit',
                            label: 'Dispatch',
                            activeCls:
                              'bg-[#1d4ed8] text-white border-transparent font-semibold shadow-sm',
                            idleCls:
                              'bg-[#1d4ed8] text-white border-transparent font-semibold',
                          },
                          {
                            step: 'Delivered',
                            label: 'Delivered',
                            activeCls:
                              'bg-[#15803d] text-white border-transparent font-semibold',
                            idleCls:
                              'bg-[var(--color-surface-subtle)] text-[var(--color-text-muted)] border-[var(--color-border-subtle)] font-medium',
                          },
                        ] as const
                      ).map((btn) => {
                        const isDone =
                          (btn.step === 'Approved' &&
                            ['Approved', 'In Transit', 'Delivered'].includes(
                              primaryReq.status,
                            )) ||
                          (btn.step === 'In Transit' &&
                            ['In Transit', 'Delivered'].includes(primaryReq.status)) ||
                          (btn.step === 'Delivered' &&
                            primaryReq.status === 'Delivered');

                        return (
                          <button
                            key={btn.step}
                            type="button"
                            onClick={() =>
                              advanceAugmentationStatus(primaryReq.id, btn.step)
                            }
                            className={`btn-tactile flex h-[36px] items-center justify-center gap-1 rounded-full border text-[11.5px] transition-all ${
                              isDone ? btn.activeCls : btn.idleCls
                            }`}
                          >
                            {isDone && <Check className="h-3 w-3 shrink-0" />}
                            <span>{btn.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Secondary Request Row */}
                    {secondaryReqs.slice(0, 2).map((req) => (
                      <div
                        key={req.id}
                        className="mt-3.5 flex items-center justify-between gap-2 rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3.5"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-display text-[13px] font-semibold text-[var(--color-text-primary)]">
                            {req.code} • {req.barangayName}
                          </div>
                          <div
                            className={`mt-0.5 text-[11.5px] font-medium ${getReqStatusColor(req.status)}`}
                          >
                            {req.summary} • Status: {req.status}
                          </div>
                        </div>
                        {req.status !== 'Delivered' && (
                          <button
                            type="button"
                            onClick={() =>
                              advanceAugmentationStatus(req.id, 'Delivered')
                            }
                            className="btn-tactile shrink-0 rounded-full bg-[var(--color-success-soft)] px-3 py-1.5 text-[10.5px] font-semibold text-[var(--color-success)]"
                          >
                            Delivered
                          </button>
                        )}
                      </div>
                    ))}
                  </section>
                )}

                {/* Live Public Banner Preview Carousel replacing static form */}
                <LiveBannerCarousel
                  advisory={advisory}
                  advisoryFeed={advisoryFeed}
                  lang={lang}
                  heading={isFil ? 'Mga Babalang Nakikita ng Residente' : 'Advisories Residents See Now'}
                  compact
                  actionLabel={isFil ? 'Buksan ang City Advisories' : 'Open Broadcast Center'}
                  onAction={() => navigate('/cdrrmo/advisories')}
                  className="mt-4"
                />

                {/* Standardized Situation Report Card (Exact Penpot 346x178 r=28) */}
                <section className="liquid-glass-card mt-4 rounded-[28px] p-5">
                  <h2 className="font-display text-[16px] font-semibold text-[var(--color-text-primary)]">
                    Standardized Situation Report
                  </h2>
                  <p className="mt-1.5 text-[12px] leading-snug text-[var(--color-text-muted)]">
                    Downloads incident and shelter totals with personal details removed (RA 10173).
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={handleDownloadCsv}
                      className="btn-tactile flex h-[44px] items-center justify-center gap-1.5 rounded-full bg-[var(--color-success-soft)] text-[13px] font-semibold text-[var(--color-success)]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download Spreadsheet</span>
                    </button>
                    <button
                      type="button"
                      onClick={handlePrintPdf}
                      className="btn-tactile flex h-[44px] items-center justify-center gap-1.5 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-[13px] font-semibold text-[var(--color-text-primary)]"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      <span>Print PDF</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/cdrrmo/sitrep')}
                    className="btn-tactile mt-3 flex h-[38px] w-full items-center justify-center gap-1.5 rounded-full bg-[var(--color-info-soft)] text-[12px] font-semibold text-[#1d4ed8] dark:text-[#60a5fa]"
                  >
                    <span>Open Full SitRep #04 Compliance Preview</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </section>
              </>
            )}
          </div>

          {/* ====================================================================
              DESKTOP VIEW (>= 1024px) — Exact Penpot 04B 13A & 13B
              ==================================================================== */}
          <div className="hidden lg:block">
            {activeTab === 'situation' ? (
              <>
                {/* 4-Column Interactive Redirecting City KPI Strip (CDRRMO-02) */}
                <div className="grid grid-cols-4 gap-5">
                  <button
                    type="button"
                    onClick={() => navigate('/cdrrmo/requests')}
                    className="liquid-glass-card btn-tactile rounded-[26px] px-6 py-5 text-left hover:-translate-y-0.5"
                  >
                    <div className="flex items-center justify-between text-[12.5px] font-medium text-[var(--color-text-muted)]">
                      <span>Escalated High</span>
                      <ArrowUpRight className="h-4 w-4 opacity-55" />
                    </div>
                    <div className="mt-2.5 flex items-baseline justify-between gap-2">
                      <span className="font-display text-[34px] font-medium leading-none text-[var(--color-text-primary)]">
                        <AnimatedNumber value={escalatedCriticalCount} />
                      </span>
                      <span className="text-[11.5px] font-semibold text-[var(--color-danger-ink)]">
                        View Requests
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('/cdrrmo/sitrep')}
                    className="liquid-glass-card btn-tactile rounded-[26px] px-6 py-5 text-left hover:-translate-y-0.5"
                  >
                    <div className="flex items-center justify-between text-[12.5px] font-medium text-[var(--color-text-muted)]">
                      <span>City Evacuees</span>
                      <ArrowUpRight className="h-4 w-4 opacity-55" />
                    </div>
                    <div className="mt-2.5 flex items-baseline justify-between gap-2">
                      <span className="font-display text-[34px] font-medium leading-none text-[var(--color-text-primary)]">
                        <AnimatedNumber value={totalCityEvacuees} />
                      </span>
                      <span className="text-[11.5px] font-semibold text-[#1d4ed8] tabular-nums dark:text-[#60a5fa]">
                        {cityEvacPct}% of {totalCityCap.toLocaleString()} Cap
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('/cdrrmo/requests')}
                    className="liquid-glass-card btn-tactile rounded-[26px] px-6 py-5 text-left hover:-translate-y-0.5"
                  >
                    <div className="flex items-center justify-between text-[12.5px] font-medium text-[var(--color-text-muted)]">
                      <span>Augmentation Requests</span>
                      <ArrowUpRight className="h-4 w-4 opacity-55" />
                    </div>
                    <div className="mt-2.5 flex items-baseline justify-between gap-2">
                      <span className="font-display text-[34px] font-medium leading-none text-[var(--color-text-primary)]">
                        <AnimatedNumber value={openAugRequests.length} />
                      </span>
                      <span className="text-[11.5px] font-semibold text-[var(--color-warning-ink)]">
                        {waterCriticalCount
                          ? `${waterCriticalCount} ${waterCriticalCount === 1 ? 'Brgy' : 'Brgys'} Low on Water`
                          : 'Water Supply OK'}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('/cdrrmo/map')}
                    className="liquid-glass-card btn-tactile rounded-[26px] px-6 py-5 text-left hover:-translate-y-0.5"
                  >
                    <div className="flex items-center justify-between text-[12.5px] font-medium text-[var(--color-text-muted)]">
                      <span>Impassable Roads</span>
                      <ArrowUpRight className="h-4 w-4 opacity-55" />
                    </div>
                    <div className="mt-2.5 flex items-baseline justify-between gap-2">
                      <span className="font-display text-[34px] font-medium leading-none text-[var(--color-text-primary)]">
                        <AnimatedNumber value={cityClosedRoads} />
                      </span>
                      <span className="text-[11.5px] font-semibold text-[var(--color-success)]">
                        Open City Map
                      </span>
                    </div>
                  </button>
                </div>

                {/* Main 2-Column Split (items-start so right column cards never stretch/jump!) */}
                <div className="mt-6 grid grid-cols-[1fr_406px] items-start gap-6">
                  {/* Left Card: Barangay Status Comparison (San Pedro, Laguna) — ALL rows clickable */}
                  <section className="liquid-glass-card rounded-[30px] p-7">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <h2 className="font-display text-[18px] font-semibold text-[var(--color-text-primary)]">
                          Barangay Status Comparison (San Pedro, Laguna)
                        </h2>
                        <p className="mt-0.5 text-[11.5px] text-[var(--color-text-muted)]">
                          Click any barangay row to inspect evacuation center capacities
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleDownloadCsv}
                        className="btn-tactile flex h-[36px] shrink-0 items-center gap-1.5 rounded-full bg-[var(--color-success-soft)] px-4 text-[11.5px] font-semibold text-[var(--color-success)]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download SitRep</span>
                      </button>
                    </div>

                    {/* Table Header Bar */}
                    <div className="mt-5 grid grid-cols-[1.55fr_0.85fr_1fr_1.1fr] items-center rounded-[10px] bg-[var(--color-surface-subtle)] px-4 py-2.5 text-[10px] font-bold tracking-wider text-[var(--color-text-muted)] uppercase">
                      <span>BARANGAY</span>
                      <span>ALERT LEVEL</span>
                      <span>EVACUEES</span>
                      <span>ESCALATIONS</span>
                    </div>

                    {/* Barangay Rows — ALL 5 Clickable & Expandable (UI-05) */}
                    <div className="mt-3.5 space-y-3.5">
                      {/* Live barangays (primary first) — interactive telemetry drill-down */}
                      {liveBarangays.map((lb) => (
                      <div key={lb.profile.id} className="overflow-hidden rounded-[18px] border border-[#b45309] bg-[var(--color-surface-subtle)] transition-colors">
                        <button
                          type="button"
                          onClick={() => toggleBarangayExpand(lb.profile.id)}
                          className="grid w-full grid-cols-[1.55fr_0.85fr_1fr_1.1fr] items-center px-5 py-4 text-left hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
                        >
                          <div>
                            <div className="flex items-center gap-1.5 font-display text-[14px] font-semibold text-[var(--color-text-primary)]">
                              <span>{lb.profile.shortLabel} (Live)</span>
                              <ChevronDown
                                className={`h-3.5 w-3.5 text-[var(--color-text-muted)] transition-transform duration-200 ${
                                  expandedBarangayId === lb.profile.id ? 'rotate-180' : ''
                                }`}
                              />
                            </div>
                            <div className="mt-0.5 text-[11.5px] text-[var(--color-text-muted)]">
                              {lb.profile.corridor}
                            </div>
                          </div>
                          <div
                            className={`text-[13px] font-bold ${getAlertColor(lb.ops.advisory.level)}`}
                          >
                            {getAlertLabel(lb.ops.advisory.level)}
                          </div>
                          <div className="text-[12.5px] font-medium text-[var(--color-text-primary)] tabular-nums">
                            {lb.evacuees} / {lb.capacity} ({lb.occupancyPct}%)
                          </div>
                          <div className="text-[11.5px] font-semibold text-[var(--color-danger-ink)]">
                            {lb.criticalIncidents} High •{' '}
                            {lb.waterCritical ? 'Low on Water' : 'Water OK'}
                          </div>
                        </button>

                        <AnimatePresence initial={false}>
                          {expandedBarangayId === lb.profile.id && (
                            <m.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
                              className="border-t border-[var(--color-border-subtle)] px-5 py-3.5"
                            >
                              <div className="grid grid-cols-3 gap-3">
                                {lb.ops.shelters.map((sh) => {
                                  const pct = Math.round(
                                    (sh.occupancy / Math.max(1, sh.capacity)) * 100,
                                  );
                                  const barColor =
                                    sh.status === 'full'
                                      ? 'bg-[#dc2626]'
                                      : sh.status === 'nearly_full'
                                        ? 'bg-[#d97706]'
                                        : 'bg-[#15803d]';
                                  return (
                                    <div
                                      key={sh.id}
                                      className="rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-3"
                                    >
                                      <div className="truncate text-[11px] font-semibold text-[var(--color-text-primary)]">
                                        {sh.shortName}
                                      </div>
                                      <div className="mt-1 text-[11px] text-[var(--color-text-muted)] tabular-nums">
                                        {sh.occupancy} / {sh.capacity} ({pct}%)
                                      </div>
                                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-black/8 dark:bg-white/10">
                                        <div
                                          className={`h-full rounded-full ${barColor}`}
                                          style={{ width: `${pct}%` }}
                                        />
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </m.div>
                          )}
                        </AnimatePresence>
                      </div>
                      ))}

                      {CITY_BARANGAYS.map((brgy) => {
                        const pct = Math.round(
                          (brgy.evacuees / Math.max(1, brgy.capacity)) * 100,
                        );
                        const isExpanded = expandedBarangayId === brgy.id;
                        return (
                          <div
                            key={brgy.id}
                            className="overflow-hidden rounded-[18px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] transition-colors"
                          >
                            <button
                              type="button"
                              onClick={() => toggleBarangayExpand(brgy.id)}
                              className="grid w-full grid-cols-[1.55fr_0.85fr_1fr_1.1fr] items-center px-5 py-4 text-left hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
                            >
                              <div>
                                <div className="flex items-center gap-1.5 font-display text-[14px] font-semibold text-[var(--color-text-primary)]">
                                  <span>{brgy.name}</span>
                                  <ChevronDown
                                    className={`h-3.5 w-3.5 text-[var(--color-text-muted)] transition-transform duration-200 ${
                                      isExpanded ? 'rotate-180' : ''
                                    }`}
                                  />
                                </div>
                                <div className="mt-0.5 text-[11.5px] text-[var(--color-text-muted)]">
                                  {brgy.corridor}
                                </div>
                              </div>
                              <div
                                className={`text-[13px] font-bold ${getAlertColor(brgy.alertLevel)}`}
                              >
                                {getAlertLabel(brgy.alertLevel)}
                              </div>
                              <div className="text-[12.5px] font-medium text-[var(--color-text-primary)] tabular-nums">
                                {brgy.evacuees} / {brgy.capacity} ({pct}%)
                              </div>
                              <div className="text-[11.5px] font-semibold text-[var(--color-text-muted)]">
                                {brgy.escalationsLabel}
                              </div>
                            </button>

                            <AnimatePresence initial={false}>
                              {isExpanded && brgy.shelterBreakdown && (
                                <m.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: 'auto', opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
                                  className="border-t border-[var(--color-border-subtle)] px-5 py-3.5"
                                >
                                  <div className="grid grid-cols-2 gap-3">
                                    {brgy.shelterBreakdown.map((sh) => {
                                      const shPct = Math.round(
                                        (sh.occupancy / Math.max(1, sh.capacity)) * 100,
                                      );
                                      const barColor =
                                        shPct >= 95
                                          ? 'bg-[#dc2626]'
                                          : shPct >= 80
                                            ? 'bg-[#d97706]'
                                            : 'bg-[#15803d]';
                                      return (
                                        <div
                                          key={sh.name}
                                          className="rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-3"
                                        >
                                          <div className="truncate text-[11.5px] font-semibold text-[var(--color-text-primary)]">
                                            {sh.name}
                                          </div>
                                          <div className="mt-1 text-[11px] text-[var(--color-text-muted)] tabular-nums">
                                            {sh.occupancy} / {sh.capacity} ({shPct}%)
                                          </div>
                                          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-black/8 dark:bg-white/10">
                                            <div
                                              className={`h-full rounded-full ${barColor}`}
                                              style={{ width: `${shPct}%` }}
                                            />
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </m.div>
                              )}
                            </AnimatePresence>
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  {/* Right Column: Escalated Incidents + Live Public Banner Preview Carousel (CDRRMO-03) */}
                  <div className="flex flex-col gap-6">
                    <section className="liquid-glass-card rounded-[30px] p-7">
                      <h2 className="font-display text-[18px] font-semibold text-[var(--color-text-primary)]">
                        Escalated High-Urgency Incidents
                      </h2>

                      <div className="mt-4 space-y-3.5">
                        {escalatedLive.map(({ barangay: eb, incident: ei }) => (
                        <div
                          key={ei.trackingCode}
                          className="flex items-start gap-3 rounded-[18px] border border-[#b91c1c] bg-[var(--color-surface-subtle)] p-4"
                        >
                          <span className="relative mt-1.5 flex h-2.5 w-2.5 shrink-0">
                            <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#dc2626]" />
                            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#dc2626]" />
                          </span>
                          <div className="min-w-0">
                            <div className="truncate font-display text-[13.5px] font-semibold text-[var(--color-text-primary)]">
                              {ei.trackingCode} • {eb.shortLabel}
                            </div>
                            <div className="mt-1 text-[12px] text-[var(--color-text-muted)]">
                              {ei.categoryLabel} • Unverified {ei.ageMinutes ?? 0}m
                            </div>
                          </div>
                        </div>
                        ))}

                        <div className="flex items-start gap-3 rounded-[18px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-4">
                          <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#d97706]" />
                          <div className="min-w-0">
                            <div className="truncate font-display text-[13.5px] font-semibold text-[var(--color-text-primary)]">
                              ALR-2026-0094 • Brgy. Landayan
                            </div>
                            <div className="mt-1 text-[12px] text-[var(--color-text-muted)]">
                              Riverbank Overflow • Boat Requested
                            </div>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setTab('requests')}
                        className="btn-tactile mt-4 flex h-[38px] w-full items-center justify-center gap-1.5 rounded-full bg-[var(--color-info-soft)] text-[12px] font-semibold text-[#1d4ed8] dark:text-[#60a5fa]"
                      >
                        <span>Open Augmentation Queue</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </section>

                    <LiveBannerCarousel
                      advisory={advisory}
                      advisoryFeed={advisoryFeed}
                      lang={lang}
                      heading={isFil ? 'Mga Babalang Nakikita ng Residente' : 'Advisories Residents See Now'}
                      actionLabel={isFil ? 'Buksan ang City Advisories' : 'Open Broadcast Center'}
                      onAction={() => navigate('/cdrrmo/advisories')}
                    />
                  </div>
                </div>
              </>
            ) : (
              /* 13B Desktop — Augmentation Queue (with Filter Tabs) & Standardized SitRep Export */
              <div className="grid grid-cols-[1fr_424px] items-start gap-6">
                {/* Left Card: Barangay Augmentation Request Queue */}
                <section className="liquid-glass-card rounded-[32px] p-8">
                  <h2 className="font-display text-[20px] font-semibold text-[var(--color-text-primary)]">
                    Barangay Augmentation Request Queue
                  </h2>
                  <p className="mt-1 text-[12.5px] text-[var(--color-text-muted)]">
                    Approve and send city relief or rescue units to barangay shelters.
                  </p>

                  {/* Status Filter Tabs (CDRRMO-04) */}
                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    {(['All', 'Pending', 'Approved', 'In Transit', 'Delivered'] as const).map(
                      (tab) => {
                        const active = reqFilter === tab;
                        return (
                          <button
                            key={tab}
                            type="button"
                            onClick={() => setReqFilter(tab)}
                            className={`btn-tactile rounded-full border px-4 py-2 text-[12px] font-semibold transition-colors ${
                              active
                                ? 'border-transparent bg-[#0f2d4a] text-white dark:bg-white dark:text-[#0f172a]'
                                : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                            }`}
                          >
                            {tab} ({reqCounts[tab]})
                          </button>
                        );
                      },
                    )}
                  </div>

                  <div className="mt-5 space-y-5">
                    {filteredAugRequests.length === 0 ? (
                      <div className="rounded-[22px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-8 text-center text-[13px] text-[var(--color-text-muted)]">
                        No augmentation requests in &ldquo;{reqFilter}&rdquo;.
                      </div>
                    ) : (
                      filteredAugRequests.map((req, index) => {
                      const isPrimary = index === 0;
                      const isApprovedOrMore = [
                        'Approved',
                        'In Transit',
                        'Delivered',
                      ].includes(req.status);
                      const isDispatchedOrMore = ['In Transit', 'Delivered'].includes(
                        req.status,
                      );
                      const isDelivered = req.status === 'Delivered';

                      return (
                        <div
                          key={req.id}
                          className={`rounded-[24px] border bg-[var(--color-surface-subtle)] p-6 transition-colors ${
                            isPrimary
                              ? getReqBorderColor(req.status)
                              : 'border-[var(--color-border-subtle)]'
                          }`}
                        >
                          <div className="flex items-baseline justify-between gap-4">
                            <h3 className="font-display text-[16px] font-bold text-[var(--color-text-primary)]">
                              {req.code} &nbsp;•&nbsp;{' '}
                              {req.shelterName ?? req.barangayName}
                            </h3>
                            <span
                              className={`shrink-0 text-[12px] font-bold tabular-nums ${getReqStatusColor(req.status)}`}
                            >
                              {req.status} • {req.etaText}
                            </span>
                          </div>

                          <div className="mt-2 text-[14px] font-semibold text-[#1d4ed8] dark:text-[#60a5fa]">
                            {req.itemsDetail ?? req.summary}
                          </div>

                          <p className="mt-2 text-[13px] leading-relaxed text-[var(--color-text-muted)]">
                            {req.note}
                          </p>

                          {isPrimary ? (
                            <>
                              {/* 3-Step Animated Pipeline Buttons */}
                              <div className="mt-5 grid grid-cols-3 gap-3">
                                <button
                                  type="button"
                                  disabled={isDelivered}
                                  onClick={() =>
                                    advanceAugmentationStatus(req.id, 'Approved')
                                  }
                                  className={`btn-tactile flex h-[44px] items-center justify-center gap-1.5 rounded-full text-[12.5px] font-semibold transition-all disabled:cursor-default ${
                                    isDelivered
                                      ? 'bg-[var(--color-surface-card)] text-[var(--color-text-muted)] opacity-70'
                                      : isApprovedOrMore
                                        ? 'bg-[var(--color-success-soft)] text-[var(--color-success)] ring-1 ring-[#15803d]/30'
                                        : 'bg-[var(--color-success-soft)] text-[var(--color-success)] hover:brightness-95'
                                  }`}
                                >
                                  {isApprovedOrMore && <Check className="h-3.5 w-3.5" />}
                                  <span>1. Approve Request</span>
                                </button>

                                <button
                                  type="button"
                                  disabled={isDelivered}
                                  onClick={() =>
                                    advanceAugmentationStatus(req.id, 'In Transit')
                                  }
                                  className={`btn-tactile flex h-[44px] items-center justify-center gap-1.5 rounded-full text-[12.5px] font-semibold transition-all disabled:cursor-default ${
                                    isDelivered
                                      ? 'bg-[var(--color-surface-card)] text-[var(--color-text-muted)] opacity-70'
                                      : isDispatchedOrMore
                                        ? 'bg-[#1d4ed8] text-white shadow-sm'
                                        : 'bg-[#1d4ed8] text-white hover:bg-[#1e40af]'
                                  }`}
                                >
                                  {isDispatchedOrMore ? (
                                    <Truck className="h-3.5 w-3.5" />
                                  ) : null}
                                  <span>2. Dispatch Relief</span>
                                </button>

                                <button
                                  type="button"
                                  disabled={isDelivered}
                                  onClick={() =>
                                    advanceAugmentationStatus(req.id, 'Delivered')
                                  }
                                  className={`btn-tactile flex h-[44px] items-center justify-center gap-1.5 rounded-full border text-[12.5px] transition-all disabled:cursor-default ${
                                    isDelivered
                                      ? 'border-transparent bg-[#15803d] font-semibold text-white'
                                      : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                                  }`}
                                >
                                  {isDelivered && <Check className="h-3.5 w-3.5" />}
                                  <span>{isDelivered ? 'Delivered' : '3. Mark Delivered'}</span>
                                </button>
                              </div>

                              <p className="mt-4 text-[11.5px] font-medium text-[var(--color-text-muted)]">
                                Requested by:{' '}
                                {req.requestedBy ??
                                  `BDRRMC Desk • ${req.barangayName}`}
                              </p>
                            </>
                          ) : (
                            !isDelivered && (
                              <div className="mt-4 flex justify-end">
                                <button
                                  type="button"
                                  onClick={() =>
                                    advanceAugmentationStatus(req.id, 'Delivered')
                                  }
                                  className="btn-tactile flex h-[38px] items-center gap-1.5 rounded-full bg-[var(--color-success-soft)] px-5 text-[12px] font-semibold text-[var(--color-success)]"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  <span>Mark Delivered</span>
                                </button>
                              </div>
                            )
                          )}
                        </div>
                      );
                    }))}
                  </div>
                </section>

                {/* Right Card: Standardized SitRep Export (AC-10) */}
                <section
                  ref={sitRepBoxRef}
                  className="liquid-glass-card flex flex-col justify-between rounded-[32px] p-8"
                >
                  <div>
                    <h2 className="font-display text-[20px] font-semibold text-[var(--color-text-primary)]">
                      Standardized SitRep Export
                    </h2>
                    <p className="mt-1 text-[12.5px] text-[var(--color-text-muted)]">
                      One-click LGU filing copy • Personal details removed (RA 10173).
                    </p>

                    <div className="mt-6 rounded-[22px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-6">
                      <div className="font-display text-[14px] font-bold tracking-tight text-[var(--color-text-primary)]">
                        CITY SITUATION REPORT #04
                      </div>
                      <div className="mt-1 text-[12px] text-[var(--color-text-muted)]">
                        San Pedro City DRRMO • {advisory.issuedDate}
                      </div>

                      <div className="my-4 h-px bg-[var(--color-border-subtle)]" />

                      <dl className="space-y-4 text-[12px]">
                        <div className="flex items-center justify-between gap-2">
                          <dt className="font-medium text-[var(--color-text-muted)]">
                            Active Rainfall Level
                          </dt>
                          <dd className="font-semibold text-[var(--color-text-primary)]">
                            {rainfallSummaryLabel}
                          </dd>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <dt className="font-medium text-[var(--color-text-muted)]">
                            Total City Evacuees
                          </dt>
                          <dd className="font-semibold text-[var(--color-text-primary)] tabular-nums">
                            {totalCityEvacuees.toLocaleString()} persons ({cityEvacPct}%)
                          </dd>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <dt className="font-medium text-[var(--color-text-muted)]">
                            Active Shelters Open
                          </dt>
                          <dd className="font-semibold text-[var(--color-text-primary)] tabular-nums">
                            {totalOpenShelters} / {totalShelterCount} Centers
                          </dd>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <dt className="font-medium text-[var(--color-text-muted)]">
                            Escalated Critical
                          </dt>
                          <dd className="font-semibold text-[var(--color-text-primary)] tabular-nums">
                            {escalatedCriticalCount} Incidents
                          </dd>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <dt className="font-medium text-[var(--color-text-muted)]">
                            Passable / Flooded Rds
                          </dt>
                          <dd className="font-semibold text-[var(--color-text-primary)] tabular-nums">
                            {cityPassableRoads} Clear • {cityClosedRoads} Flooded
                          </dd>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <dt className="font-medium text-[var(--color-text-muted)]">
                            Augmentation Requests
                          </dt>
                          <dd className="font-semibold text-[var(--color-text-primary)]">
                            {waterCriticalCount
                              ? `${openAugRequests.length} Open • ${waterCriticalCount} Low on Water`
                              : `${openAugRequests.length} Open`}
                          </dd>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <dt className="font-medium text-[var(--color-text-muted)]">
                            Personal Details Check
                          </dt>
                          <dd className="flex items-center gap-1 font-semibold text-[var(--color-success)]">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            <span>Verified (none included)</span>
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>

                  <div className="mt-6 space-y-3">
                    <button
                      type="button"
                      onClick={handleDownloadCsv}
                      className="btn-tactile flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#15803d] text-[14px] font-semibold text-white hover:bg-[#166534]"
                    >
                      <Download className="h-4 w-4" />
                      <span>Download SitRep (Spreadsheet)</span>
                    </button>

                    <button
                      type="button"
                      onClick={handlePrintPdf}
                      className="btn-tactile flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#0f2d4a] text-[14px] font-semibold text-white hover:bg-[#163a5f] dark:bg-white dark:text-[#0f172a] dark:hover:bg-white/90"
                    >
                      <Printer className="h-4 w-4" />
                      <span>Print Official SitRep (.PDF)</span>
                    </button>

                    <p className="pt-1 text-center text-[11.5px] text-[var(--color-text-muted)]">
                      Includes summary totals only — no personal details
                    </p>
                  </div>
                </section>
              </div>
            )}
          </div>
        </ResponderShell>
      </div>
    </>
  );
};
