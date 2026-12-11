import React, { Suspense, lazy, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import { ResponderShell } from '../../components/layout/ResponderShell';
import { useAlertayoStore } from '../../store/useAlertayoStore';
import { useActiveBarangay } from '../../hooks/useActiveBarangay';
import { getIncidentSpotlight, shortCode } from '../../utils/incidentSpotlight';

const BarangaySafeMap = lazy(() =>
  import('../../components/map/BarangaySafeMap').then((mod) => ({
    default: mod.BarangaySafeMap,
  })),
);

export const ResponderMapPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const isBdrrmc = location.pathname.startsWith('/bdrrmc');
  const portalPrefix = isBdrrmc ? '/bdrrmc' : '/barangay';
  const { incidents, shelters, safeRoutes, theme } = useAlertayoStore();

  const [showIncidents, setShowIncidents] = useState(true);
  const [showClusters, setShowClusters] = useState(true);
  const [showShelters, setShowShelters] = useState(true);
  const [showRoutes, setShowRoutes] = useState(true);
  const barangay = useActiveBarangay();
  const spotlight = getIncidentSpotlight(incidents);
  const [selectedCode, setSelectedCode] = useState(spotlight.focus?.trackingCode ?? '');
  const criticalCode = spotlight.critical?.trackingCode ?? '';
  const clusterCode = spotlight.cluster?.trackingCode ?? '';
  const clusterTitle = spotlight.cluster
    ? `${clusterCode} + ${shortCode(spotlight.cluster.duplicateCandidateCode)}`
    : 'No duplicate clusters';
  const clusterSub = spotlight.cluster
    ? `${spotlight.cluster.landmark} • ${spotlight.cluster.categoryLabel}`
    : 'All reports unique';
  const criticalSub = spotlight.critical
    ? `${spotlight.critical.landmark} • ${spotlight.critical.priorityFlags.join(' + ') || spotlight.critical.categoryLabel}`
    : 'No unverified critical reports';
  const primaryRoute = safeRoutes.find((r) => r.id === shelters[0]?.recommendedRouteId);

  const activeIncidents = incidents.filter((i) => !i.mergedIntoCode && !i.isFalseReport);
  const clusterCount = activeIncidents.filter((i) => Boolean(i.duplicateCandidateCode)).length;
  const coveredCourt = shelters[0];
  const coveredPct = Math.round((coveredCourt.occupancy / coveredCourt.capacity) * 100);

  return (
    <ResponderShell
      title={
        isBdrrmc
          ? 'Barangay Safe Map & Route Overlay'
          : 'Tactical Safe Map & Incident Overlay'
      }
      mobileSubline={isBdrrmc ? 'BDRRMC • Safe Map View' : 'Tanod • Tactical Map'}
    >
      {/* ====================================================================
          MOBILE VIEW (< 1024px) — Exact Penpot 02A 11 / Responder Safe Map
          ==================================================================== */}
      <div className="lg:hidden">
        {/* Top 3-Chip Overlay Toggle Pill (Exact Penpot 346x42 r=999) */}
        <div className="liquid-glass-card-strong mt-4 flex h-[42px] items-center gap-1 rounded-full p-1">
          {[
            {
              active: showIncidents,
              toggle: () => setShowIncidents((v) => !v),
              label: `Incidents (${activeIncidents.length})`,
            },
            {
              active: showShelters,
              toggle: () => setShowShelters((v) => !v),
              label: `Shelters (${shelters.length})`,
            },
            {
              active: showRoutes,
              toggle: () => setShowRoutes((v) => !v),
              label: `Routes (${safeRoutes.length})`,
            },
          ].map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={chip.toggle}
              className={`btn-tactile flex h-[32px] flex-1 items-center justify-center rounded-full text-[11px] font-semibold transition-colors ${
                chip.active
                  ? 'bg-[#0f2d4a] text-white dark:bg-white dark:text-[#0f172a]'
                  : 'text-[var(--color-text-muted)]'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Interactive Staff Overlay Map */}
        <div className="mt-3.5 h-[360px] overflow-hidden rounded-[26px] border border-white/60 shadow-lg dark:border-white/12">
          <Suspense
            fallback={
              <div className="flex h-full items-center justify-center bg-[var(--color-surface-subtle)] text-[12px] text-[var(--color-text-muted)]">
                Loading Staff Overlay Map…
              </div>
            }
          >
            <BarangaySafeMap
              shelters={shelters}
              routes={safeRoutes}
              incidents={activeIncidents}
              showIncidents={showIncidents}
              showClusters={showClusters}
              showShelters={showShelters}
              showRoutes={showRoutes}
              badgeLabel="Staff Overlay • Live"
              theme={theme}
              onSelectIncident={(code) => setSelectedCode(code)}
              className="h-full w-full"
            />
          </Suspense>
        </div>

        {/* Active Map Alerts Bottom Glass Card (Exact Penpot 346x276 r=28) */}
        <section className="liquid-glass-card mt-3.5 rounded-[28px] p-5">
          <h2 className="font-display text-[15px] font-semibold text-[var(--color-text-primary)]">
            Active Map Alerts ({barangay.shortLabel})
          </h2>

          <div className="mt-3.5 space-y-3">
            <button
              type="button"
              onClick={() => setSelectedCode(criticalCode)}
              className={`btn-tactile flex w-full items-start gap-2.5 rounded-[14px] p-2 text-left ${
                selectedCode === criticalCode
                  ? 'bg-[var(--color-danger-soft)]'
                  : ''
              }`}
            >
              <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#dc2626]" />
              <div>
                <div className="font-display text-[13px] font-semibold text-[var(--color-text-primary)]">
                  {criticalCode || '—'} • Critical Rescue
                </div>
                <div className="text-[11.5px] text-[var(--color-text-muted)]">
                  {criticalSub}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSelectedCode(clusterCode)}
              className={`btn-tactile flex w-full items-start gap-2.5 rounded-[14px] p-2 text-left ${
                selectedCode === clusterCode
                  ? 'bg-[var(--color-warning-soft)]'
                  : ''
              }`}
            >
              <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#d97706]" />
              <div>
                <div className="font-display text-[13px] font-semibold text-[var(--color-text-primary)]">
                  {clusterTitle} • 50m Cluster
                </div>
                <div className="text-[11.5px] text-[var(--color-text-muted)]">
                  {clusterSub}
                </div>
              </div>
            </button>

            <div className="flex items-start gap-2.5 px-2">
              <span
                className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                  coveredCourt.status === 'full'
                    ? 'bg-[#dc2626]'
                    : coveredCourt.status === 'nearly_full'
                      ? 'bg-[#d97706]'
                      : 'bg-[#15803d]'
                }`}
              />
              <div>
                <div className="font-display text-[13px] font-semibold text-[var(--color-text-primary)]">
                  {coveredCourt.name} •{' '}
                  {coveredCourt.status === 'full'
                    ? 'Full'
                    : coveredCourt.status === 'nearly_full'
                      ? 'Nearly Full'
                      : 'Open'}
                </div>
                <div className="text-[11.5px] text-[var(--color-text-muted)] tabular-nums">
                  {coveredCourt.occupancy} / {coveredCourt.capacity} ({coveredPct}%) via {primaryRoute?.shortName ?? barangay.primaryRouteName}
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate(`${portalPrefix}/incidents/${selectedCode}`)}
            className="btn-tactile mt-4 flex h-[40px] w-full items-center justify-center rounded-full bg-[#0f2d4a] text-[12.5px] font-semibold text-white dark:bg-white dark:text-[#0f172a]"
          >
            Open Selected Incident Triage
          </button>
        </section>
      </div>

      {/* ====================================================================
          DESKTOP VIEW (>= 1024px) — Exact Penpot 02B 1440x960 Responder Map
          ==================================================================== */}
      <div className="hidden lg:block">
        {/* Top Overlay Filter Toolbar (1124x52 r=999) */}
        <div className="liquid-glass-card flex h-[52px] items-center justify-between rounded-full px-2.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-[36px] items-center rounded-full bg-[#0f2d4a] px-4 text-[11.5px] font-semibold text-white dark:bg-white dark:text-[#0f172a]">
              Staff Map Overlay
            </span>
            {[
              {
                active: showIncidents,
                toggle: () => setShowIncidents((v) => !v),
                label: `Live Incidents (${activeIncidents.length})`,
              },
              {
                active: showClusters,
                toggle: () => setShowClusters((v) => !v),
                label: `50m Clusters (${clusterCount})`,
              },
              {
                active: showShelters,
                toggle: () => setShowShelters((v) => !v),
                label: `Shelters (${shelters.length})`,
              },
              {
                active: showRoutes,
                toggle: () => setShowRoutes((v) => !v),
                label: `Safe Routes (${safeRoutes.length})`,
              },
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={chip.toggle}
                className={`btn-tactile flex h-[36px] items-center gap-1.5 rounded-full px-4 text-[11.5px] font-semibold transition-colors ${
                  chip.active
                    ? 'bg-[#eff6ff] text-[#1d4ed8] dark:bg-[#1d4ed8]/25 dark:text-[#93c5fd]'
                    : 'bg-[var(--color-surface-pill)] text-[var(--color-text-muted)]'
                }`}
              >
                {chip.active && <Check className="h-3.5 w-3.5" strokeWidth={2.2} />}
                <span>{chip.label}</span>
              </button>
            ))}
          </div>

          <span className="pr-4 text-[12px] font-semibold text-[var(--color-success)]">
            Map Saved for Offline
          </span>
        </div>

        {/* 2-Column Split: Staff Map (1fr) + Right Cards (380px) */}
        <div className="mt-5 grid grid-cols-[1fr_380px] gap-6">
          <div className="h-[756px] overflow-hidden rounded-[30px] border border-white/70 shadow-xl dark:border-white/12">
            <Suspense
              fallback={
                <div className="flex h-full items-center justify-center bg-[var(--color-surface-subtle)] text-[13px] text-[var(--color-text-muted)]">
                  Loading {barangay.officialName} Staff Map…
                </div>
              }
            >
              <BarangaySafeMap
                shelters={shelters}
                routes={safeRoutes}
                incidents={activeIncidents}
                showIncidents={showIncidents}
                showClusters={showClusters}
                showShelters={showShelters}
                showRoutes={showRoutes}
                badgeLabel="Staff Overlay • Live"
                theme={theme}
                onSelectIncident={(code) => setSelectedCode(code)}
                className="h-full w-full"
              />
            </Suspense>
          </div>

          <div className="flex flex-col gap-6">
            {/* Pinned Active Incidents Card (380x412 r=30) */}
            <section className="liquid-glass-card rounded-[30px] p-7">
              <h2 className="font-display text-[18px] font-semibold text-[var(--color-text-primary)]">
                Pinned Active Incidents
              </h2>

              <div className="mt-4 space-y-3">
                {[
                  spotlight.critical && {
                    code: spotlight.critical.trackingCode,
                    title: `${spotlight.critical.trackingCode} • Critical`,
                    sub: `${spotlight.critical.purok} • ${criticalSub.split(' • ')[1] ?? ''} • ${spotlight.critical.ageMinutes ?? 0}m`,
                    critical: true,
                  },
                  spotlight.cluster && {
                    code: clusterCode,
                    title: clusterTitle,
                    sub: `${spotlight.cluster.landmark} • 50m Duplicate Cluster`,
                    critical: false,
                  },
                  spotlight.dispatched && {
                    code: spotlight.dispatched.trackingCode,
                    title: `${spotlight.dispatched.trackingCode} • Dispatched`,
                    sub: `${spotlight.dispatched.purok} • ${spotlight.dispatched.assignedTeam ?? 'Team'} En Route`,
                    critical: false,
                  },
                ]
                  .filter((x): x is { code: string; title: string; sub: string; critical: boolean } => Boolean(x))
                  .map((item) => {
                  const selected = selectedCode === item.code;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => setSelectedCode(item.code)}
                      className={`btn-tactile w-full rounded-[18px] border bg-[var(--color-surface-subtle)] px-4 py-3.5 text-left transition-colors ${
                        item.critical
                          ? 'border-[#b91c1c] dark:border-[#f87171]'
                          : selected
                            ? 'border-[#1d4ed8]'
                            : 'border-[var(--color-border-subtle)]'
                      }`}
                    >
                      <div className="font-display text-[13px] font-semibold text-[var(--color-text-primary)]">
                        {item.title}
                      </div>
                      <div className="mt-0.5 text-[11.5px] text-[var(--color-text-muted)]">
                        {item.sub}
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => navigate(`${portalPrefix}/incidents/${selectedCode}`)}
                className="btn-tactile mt-5 flex h-[42px] w-full items-center justify-center rounded-full bg-[#0f2d4a] text-[12.5px] font-semibold text-white hover:bg-[#163a5f] dark:bg-white dark:text-[#0f172a]"
              >
                Jump to Selected Triage Detail
              </button>
            </section>

            {/* Live Route & Shelter Status Card (380x320 r=30) */}
            <section className="liquid-glass-card flex-1 rounded-[30px] p-7">
              <h2 className="font-display text-[18px] font-semibold text-[var(--color-text-primary)]">
                Live Route &amp; Shelter Status
              </h2>

              <div className="mt-5 space-y-4 text-[13px]">
                {safeRoutes.map((route) => {
                  const statusColor =
                    route.status === 'passable'
                      ? 'text-[var(--color-success)]'
                      : route.status === 'caution'
                        ? 'text-[var(--color-warning-ink)]'
                        : 'text-[var(--color-danger-ink)]';
                  const statusText =
                    route.status === 'passable'
                      ? 'Passable (Dry)'
                      : route.status === 'caution'
                        ? 'Caution (Knee-Deep)'
                        : 'Impassable (Flooded)';
                  return (
                    <div key={route.id} className="flex items-center justify-between gap-2">
                      <span className="font-medium text-[var(--color-text-primary)]">
                        {route.name}
                      </span>
                      <span className={`text-[12px] font-semibold ${statusColor}`}>
                        {statusText}
                      </span>
                    </div>
                  );
                })}

                <div className="flex items-center justify-between gap-2 border-t border-[var(--color-border-subtle)] pt-4 tabular-nums">
                  <span className="font-medium text-[var(--color-text-primary)]">
                    {coveredCourt.shortName} • {coveredCourt.occupancy}/{coveredCourt.capacity}
                  </span>
                  <span className="text-[12px] font-semibold text-[var(--color-success)]">
                    {coveredCourt.status === 'open' ? 'Open' : 'Nearly Full'} ({coveredPct}%)
                  </span>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </ResponderShell>
  );
};
