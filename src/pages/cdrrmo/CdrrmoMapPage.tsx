import React, { Suspense, lazy, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { m } from 'motion/react';
import { ArrowRight, Building2, MapPin, ShieldAlert } from 'lucide-react';
import { ResponderShell } from '../../components/layout/ResponderShell';
import type { CityMapBarangayNode } from '../../components/map/SanPedroCityMap';
import { CITY_BARANGAYS } from '../../data/seedData';
import { useAlertayoStore } from '../../store/useAlertayoStore';

const SanPedroCityMap = lazy(() =>
  import('../../components/map/SanPedroCityMap').then((mod) => ({
    default: mod.SanPedroCityMap,
  })),
);

const RiversideSafeMap = lazy(() =>
  import('../../components/map/RiversideSafeMap').then((mod) => ({
    default: mod.RiversideSafeMap,
  })),
);

const SPRING_PILL = { type: 'spring' as const, bounce: 0, duration: 0.34 };

/**
 * Dedicated San Pedro CDRRMO City-Wide Operations Map (/cdrrmo/map).
 * Default mode shows all monitored San Pedro City barangay command nodes
 * (completely distinct from Barangay Riverside's street-level map), with
 * a 1-tap toggle to drill into the Riverside Pilot street corridor.
 */
export const CdrrmoMapPage: React.FC = () => {
  const navigate = useNavigate();
  const { theme, advisory, shelters, safeRoutes, incidents, reliefStock } =
    useAlertayoStore();

  const [viewMode, setViewMode] = useState<'city' | 'pilot'>('city');
  const [selectedBarangayId, setSelectedBarangayId] = useState<string>('brgy-riverside');

  const riversideOcc = shelters.reduce((sum, s) => sum + s.occupancy, 0);
  const riversideCap = shelters.reduce((sum, s) => sum + s.capacity, 0);
  const riversideCritCount = incidents.filter(
    (i) => !i.mergedIntoCode && i.urgency === 'high' && i.status !== 'resolved',
  ).length;
  const waterCritical = reliefStock.some(
    (item) => item.id === 'rs-water' && item.status === 'critical',
  );

  const cityNodes: CityMapBarangayNode[] = [
    {
      id: 'brgy-riverside',
      name: 'Brgy. Riverside (Live Pilot)',
      shortName: 'Riverside',
      corridor: 'San Isidro River Corridor',
      lat: 14.3342,
      lng: 121.0298,
      alertLevel: advisory.level,
      evacuees: riversideOcc,
      capacity: riversideCap,
      escalationsLabel: `${riversideCritCount} Crit • ${waterCritical ? '1 Water Req' : 'Water OK'}`,
      isLivePilot: true,
    },
    {
      id: 'brgy-landayan',
      name: CITY_BARANGAYS[0].name,
      shortName: 'Landayan',
      corridor: 'Laguna de Bay Lakeshore',
      lat: 14.3695,
      lng: 121.0595,
      alertLevel: CITY_BARANGAYS[0].alertLevel,
      evacuees: CITY_BARANGAYS[0].evacuees,
      capacity: CITY_BARANGAYS[0].capacity,
      escalationsLabel: CITY_BARANGAYS[0].escalationsLabel,
    },
    {
      id: 'brgy-cuyab',
      name: CITY_BARANGAYS[1].name,
      shortName: 'Cuyab',
      corridor: 'Lakeshore / Urban',
      lat: 14.3532,
      lng: 121.0665,
      alertLevel: CITY_BARANGAYS[1].alertLevel,
      evacuees: CITY_BARANGAYS[1].evacuees,
      capacity: CITY_BARANGAYS[1].capacity,
      escalationsLabel: CITY_BARANGAYS[1].escalationsLabel,
    },
    {
      id: 'brgy-san-antonio',
      name: CITY_BARANGAYS[2].name,
      shortName: 'San Antonio',
      corridor: 'Central Urban Corridor',
      lat: 14.3448,
      lng: 121.0445,
      alertLevel: CITY_BARANGAYS[2].alertLevel,
      evacuees: CITY_BARANGAYS[2].evacuees,
      capacity: CITY_BARANGAYS[2].capacity,
      escalationsLabel: CITY_BARANGAYS[2].escalationsLabel,
    },
    {
      id: 'brgy-nueva',
      name: CITY_BARANGAYS[3].name,
      shortName: 'Nueva',
      corridor: 'Town Proper / Highway',
      lat: 14.3608,
      lng: 121.0368,
      alertLevel: CITY_BARANGAYS[3].alertLevel,
      evacuees: CITY_BARANGAYS[3].evacuees,
      capacity: CITY_BARANGAYS[3].capacity,
      escalationsLabel: CITY_BARANGAYS[3].escalationsLabel,
    },
  ];

  const selectedNode =
    cityNodes.find((n) => n.id === selectedBarangayId) ?? cityNodes[0];
  const selectedPct = Math.round(
    (selectedNode.evacuees / Math.max(1, selectedNode.capacity)) * 100,
  );
  const visibleIncidents = incidents.filter((i) => !i.mergedIntoCode);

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
      {/* Mode Switcher Pill (City 27-Brgy Overview vs Riverside Pilot Street View) */}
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
          <span className="relative z-10">Riverside Pilot Streets</span>
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-6 lg:mt-0 lg:grid-cols-[1fr_380px]">
        {/* Interactive City-Wide Map Card */}
        <section className="liquid-glass-card overflow-hidden rounded-[30px] p-4 lg:p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-[16px] font-semibold text-[var(--color-text-primary)] lg:text-[18px]">
                {viewMode === 'city'
                  ? 'San Pedro City Command Nodes & Lakeshore Watch'
                  : 'Brgy. Riverside Pilot — Live Safe Corridors'}
              </h2>
              <p className="text-[11.5px] text-[var(--color-text-muted)]">
                {viewMode === 'city'
                  ? 'Tap any barangay node to inspect evacuee capacity & alert posture'
                  : 'Live GeoJSON evacuation routes, shelters & critical incident clusters'}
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
                <RiversideSafeMap
                  shelters={shelters}
                  routes={safeRoutes}
                  incidents={visibleIncidents}
                  showShelters
                  showRoutes
                  showIncidents
                  showClusters
                  badgeLabel="CDRRMO Pilot Drill-Down"
                  theme={theme}
                  className="h-full w-full"
                />
              )}
            </Suspense>
          </div>
        </section>

        {/* Right Side Panel: Selected City Barangay Command Card + All 5 Nodes */}
        <div className="flex flex-col gap-5">
          <section className="liquid-glass-card rounded-[28px] p-5 lg:p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#1d4ed8] uppercase dark:text-[#60a5fa]">
                <Building2 className="h-3.5 w-3.5" />
                <span>Selected Barangay Node</span>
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
                {viewMode === 'city' ? 'Pilot Streets' : 'Back to City'}
              </button>
            </div>
          </section>

          <section className="liquid-glass-card rounded-[28px] p-5 lg:p-6">
            <h3 className="font-display text-[15px] font-semibold text-[var(--color-text-primary)]">
              Monitored City Barangays
            </h3>
            <div className="mt-3 space-y-2">
              {cityNodes.map((node) => {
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
