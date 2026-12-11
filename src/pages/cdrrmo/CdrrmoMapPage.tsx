import React, { Suspense, lazy, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { m } from 'motion/react';
import { ArrowRight, Building2, MapPin, ShieldAlert } from 'lucide-react';
import { ResponderShell } from '../../components/layout/ResponderShell';
import type { CityMapBarangayNode } from '../../components/map/SanPedroCityMap';
import { useAlertayoStore } from '../../store/useAlertayoStore';
import { useLiveBarangaySummaries } from '../../hooks/useActiveBarangay';

const SanPedroCityMap = lazy(() =>
  import('../../components/map/SanPedroCityMap').then((mod) => ({
    default: mod.SanPedroCityMap,
  })),
);

const BarangaySafeMap = lazy(() =>
  import('../../components/map/BarangaySafeMap').then((mod) => ({
    default: mod.BarangaySafeMap,
  })),
);

const SPRING_PILL = { type: 'spring' as const, bounce: 0, duration: 0.34 };

/**
 * Dedicated San Pedro CDRRMO City-Wide Operations Map (/cdrrmo/map).
 * Default mode shows all monitored San Pedro City barangay command nodes
 * (distinct from the barangay street-level maps), with a 1-tap toggle to
 * drill into the streets of any of the 27 barangays.
 */
export const CdrrmoMapPage: React.FC = () => {
  const navigate = useNavigate();
  const theme = useAlertayoStore((st) => st.theme);
  const activeBarangayId = useAlertayoStore((st) => st.activeBarangayId);
  const liveBarangays = useLiveBarangaySummaries();

  const [viewMode, setViewMode] = useState<'city' | 'pilot'>('city');
  const [selectedBarangayId, setSelectedBarangayId] = useState<string>(activeBarangayId);

  /* All 27 barangays, from their live operations data. */
  const LEVEL_RANK: Record<string, number> = { red: 0, orange: 1, yellow: 2, info: 3, normal: 4 };
  const cityNodes: CityMapBarangayNode[] = liveBarangays
    .map((b) => ({
      id: b.profile.id,
      name: `${b.profile.shortLabel}${b.profile.coverage === 'primary' ? ' (Primary)' : ''}`,
      shortName: b.profile.name,
      corridor: b.profile.corridor,
      lat: b.profile.map.center[0],
      lng: b.profile.map.center[1],
      boundary: b.profile.map.boundary,
      alertLevel: b.ops.advisory.level,
      evacuees: b.evacuees,
      capacity: b.capacity,
      escalationsLabel: `${b.criticalIncidents} High • ${b.waterCritical ? 'Low on Water' : 'Water OK'}`,
      isLivePilot: b.profile.coverage === 'primary',
    }))
    .sort((x, y) => {
      if (x.isLivePilot) return -1;
      if (y.isLivePilot) return 1;
      return LEVEL_RANK[x.alertLevel] - LEVEL_RANK[y.alertLevel] || y.evacuees - x.evacuees;
    });
  const [listFilter, setListFilter] = useState<'urgent' | 'all'>('urgent');
  const listedNodes =
    listFilter === 'all'
      ? cityNodes
      : cityNodes.filter((n) => n.isLivePilot || n.alertLevel === 'red' || n.alertLevel === 'orange' || n.id === selectedBarangayId);
  const levelCounts = cityNodes.reduce<Record<string, number>>((acc, n) => {
    acc[n.alertLevel] = (acc[n.alertLevel] ?? 0) + 1;
    return acc;
  }, {});

  const selectedNode =
    cityNodes.find((n) => n.id === selectedBarangayId) ?? cityNodes[0];
  const selectedPct = Math.round(
    (selectedNode.evacuees / Math.max(1, selectedNode.capacity)) * 100,
  );
  /* Street drill-down follows the selected barangay. */
  const drill =
    liveBarangays.find((b) => b.profile.id === selectedBarangayId) ??
    liveBarangays.find((b) => b.isActive) ??
    liveBarangays[0];
  const visibleIncidents = drill.ops.incidents.filter((i) => !i.mergedIntoCode);

  const getAlertPill = (lvl: string) => {
    if (lvl === 'red')
      return 'bg-[var(--color-danger-soft)] text-[var(--color-danger-ink)]';
    if (lvl === 'orange')
      return 'bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)]';
    if (lvl === 'yellow')
      return 'bg-[#fef9c3] text-[#a16207] dark:bg-[#ca8a04]/25 dark:text-[#facc15]';
    return 'bg-[var(--color-success-soft)] text-[var(--color-success)]';
  };

  return (
    <ResponderShell
      title="San Pedro City Tactical Map"
      mobileSubline="City EOC • 27-Brgy Map"
    >
      {/* Mode Switcher Pill (City 27-Brgy Overview vs Live Barangay Street View) */}
      <div className="liquid-glass-card-strong mt-4 flex h-[44px] w-full max-w-[380px] items-center rounded-full p-1 lg:mt-0 lg:mb-5">
        <button
          type="button"
          onClick={() => setViewMode('city')}
          className={`btn-tactile relative flex h-full flex-1 items-center justify-center rounded-full text-[11.5px] transition-colors ${
            viewMode === 'city'
              ? 'font-semibold text-white dark:text-[#0f172a]'
              : 'font-medium text-[var(--color-text-primary)]'
          }`}
        >
          {viewMode === 'city' && (
            <m.span
              layoutId="cdrrmo-map-mode"
              transition={SPRING_PILL}
              className="absolute inset-0 rounded-full bg-[#0f2d4a] dark:bg-white"
            />
          )}
          <span className="relative z-10">San Pedro City (27 Brgys)</span>
        </button>
        <button
          type="button"
          onClick={() => setViewMode('pilot')}
          className={`btn-tactile relative flex h-full flex-1 items-center justify-center rounded-full text-[11.5px] transition-colors ${
            viewMode === 'pilot'
              ? 'font-semibold text-white dark:text-[#0f172a]'
              : 'font-medium text-[var(--color-text-primary)]'
          }`}
        >
          {viewMode === 'pilot' && (
            <m.span
              layoutId="cdrrmo-map-mode"
              transition={SPRING_PILL}
              className="absolute inset-0 rounded-full bg-[#0f2d4a] dark:bg-white"
            />
          )}
          <span className="relative z-10">{drill.profile.name} Streets</span>
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-6 lg:mt-0 lg:grid-cols-[1fr_380px]">
        {/* Interactive City-Wide Map Card */}
        <section className="liquid-glass-card overflow-hidden rounded-[30px] p-4 lg:p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-[16px] font-semibold text-[var(--color-text-primary)] lg:text-[18px]">
                {viewMode === 'city'
                  ? 'All 27 San Pedro Barangays'
                  : `${drill.profile.shortLabel} — Live Safe Corridors`}
              </h2>
              <p className="text-[11.5px] text-[var(--color-text-muted)]">
                {viewMode === 'city'
                  ? `Colored by alert level • ${levelCounts.red ?? 0} Red • ${levelCounts.orange ?? 0} Orange • ${levelCounts.yellow ?? 0} Yellow • ${levelCounts.normal ?? 0} Normal`
                  : 'Live evacuation routes, shelters & critical incident areas'}
              </p>
            </div>
          </div>

          <div className="h-[340px] overflow-hidden rounded-[22px] border border-[var(--color-border-subtle)] lg:h-[600px]">
            <Suspense
              fallback={
                <div className="flex h-full items-center justify-center bg-[var(--color-surface-subtle)] text-[12px] text-[var(--color-text-muted)]">
                  Loading San Pedro City Map…
                </div>
              }
            >
              {viewMode === 'city' ? (
                <SanPedroCityMap
                  nodes={cityNodes}
                  selectedId={selectedBarangayId}
                  theme={theme}
                  onSelectNode={setSelectedBarangayId}
                  className="h-full w-full"
                />
              ) : (
                <BarangaySafeMap
                  key={drill.profile.id}
                  profile={drill.profile}
                  shelters={drill.ops.shelters}
                  routes={drill.ops.safeRoutes}
                  incidents={visibleIncidents}
                  showShelters
                  showRoutes
                  showIncidents
                  showClusters
                  badgeLabel={`CDRRMO Drill-Down • ${drill.profile.shortLabel}`}
                  theme={theme}
                  className="h-full w-full"
                />
              )}
            </Suspense>
          </div>
        </section>

        {/* Right Side Panel: Selected barangay + list of all 27 */}
        <div className="flex flex-col gap-5">
          <section className="liquid-glass-card rounded-[28px] p-5 lg:p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#1d4ed8] uppercase dark:text-[#60a5fa]">
                <Building2 className="h-3.5 w-3.5" />
                <span>Selected Barangay</span>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold uppercase ${getAlertPill(selectedNode.alertLevel)}`}
              >
                {selectedNode.alertLevel}
              </span>
            </div>

            <div className="mt-2 font-display text-[17px] font-bold text-[var(--color-text-primary)]">
              {selectedNode.name}
            </div>
            <p className="mt-0.5 flex items-center gap-1 text-[11.5px] text-[var(--color-text-muted)]">
              <MapPin className="h-3 w-3 shrink-0" />
              <span>{selectedNode.corridor}</span>
            </p>

            <div className="mt-4 rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3.5">
              <div className="flex items-baseline justify-between text-[12px]">
                <span className="font-medium text-[var(--color-text-muted)]">
                  Shelter Evacuees
                </span>
                <span className="font-bold text-[var(--color-text-primary)] tabular-nums">
                  {selectedNode.evacuees} / {selectedNode.capacity} ({selectedPct}%)
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-black/8 dark:bg-white/10">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    selectedPct >= 85
                      ? 'bg-[#d97706]'
                      : selectedPct >= 65
                        ? 'bg-[#1d4ed8]'
                        : 'bg-[#15803d]'
                  }`}
                  style={{ width: `${selectedPct}%` }}
                />
              </div>
              <div className="mt-2 flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--color-danger-ink)]">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                <span>Escalations: {selectedNode.escalationsLabel}</span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => navigate('/cdrrmo/requests')}
                className="btn-tactile flex h-[40px] items-center justify-center gap-1 rounded-full bg-[#0f2d4a] text-[11.5px] font-semibold text-white dark:bg-white dark:text-[#0f172a]"
              >
                <span>Dispatch Relief</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode(viewMode === 'city' ? 'pilot' : 'city')}
                className="btn-tactile flex h-[40px] items-center justify-center rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-[11.5px] font-semibold text-[var(--color-text-primary)]"
              >
                {viewMode === 'city' ? `${drill.profile.name} Streets` : 'Back to City'}
              </button>
            </div>
          </section>

          <section className="liquid-glass-card rounded-[28px] p-5 lg:p-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-[15px] font-semibold text-[var(--color-text-primary)]">
                Barangays
              </h3>
              <div className="flex rounded-full bg-[var(--color-surface-subtle)] p-0.5 text-[10.5px] font-semibold">
                {(['urgent', 'all'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setListFilter(f)}
                    className={`rounded-full px-2.5 py-1 transition-colors ${
                      listFilter === f
                        ? 'bg-[#0f2d4a] text-white dark:bg-white dark:text-[#0f172a]'
                        : 'text-[var(--color-text-muted)]'
                    }`}
                  >
                    {f === 'urgent' ? 'Red & Orange' : `All ${cityNodes.length}`}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-3 max-h-[420px] space-y-2 overflow-y-auto pr-1">
              {listedNodes.map((node) => {
                const active = node.id === selectedBarangayId;
                const pct = Math.round((node.evacuees / Math.max(1, node.capacity)) * 100);
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => {
                      setSelectedBarangayId(node.id);
                      setViewMode('city');
                    }}
                    className={`btn-tactile flex w-full items-center justify-between gap-2 rounded-[15px] border px-3.5 py-2.5 text-left transition-colors ${
                      active
                        ? 'border-[#1d4ed8] bg-[var(--color-info-soft)]/70'
                        : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate font-display text-[12.5px] font-semibold text-[var(--color-text-primary)]">
                        {node.name}
                      </div>
                      <div className="text-[10.5px] text-[var(--color-text-muted)] tabular-nums">
                        {node.evacuees} / {node.capacity} ({pct}%)
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${getAlertPill(node.alertLevel)}`}
                    >
                      {node.alertLevel}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </ResponderShell>
  );
};
