import React, { Suspense, lazy, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { m } from 'motion/react';
import { ChevronDown, Filter, Plus } from 'lucide-react';
import { ResponderShell } from '../../components/layout/ResponderShell';
import { purokShortName } from '../../data/barangays';
import { useActiveBarangay } from '../../hooks/useActiveBarangay';
import { useAlertayoStore } from '../../store/useAlertayoStore';
import type { IncidentRecord, IncidentStatus, UrgencyLevel } from '../../types/domain';

const BarangaySafeMap = lazy(() =>
  import('../../components/map/BarangaySafeMap').then((mod) => ({
    default: mod.BarangaySafeMap,
  })),
);

function sortPriorityQueue(list: IncidentRecord[]): IncidentRecord[] {
  const urgencyRank: Record<string, number> = { critical: 0, high: 0, moderate: 1, low: 2 };
  const statusRank = { received: 0, verified: 1, dispatched: 2, resolved: 3 };
  return [...list]
    .filter((i) => !i.mergedIntoCode && !i.isFalseReport)
    .sort((a, b) => {
      if (statusRank[a.status] !== statusRank[b.status]) {
        return statusRank[a.status] - statusRank[b.status];
      }
      const rankA = urgencyRank[a.urgency] ?? 1;
      const rankB = urgencyRank[b.urgency] ?? 1;
      if (rankA !== rankB) {
        return rankA - rankB;
      }
      return b.priorityFlags.length - a.priorityFlags.length;
    });
}

export const CommandQueuePage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const portalPrefix = location.pathname.startsWith('/bdrrmc') ? '/bdrrmc' : '/barangay';
  const { lang, incidents, shelters, safeRoutes, theme } = useAlertayoStore();
  const barangay = useActiveBarangay();
  const impassableRoute = safeRoutes.find((r) => r.status === 'impassable');
  const isFil = lang === 'fil';

  const [statusFilter, setStatusFilter] = useState<'all' | IncidentStatus>('all');
  const [urgencyFilter, setUrgencyFilter] = useState<'all' | UrgencyLevel>('all');
  const [purokFilter, setPurokFilter] = useState<string>('all');

  const sortedQueue = useMemo(() => sortPriorityQueue(incidents), [incidents]);

  const filteredQueue = useMemo(() => {
    return sortedQueue.filter((inc) => {
      if (statusFilter !== 'all' && inc.status !== statusFilter) return false;
      if (urgencyFilter !== 'all' && inc.urgency !== urgencyFilter) return false;
      if (purokFilter !== 'all' && inc.purok !== purokFilter) return false;
      return true;
    });
  }, [sortedQueue, statusFilter, urgencyFilter, purokFilter]);

  const unverifiedCount = sortedQueue.filter((i) => i.status === 'received').length;
  const highUrgencyCount = sortedQueue.filter(
    (i) => incIsHigh(i) && i.status !== 'resolved',
  ).length;
  const vulnerableCount = sortedQueue.filter(
    (i) => i.priorityFlags.length > 0 && i.status !== 'resolved',
  ).length;

  function incIsHigh(inc: IncidentRecord) {
    return inc.urgency === 'high' || (inc.urgency as string) === 'critical';
  }

  const totalOcc = shelters.reduce((sum, s) => sum + s.occupancy, 0);
  const totalCap = shelters.reduce((sum, s) => sum + s.capacity, 0);
  const totalPct = Math.round((totalOcc / Math.max(1, totalCap)) * 100);
  const passableRoutes = safeRoutes.filter((r) => r.status === 'passable').length;

  const renderStatusMeta = (inc: IncidentRecord) => {
    if (inc.status === 'received' && incIsHigh(inc)) {
      return {
        mobile: `${inc.priorityFlags.length ? 'Senior + Infant • ' : ''}${inc.ageMinutes ?? 18}m • High`,
        desktopStatus: `${inc.ageMinutes ?? 18}m • Unverified`,
        color: 'text-[var(--color-danger-ink)]',
        isSlaBreach: (inc.ageMinutes ?? 0) >= 15,
      };
    }
    if (inc.duplicateCandidateCode) {
      return {
        mobile: `2 Duplicates (${inc.duplicateDistanceM ?? 35}m) • ${inc.ageMinutes ?? 12}m`,
        desktopStatus: `${inc.ageMinutes ?? 12}m • Unverified`,
        color: 'text-[var(--color-warning-ink)]',
        isSlaBreach: false,
      };
    }
    if (inc.status === 'dispatched') {
      return {
        mobile: `${inc.assignedTeam ?? 'Team Bravo'} Dispatched`,
        desktopStatus: 'Dispatched',
        color: 'text-[#1d4ed8] dark:text-[#60a5fa]',
        isSlaBreach: false,
      };
    }
    if (inc.status === 'verified') {
      return {
        mobile: `Verified${inc.priorityFlags.includes('pwd') ? ' • PWD Priority' : ''}`,
        desktopStatus: 'Verified',
        color: 'text-[var(--color-success)]',
        isSlaBreach: false,
      };
    }
    if (inc.status === 'resolved') {
      return {
        mobile: 'Resolved & Closed',
        desktopStatus: 'Resolved',
        color: 'text-[var(--color-text-muted)]',
        isSlaBreach: false,
      };
    }
    return {
      mobile: `${inc.ageMinutes ?? 2}m • Unverified`,
      desktopStatus: `${inc.ageMinutes ?? 2}m • Unverified`,
      color: 'text-[var(--color-warning-ink)]',
      isSlaBreach: false,
    };
  };

  return (
    <ResponderShell
      title={isFil ? 'Listahan ng mga Ulat (Barangay)' : 'Barangay Incident Queue'}
    >
      {/* ====================================================================
          MOBILE VIEW (< 1024px) — Exact Penpot 02A 07 / Command Queue
          ==================================================================== */}
      <div className="lg:hidden">
        {/* 2x2 Frosted KPI Tiles (Exact Penpot 166x86 r=24) */}
        <div className="mt-4 grid grid-cols-2 gap-3.5">
          <div className="liquid-glass-card rounded-[24px] p-4">
            <div className="text-[12px] font-medium text-[var(--color-text-muted)]">
              {isFil ? 'Kailangan Suriin' : 'Needs Check'}
            </div>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="font-display tabular-nums text-[28px] font-semibold leading-none text-[var(--color-text-primary)]">
                {unverifiedCount}
              </span>
              <span className="text-[11px] font-semibold text-[var(--color-danger-ink)]">
                {highUrgencyCount} {isFil ? 'Mataas' : 'High'}
              </span>
            </div>
          </div>

          <div className="liquid-glass-card rounded-[24px] p-4">
            <div className="text-[12px] font-medium text-[var(--color-text-muted)]">
              {isFil ? 'May Senior / PWD' : 'Priority Care'}
            </div>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="font-display tabular-nums text-[28px] font-semibold leading-none text-[var(--color-text-primary)]">
                {vulnerableCount}
              </span>
              <span className="text-[11px] font-semibold text-[var(--color-warning-ink)]">
                Senior / PWD
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate(`${portalPrefix}/shelters`)}
            className="liquid-glass-card btn-tactile rounded-[24px] p-4 text-left"
          >
            <div className="text-[12px] font-medium text-[var(--color-text-muted)]">
              {isFil ? 'Mga Lumikas' : 'Evacuees'}
            </div>
            <div className="mt-1.5 flex items-baseline justify-between gap-1">
              <span className="font-display tabular-nums text-[28px] font-semibold leading-none text-[var(--color-text-primary)]">
                {totalPct}%
              </span>
              <span className="text-[11px] font-semibold text-[#1d4ed8] tabular-nums dark:text-[#60a5fa]">
                {totalOcc} / {totalCap}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate(`${portalPrefix}/map`)}
            className="liquid-glass-card btn-tactile rounded-[24px] p-4 text-left"
          >
            <div className="text-[12px] font-medium text-[var(--color-text-muted)]">
              {isFil ? 'Ligtas na Daan' : 'Safe Routes'}
            </div>
            <div className="mt-1.5 flex items-baseline justify-between gap-1">
              <span className="font-display tabular-nums text-[28px] font-semibold leading-none text-[var(--color-text-primary)]">
                {passableRoutes}/{safeRoutes.length}
              </span>
              <span className="text-[11px] font-semibold text-[var(--color-success)]">
                {isFil ? '1 Baha' : '1 Flooded'}
              </span>
            </div>
          </button>
        </div>

        {/* + Log Walk-In / Phone-In Report Pill CTA (Exact Penpot 346x46 r=999) */}
        <button
          type="button"
          onClick={() => navigate(`${portalPrefix}/assisted-intake`)}
          className="btn-tactile mt-4 flex h-[48px] w-full items-center justify-center gap-1.5 rounded-full bg-[#0f2d4a] text-[13px] font-semibold text-white dark:bg-white dark:text-[#0f172a]"
        >
          <Plus className="h-4 w-4" strokeWidth={2.2} />
          <span>
            {isFil ? 'Itala ang Walk-In / Tawag / Radyo' : 'Log Walk-In / Phone / Radio Report'}
          </span>
        </button>

        {/* Priority Queue Card (Exact Penpot 346x512 r=30) */}
        <section className="liquid-glass-card mt-4 rounded-[30px] p-5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-[17px] font-semibold text-[var(--color-text-primary)]">
              {isFil ? 'Mga Ulat na Unahin' : 'Priority Queue'}
            </h2>
            <span className="text-[11px] font-semibold text-[var(--color-text-muted)] tabular-nums">
              {filteredQueue.length} / {sortedQueue.length}
            </span>
          </div>

          {/* Mobile Queue Filter Pills + Urgency/Purok Select */}
          <div className="mt-3 space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: isFil ? 'Lahat' : 'All' },
                  { id: 'received', label: isFil ? 'Bago' : 'Unverified' },
                  { id: 'verified', label: isFil ? 'Suri' : 'Verified' },
                  { id: 'dispatched', label: isFil ? 'Naipadala' : 'Dispatched' },
                  { id: 'resolved', label: isFil ? 'Tapos' : 'Resolved' },
                ] as const
              ).map((tab) => {
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`btn-tactile rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                      active
                        ? 'bg-[#0f2d4a] text-white dark:bg-white dark:text-[#0f172a]'
                        : 'bg-[var(--color-surface-subtle)] text-[var(--color-text-muted)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <select
                  value={urgencyFilter}
                  onChange={(e) => setUrgencyFilter(e.target.value as 'all' | UrgencyLevel)}
                  aria-label="Filter by urgency"
                  className="h-[34px] w-full appearance-none rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] pl-3 pr-8 text-[11px] font-semibold text-[var(--color-text-primary)] focus:outline-none"
                >
                  <option value="all">{isFil ? 'Lahat ng Antas' : 'All Urgency'}</option>
                  <option value="high">{isFil ? 'Mataas (High)' : 'High'}</option>
                  <option value="moderate">{isFil ? 'Katamtaman (Moderate)' : 'Moderate'}</option>
                  <option value="low">{isFil ? 'Mababa (Low)' : 'Low'}</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-text-muted)]" />
              </div>
              <div className="relative">
                <select
                  value={purokFilter}
                  onChange={(e) => setPurokFilter(e.target.value)}
                  aria-label="Filter by Purok"
                  className="h-[34px] w-full appearance-none rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] pl-3 pr-8 text-[11px] font-semibold text-[var(--color-text-primary)] focus:outline-none"
                >
                  <option value="all">{isFil ? 'Lahat ng Purok' : 'All Puroks'}</option>
                  {barangay.puroks.map((x) => purokShortName(barangay, x.code)).map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-text-muted)]" />
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {filteredQueue.length === 0 ? (
              <div className="rounded-[18px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-5 text-center text-[12px] text-[var(--color-text-muted)]">
                {isFil
                  ? 'Walang ulat na tugma sa napiling filter.'
                  : 'No incidents match the selected filters.'}
              </div>
            ) : (
              filteredQueue.map((inc) => {
                const meta = renderStatusMeta(inc);
                const isHighCard = incIsHigh(inc) && inc.status !== 'resolved';
                return (
                  <m.button
                    key={inc.id}
                    layout
                    type="button"
                    onClick={() => navigate(`${portalPrefix}/incidents/${inc.trackingCode}`)}
                    className={`btn-tactile w-full rounded-[20px] border bg-[var(--color-surface-subtle)] p-4 text-left ${
                      isHighCard
                        ? 'border-[#b91c1c] dark:border-[#f87171]'
                        : 'border-[var(--color-border-subtle)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="relative flex h-2.5 w-2.5 shrink-0">
                          {meta.isSlaBreach && (
                            <span className="animate-pulse-ring absolute inset-0 rounded-full bg-[#dc2626]/55" />
                          )}
                          <span
                            className={`relative h-2.5 w-2.5 rounded-full ${
                              isHighCard
                                ? 'bg-[#dc2626]'
                                : inc.duplicateCandidateCode
                                  ? 'bg-[#d97706]'
                                  : inc.status === 'dispatched'
                                    ? 'bg-[#1d4ed8]'
                                    : 'bg-[#15803d]'
                            }`}
                          />
                        </span>
                        <span className="font-display tabular-nums text-[13px] font-bold text-[var(--color-text-primary)]">
                          {inc.trackingCode}
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold text-[#1d4ed8] dark:text-[#60a5fa]">
                        Review
                      </span>
                    </div>
                    <div className="mt-1 text-[13px] font-medium text-[var(--color-text-primary)]">
                      {inc.categoryLabel} • {inc.purok}
                      {inc.householdMembers ? ` • ${inc.householdMembers} pax` : ''}
                    </div>
                    <div className={`mt-1 text-[11.5px] font-medium ${meta.color}`}>
                      {meta.mobile}
                    </div>
                  </m.button>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* ====================================================================
          DESKTOP VIEW (>= 1024px) — Exact Penpot 02B 1440x960 Command Queue
          ==================================================================== */}
      <div className="hidden lg:block">
        {/* 4 Top KPI Tiles (Exact Penpot 4x 266x118 r=26) */}
        <div className="grid grid-cols-4 gap-5">
          <div className="liquid-glass-card rounded-[26px] p-5">
            <div className="text-[13px] font-medium text-[var(--color-text-muted)]">
              Unverified
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="font-display tabular-nums text-[36px] font-medium leading-none text-[var(--color-text-primary)]">
                {unverifiedCount}
              </span>
              <span className="text-[12px] font-semibold text-[var(--color-danger-ink)]">
                {highUrgencyCount} High • 18m
              </span>
            </div>
          </div>

          <div className="liquid-glass-card rounded-[26px] p-5">
            <div className="text-[13px] font-medium text-[var(--color-text-muted)]">
              Vulnerable
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="font-display tabular-nums text-[36px] font-medium leading-none text-[var(--color-text-primary)]">
                {vulnerableCount}
              </span>
              <span className="text-[12px] font-semibold text-[var(--color-warning-ink)]">
                Senior / PWD
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate(`${portalPrefix}/shelters`)}
            className="liquid-glass-card btn-tactile rounded-[26px] p-5 text-left hover:-translate-y-0.5"
          >
            <div className="text-[13px] font-medium text-[var(--color-text-muted)]">
              Evacuees
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="font-display tabular-nums text-[36px] font-medium leading-none text-[var(--color-text-primary)]">
                {totalPct}%
              </span>
              <span className="text-[12px] font-semibold text-[#1d4ed8] tabular-nums dark:text-[#60a5fa]">
                {totalOcc} / {totalCap}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate(`${portalPrefix}/map`)}
            className="liquid-glass-card btn-tactile rounded-[26px] p-5 text-left hover:-translate-y-0.5"
          >
            <div className="text-[13px] font-medium text-[var(--color-text-muted)]">
              Safe Routes
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="font-display tabular-nums text-[36px] font-medium leading-none text-[var(--color-text-primary)]">
                {passableRoutes} / {safeRoutes.length}
              </span>
              <span className="text-[12px] font-semibold text-[var(--color-success)]">
                {impassableRoute ? `${impassableRoute.shortName} Flooded` : 'All Passable'}
              </span>
            </div>
          </button>
        </div>

        {/* Main 2-Column Split: Unified Incident Queue (1fr) + Right Sidebar Cards (344px) */}
        <div className="mt-6 grid grid-cols-[1fr_344px] items-start gap-6">
          {/* Unified Incident Queue Card */}
          <section className="liquid-glass-card rounded-[30px] p-7">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <h2 className="font-display text-[19px] font-semibold text-[var(--color-text-primary)]">
                  Unified Incident Queue
                </h2>
                <span className="rounded-full bg-[var(--color-surface-subtle)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-text-muted)] tabular-nums">
                  {filteredQueue.length} of {sortedQueue.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => navigate(`${portalPrefix}/assisted-intake`)}
                className="btn-tactile flex h-[38px] items-center gap-1.5 rounded-full bg-[#0f2d4a] px-5 text-[12px] font-semibold text-white hover:bg-[#163a5f] dark:bg-white dark:text-[#0f172a]"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                <span>Log Walk-In / Phone-In</span>
              </button>
            </div>

            {/* Desktop Unified Incident Queue Filter Bar (Status + Urgency + Purok) */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 rounded-[18px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 px-2 text-[11px] font-semibold text-[var(--color-text-muted)]">
                  <Filter className="h-3.5 w-3.5" />
                  <span>{isFil ? 'Salain:' : 'Filter:'}</span>
                </span>
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'received', label: 'Unverified' },
                    { id: 'verified', label: 'Verified' },
                    { id: 'dispatched', label: 'Dispatched' },
                    { id: 'resolved', label: 'Resolved' },
                  ] as const
                ).map((tab) => {
                  const active = statusFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatusFilter(tab.id)}
                      className={`btn-tactile rounded-full px-3 py-1.5 text-[11.5px] font-semibold transition-colors ${
                        active
                          ? 'bg-[#0f2d4a] text-white dark:bg-white dark:text-[#0f172a]'
                          : 'bg-[var(--color-surface-card)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <div className="relative">
                  <select
                    value={urgencyFilter}
                    onChange={(e) => setUrgencyFilter(e.target.value as 'all' | UrgencyLevel)}
                    aria-label="Filter queue by urgency"
                    className="h-[32px] appearance-none rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] pl-3 pr-8 text-[11.5px] font-semibold text-[var(--color-text-primary)] focus:outline-none"
                  >
                    <option value="all">All Urgency</option>
                    <option value="high">High</option>
                    <option value="moderate">Moderate</option>
                    <option value="low">Low</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-text-muted)]" />
                </div>
                <div className="relative">
                  <select
                    value={purokFilter}
                    onChange={(e) => setPurokFilter(e.target.value)}
                    aria-label="Filter queue by Purok"
                    className="h-[32px] appearance-none rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] pl-3 pr-8 text-[11.5px] font-semibold text-[var(--color-text-primary)] focus:outline-none"
                  >
                    <option value="all">All Puroks</option>
                    {barangay.puroks.map((x) => purokShortName(barangay, x.code)).map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-text-muted)]" />
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-3.5">
              {filteredQueue.length === 0 ? (
                <div className="rounded-[20px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-8 text-center text-[13px] text-[var(--color-text-muted)]">
                  No incidents match the selected filters.{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('all');
                      setUrgencyFilter('all');
                      setPurokFilter('all');
                    }}
                    className="font-semibold text-[#1d4ed8] underline dark:text-[#60a5fa]"
                  >
                    Reset filters
                  </button>
                </div>
              ) : (
                filteredQueue.map((inc) => {
                  const meta = renderStatusMeta(inc);
                  const isHighCard = incIsHigh(inc) && inc.status !== 'resolved';
                  const urgencyBadge =
                    inc.urgency === 'high' || (inc.urgency as string) === 'critical'
                      ? { label: 'High', cls: 'bg-[var(--color-danger-soft)] text-[var(--color-danger-ink)]' }
                      : inc.urgency === 'moderate'
                        ? { label: 'Moderate', cls: 'bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)]' }
                        : { label: 'Low', cls: 'bg-[var(--color-success-soft)] text-[var(--color-success)]' };
                  return (
                    <m.div
                      key={inc.id}
                      layout
                      className={`flex items-center justify-between gap-4 rounded-[20px] border bg-[var(--color-surface-subtle)] px-5 py-4 ${
                        isHighCard
                          ? 'border-[#b91c1c] dark:border-[#f87171]'
                          : 'border-[var(--color-border-subtle)]'
                      }`}
                    >
                      <div className="flex min-w-0 items-start gap-3.5">
                        <span className="relative mt-1.5 flex h-2.5 w-2.5 shrink-0">
                          {meta.isSlaBreach && (
                            <span className="animate-pulse-ring absolute inset-0 rounded-full bg-[#dc2626]/55" />
                          )}
                          <span
                            className={`relative h-2.5 w-2.5 rounded-full ${
                              isHighCard
                                ? 'bg-[#dc2626]'
                                : inc.duplicateCandidateCode
                                  ? 'bg-[#d97706]'
                                  : inc.status === 'dispatched'
                                    ? 'bg-[#1d4ed8]'
                                    : inc.status === 'resolved'
                                      ? 'bg-[#64748b]'
                                      : 'bg-[#15803d]'
                            }`}
                          />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span className="font-display tabular-nums text-[14px] font-bold text-[var(--color-text-primary)]">
                              {inc.trackingCode}
                            </span>
                            <span className="font-display text-[14px] font-semibold text-[var(--color-text-primary)]">
                              {inc.categoryLabel}
                            </span>
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${urgencyBadge.cls}`}>
                              {urgencyBadge.label}
                            </span>
                          </div>
                          <div className="mt-1 text-[12.5px] text-[var(--color-text-muted)]">
                            {inc.purok}
                            {inc.householdMembers ? ` • ${inc.householdMembers} persons` : ''} •{' '}
                            {inc.duplicateCandidateCode
                              ? `2 Duplicates (${inc.duplicateDistanceM ?? 35}m)`
                              : inc.priorityFlags.length > 0
                                ? inc.priorityFlags
                                    .map((f) =>
                                      f === 'senior'
                                        ? 'Senior'
                                        : f === 'infant'
                                          ? 'Infant'
                                          : f.toUpperCase(),
                                    )
                                    .join(' + ')
                                : inc.sourceChannel}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-5">
                        <span className={`text-[12px] font-semibold tabular-nums ${meta.color}`}>
                          {meta.desktopStatus}
                        </span>
                        <button
                          type="button"
                          onClick={() => navigate(`${portalPrefix}/incidents/${inc.trackingCode}`)}
                          className="btn-tactile flex h-[36px] items-center justify-center rounded-full bg-[#eff6ff] px-5 text-[12px] font-semibold text-[#1d4ed8] hover:bg-[#dbeafe] dark:bg-white/10 dark:text-[#60a5fa]"
                        >
                          Review
                        </button>
                      </div>
                    </m.div>
                  );
                })
              )}
            </div>
          </section>

          {/* Right Column: Live Cluster Map (344x344) + Shelters Live (344x308) */}
          <div className="flex flex-col gap-6">
            <section className="liquid-glass-card rounded-[30px] p-6">
              <h2 className="font-display text-[17px] font-semibold text-[var(--color-text-primary)]">
                Live Cluster Map
              </h2>
              <div className="mt-3.5 h-[228px] overflow-hidden rounded-[20px] border border-[var(--color-border-subtle)]">
                <Suspense
                  fallback={
                    <div className="flex h-full items-center justify-center bg-[var(--color-surface-subtle)] text-[12px] text-[var(--color-text-muted)]">
                      Loading cluster map…
                    </div>
                  }
                >
                  <BarangaySafeMap
                    shelters={shelters}
                    routes={safeRoutes}
                    incidents={incidents}
                    showIncidents
                    showClusters
                    theme={theme}
                    compact
                    onSelectIncident={(code) => navigate(`${portalPrefix}/incidents/${code}`)}
                    className="h-full w-full"
                  />
                </Suspense>
              </div>
              <p className="mt-3 text-[11.5px] text-[var(--color-text-muted)]">
                Dashed circle = 50m duplicate cluster
              </p>
            </section>

            <section className="liquid-glass-card flex-1 rounded-[30px] p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-[17px] font-semibold text-[var(--color-text-primary)]">
                  Shelters Live
                </h2>
                <button
                  type="button"
                  onClick={() => navigate(`${portalPrefix}/shelters`)}
                  className="btn-tactile text-[11.5px] font-semibold text-[#1d4ed8] hover:underline dark:text-[#60a5fa]"
                >
                  Manage
                </button>
              </div>

              <div className="mt-4 space-y-4">
                {shelters.map((sh) => {
                  const pct = Math.round((sh.occupancy / sh.capacity) * 100);
                  const statusColor =
                    sh.status === 'full'
                      ? 'text-[var(--color-danger-ink)]'
                      : sh.status === 'nearly_full'
                        ? 'text-[var(--color-warning-ink)]'
                        : 'text-[var(--color-success)]';
                  const statusLabel =
                    sh.status === 'full'
                      ? 'Full'
                      : sh.status === 'nearly_full'
                        ? 'Nearly Full'
                        : 'Open';
                  return (
                    <div key={sh.id}>
                      <div className="font-display text-[14px] font-semibold text-[var(--color-text-primary)]">
                        {sh.shortName}
                      </div>
                      <div className={`mt-0.5 text-[12px] font-medium tabular-nums ${statusColor}`}>
                        {pct}% • {statusLabel}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      </div>
    </ResponderShell>
  );
};
