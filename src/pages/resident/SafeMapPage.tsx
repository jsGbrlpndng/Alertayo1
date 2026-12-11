import React, { Suspense, lazy, useState } from 'react';
import { m } from 'motion/react';
import { Check, MapPin, Navigation, ShieldAlert } from 'lucide-react';
import { ResidentShell } from '../../components/layout/ResidentShell';
import { ListenButton } from '../../components/accessibility/ListenButton';
import { getCopy } from '../../data/i18n';
import { useActiveBarangay } from '../../hooks/useActiveBarangay';
import { useAlertayoStore } from '../../store/useAlertayoStore';

const BarangaySafeMap = lazy(() =>
  import('../../components/map/BarangaySafeMap').then((mod) => ({
    default: mod.BarangaySafeMap,
  })),
);

const SPRING_PILL = { type: 'spring' as const, bounce: 0, duration: 0.34 };

export const SafeMapPage: React.FC = () => {
  const {
    lang,
    theme,
    shelters,
    safeRoutes,
    selectedShelterId,
    highlightedRouteId,
    setSelectedShelterId,
    setHighlightedRouteId,
  } = useAlertayoStore();

  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
  const [showShelters, setShowShelters] = useState(true);
  const [showRoutes, setShowRoutes] = useState(true);
  const [showFloodZones, setShowFloodZones] = useState(true);

  const barangay = useActiveBarangay();
  const t = getCopy(lang, barangay);
  const selectedShelter =
    shelters.find((s) => s.id === selectedShelterId) ?? shelters[0];
  const selectedPct = Math.round(
    (selectedShelter.occupancy / selectedShelter.capacity) * 100,
  );

  // =========================================================================
  // AC-04: Pure-HTML Low-Data List View (<15 KB • Zero Map Tiles Loaded)
  // Exact match to Penpot [STATE] Low-Data List View (<15 KB)
  // =========================================================================
  if (viewMode === 'list') {
    return (
      <ResidentShell backdropVariant="calm" hideChrome>
        <div className="min-h-screen bg-[#f8fafc] pb-10 text-[#0f172a]">
          <header className="flex h-[60px] items-center justify-between bg-[#0f2d4a] px-5 text-white">
            <span className="font-display text-[15px] font-bold">
              {t.map.lowDataHeader}
            </span>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className="btn-tactile flex h-[30px] items-center justify-center rounded-full bg-[#1d4ed8] px-4 text-[11px] font-semibold text-white"
            >
              {t.map.mapView}
            </button>
          </header>

          <main className="mx-auto max-w-[760px] px-5 pt-4">
            <div className="flex h-[32px] items-center justify-center rounded-full bg-[#dcfce7] px-3 text-center text-[11px] font-semibold text-[#15803d]">
              {t.map.lowDataPill}
            </div>

            <h1 className="mt-5 font-display text-[17px] font-bold text-[#0f172a]">
              Evacuation Centers ({shelters.length})
            </h1>
            <div className="mt-3 space-y-3">
              {shelters.map((s) => {
                const pct = Math.round((s.occupancy / s.capacity) * 100);
                const badge =
                  s.status === 'full'
                    ? { text: 'FULL', bg: 'bg-[#fee2e2]', fg: 'text-[#b91c1c]' }
                    : s.status === 'nearly_full'
                      ? {
                          text: 'NEARLY FULL',
                          bg: 'bg-[#fef3c7]',
                          fg: 'text-[#b45309]',
                        }
                      : { text: 'OPEN', bg: 'bg-[#dcfce7]', fg: 'text-[#15803d]' };

                return (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-3 rounded-[16px] border border-[#cbd5e1] bg-white px-4 py-3.5"
                  >
                    <div className="min-w-0">
                      <div className="font-display text-[14px] font-bold text-[#0f172a]">
                        {s.name}
                      </div>
                      <div className="mt-1 text-[11.5px] text-[#475569] tabular-nums">
                        {s.occupancy} / {s.capacity} ({pct}%) • {s.note}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-3 py-1.5 text-[10px] font-bold ${badge.bg} ${badge.fg}`}
                    >
                      {badge.text}
                    </span>
                  </div>
                );
              })}
            </div>

            <h2 className="mt-7 font-display text-[17px] font-bold text-[#0f172a]">
              {t.map.officialSafeRoutes} ({safeRoutes.length})
            </h2>
            <div className="mt-3 space-y-3">
              {safeRoutes.map((r) => {
                const badge =
                  r.status === 'passable'
                    ? {
                        text: 'PASSABLE',
                        bg: 'bg-[#dcfce7]',
                        fg: 'text-[#15803d]',
                      }
                    : r.status === 'caution'
                      ? {
                          text: 'CAUTION',
                          bg: 'bg-[#fef3c7]',
                          fg: 'text-[#b45309]',
                        }
                      : {
                          text: 'IMPASSABLE',
                          bg: 'bg-[#fee2e2]',
                          fg: 'text-[#b91c1c]',
                        };
                return (
                  <div
                    key={r.id}
                    className="flex items-center justify-between gap-3 rounded-[16px] border border-[#cbd5e1] bg-white px-4 py-3.5"
                  >
                    <div className="min-w-0">
                      <div className="font-display text-[14px] font-bold text-[#0f172a]">
                        {r.name}
                      </div>
                      <div className="mt-1 text-[11.5px] text-[#475569]">
                        {lang === 'fil' ? r.conditionTextFil : r.conditionText}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-3 py-1.5 text-[10px] font-bold ${badge.bg} ${badge.fg}`}
                    >
                      {badge.text}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 rounded-[16px] border border-[#bfdbfe] bg-[#eff6ff] p-4">
              <div className="text-[12px] font-bold text-[#0f2d4a]">
                Brgy. Desk: (02) 8868-1204 • CDRRMO: 911
              </div>
              <div className="mt-1 text-[11px] font-medium text-[#1d4ed8]">
                {t.map.lowDataFooterSub}
              </div>
            </div>
          </main>
        </div>
      </ResidentShell>
    );
  }

  const handleToggleHighlight = () => {
    const targetRoute = selectedShelter.recommendedRouteId || 'route-high-road';
    setHighlightedRouteId(highlightedRouteId === targetRoute ? null : targetRoute);
  };

  const shelterVoiceText =
    lang === 'fil'
      ? `${selectedShelter.name}. May ${selectedShelter.occupancy} sa ${selectedShelter.capacity} katao sa loob, o ${selectedPct} porsyento. Status: ${
          selectedShelter.status === 'full'
            ? 'Puno na. Pumunta sa ibang bukas na shelter.'
            : selectedShelter.status === 'nearly_full'
              ? 'Halos puno na.'
              : 'Bukas at maluwag pa.'
        } Ligtas na daan: ${selectedShelter.walkDistanceText}.`
      : `${selectedShelter.name}. Currently ${selectedShelter.occupancy} of ${selectedShelter.capacity} people, ${selectedPct} percent full. Status: ${
          selectedShelter.status === 'full'
            ? 'Full, please proceed to another open center.'
            : selectedShelter.status === 'nearly_full'
              ? 'Nearly full.'
              : 'Open and accepting families.'
        } Recommended route: ${selectedShelter.walkDistanceText}.`;

  return (
    <ResidentShell backdropVariant="calm">
      {/* ====================================================================
          MOBILE VIEW (< 1024px) — Exact Penpot 01A [LIQUID] 02 / Safe Map
          ==================================================================== */}
      <div className="lg:hidden">
        {/* Top Map / List Switcher Pill (Exact Penpot 346x44px r=999) */}
        <div className="liquid-glass-card-strong mt-4 flex h-[44px] items-center rounded-full p-1">
          <button
            type="button"
            onClick={() => setViewMode('map')}
            className="btn-tactile relative flex h-full flex-1 items-center justify-center rounded-full text-[12px] font-semibold text-white"
          >
            <m.span
              layoutId="mobile-map-switch"
              transition={SPRING_PILL}
              className="absolute inset-0 rounded-full bg-[#0f2d4a] dark:bg-white"
            />
            <span className="relative z-10 dark:text-[#0f172a]">{t.map.mapView}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className="btn-tactile flex h-full flex-1 items-center justify-center rounded-full text-[12px] font-medium text-[var(--color-text-muted)]"
          >
            {t.map.listView}
          </button>
        </div>

        {/* Interactive Leaflet Map Canvas */}
        <div className="mt-3.5 h-[360px] overflow-hidden rounded-[26px] border border-white/60 shadow-lg dark:border-white/12">
          <Suspense
            fallback={
              <div className="flex h-full items-center justify-center bg-[var(--color-surface-subtle)] text-[12px] text-[var(--color-text-muted)]">
                Loading {barangay.officialName} map…
              </div>
            }
          >
            <BarangaySafeMap
              shelters={shelters}
              routes={safeRoutes}
              selectedShelterId={selectedShelter.id}
              highlightedRouteId={highlightedRouteId}
              showShelters={showShelters}
              showRoutes={showRoutes}
              showFloodZones={showFloodZones}
              theme={theme}
              onSelectShelter={setSelectedShelterId}
              className="h-full w-full"
            />
          </Suspense>
        </div>

        {/* Spring Slide-Up Liquid Glass Bottom Sheet (Exact Penpot 346x260px r=28) */}
        <m.section
          key={selectedShelter.id}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', bounce: 0.14, duration: 0.42 }}
          className="liquid-glass-card mt-3.5 rounded-[28px] p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h1 className="font-display text-[17px] font-semibold text-[var(--color-text-primary)]">
              {selectedShelter.name}
            </h1>
            <div className="flex items-center gap-2">
              <ListenButton
                id="map-shelter-voice"
                text={shelterVoiceText}
                lang={lang}
                variant="surface"
              />
              <span
                className={`text-[12px] font-semibold ${
                  selectedShelter.status === 'full'
                    ? 'text-[var(--color-danger-ink)]'
                    : selectedShelter.status === 'nearly_full'
                      ? 'text-[var(--color-warning-ink)]'
                      : 'text-[var(--color-success)]'
                }`}
              >
                {selectedShelter.status === 'full'
                  ? t.home.statusFull
                  : selectedShelter.status === 'nearly_full'
                    ? t.home.statusNearlyFull
                    : t.home.statusOpen}
              </span>
            </div>
          </div>

          <p className="mt-1 text-[12px] text-[var(--color-text-muted)] tabular-nums">
            {selectedShelter.occupancy} of {selectedShelter.capacity} persons •{' '}
            {selectedShelter.families} families • {selectedShelter.facilities[0]}
          </p>

          {/* Animated Capacity Bar */}
          <div className="mt-3 h-[8px] w-full overflow-hidden rounded-full bg-[#e2e8f0] dark:bg-white/10">
            <m.div
              initial={{ width: 0 }}
              animate={{ width: `${selectedPct}%` }}
              transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
              className={`h-full rounded-full ${
                selectedPct >= 100
                  ? 'bg-[#dc2626]'
                  : selectedPct >= 85
                    ? 'bg-[#d97706]'
                    : 'bg-[#15803d]'
              }`}
            />
          </div>

          {/* Official Safe Routes List */}
          <div className="mt-4 space-y-2.5">
            {safeRoutes.map((route) => {
              const color =
                route.status === 'passable'
                  ? 'text-[var(--color-success)]'
                  : route.status === 'caution'
                    ? 'text-[var(--color-warning-ink)]'
                    : 'text-[var(--color-danger-ink)]';
              const statusLabel =
                route.status === 'passable'
                  ? t.map.passable
                  : route.status === 'caution'
                    ? t.map.caution
                    : t.map.flooded;
              return (
                <button
                  key={route.id}
                  type="button"
                  onClick={() =>
                    setHighlightedRouteId(
                      highlightedRouteId === route.id ? null : route.id,
                    )
                  }
                  className="btn-tactile flex w-full items-center justify-between text-left text-[13px]"
                >
                  <span className="font-medium text-[var(--color-text-primary)]">
                    {route.shortName}
                  </span>
                  <span className={`text-[12px] font-semibold ${color}`}>
                    {statusLabel}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleToggleHighlight}
            className="btn-tactile mt-4 flex h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#0f2d4a] text-[13px] font-semibold text-white dark:bg-white dark:text-[#0f172a]"
          >
            <Navigation className="h-4 w-4" strokeWidth={1.8} />
            <span>
              {highlightedRouteId ? 'Safe Route Highlighted' : t.map.highlightRoute}
            </span>
          </button>
        </m.section>
      </div>

      {/* ====================================================================
          DESKTOP VIEW (>= 1024px) — Exact Penpot 01B 1440x960 Safe Map Layout
          ==================================================================== */}
      <div className="hidden lg:block">
        {/* Top Floating Filter Toolbar (Exact Penpot 1344x56px r=999) */}
        <div className="liquid-glass-card mt-5 flex h-[56px] items-center justify-between rounded-full px-2.5">
          <div className="flex items-center gap-4">
            {/* Map / List Segmented Pill */}
            <div className="flex items-center rounded-full bg-[var(--color-surface-pill)] p-1">
              <button
                type="button"
                onClick={() => setViewMode('map')}
                className="btn-tactile flex h-[38px] items-center rounded-full bg-[#0f2d4a] px-5 text-[12px] font-semibold text-white dark:bg-white dark:text-[#0f172a]"
              >
                {t.map.mapView}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className="btn-tactile flex h-[38px] items-center rounded-full px-5 text-[12px] font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
              >
                {t.map.listView}
              </button>
            </div>

            {/* Layer Toggle Chips */}
            <div className="flex items-center gap-2.5">
              {[
                {
                  active: showShelters,
                  toggle: () => setShowShelters((v) => !v),
                  label: t.map.sheltersLayer,
                },
                {
                  active: showRoutes,
                  toggle: () => setShowRoutes((v) => !v),
                  label: t.map.routesLayer,
                },
                {
                  active: showFloodZones,
                  toggle: () => setShowFloodZones((v) => !v),
                  label: t.map.floodZonesLayer,
                },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={chip.toggle}
                  className={`btn-tactile flex h-[36px] items-center gap-1.5 rounded-full px-4 text-[12px] font-semibold transition-colors ${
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
          </div>

          <div className="flex items-center gap-2 pr-4 text-[12px] font-medium text-[var(--color-success)]">
            <span className="h-2 w-2 rounded-full bg-[#15803d] dark:bg-[#4ade80]" />
            <span>{t.map.offlineBadgeFull}</span>
          </div>
        </div>

        {/* Main 2-Column Split: Large Map (left) + 436px Side Cards (right) */}
        <div className="mt-5 grid grid-cols-[1fr_436px] gap-6">
          <div className="h-[732px] overflow-hidden rounded-[30px] border border-white/70 shadow-xl dark:border-white/12">
            <Suspense
              fallback={
                <div className="flex h-full items-center justify-center bg-[var(--color-surface-subtle)] text-[13px] text-[var(--color-text-muted)]">
                  Loading {barangay.officialName} map…
                </div>
              }
            >
              <BarangaySafeMap
                shelters={shelters}
                routes={safeRoutes}
                selectedShelterId={selectedShelter.id}
                highlightedRouteId={highlightedRouteId}
                showShelters={showShelters}
                showRoutes={showRoutes}
                showFloodZones={showFloodZones}
                theme={theme}
                onSelectShelter={setSelectedShelterId}
                className="h-full w-full"
              />
            </Suspense>
          </div>

          {/* Right Column: Selected Shelter Detail (436x356) + Official Safe Routes (436x352) */}
          <div className="flex flex-col gap-6">
            <m.section
              key={selectedShelter.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
              className="liquid-glass-card rounded-[30px] p-7"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-[20px] font-semibold text-[var(--color-text-primary)]">
                  {selectedShelter.name}
                </h2>
                <span
                  className={`text-[13px] font-semibold ${
                    selectedShelter.status === 'full'
                      ? 'text-[var(--color-danger-ink)]'
                      : selectedShelter.status === 'nearly_full'
                        ? 'text-[var(--color-warning-ink)]'
                        : 'text-[var(--color-success)]'
                  }`}
                >
                  {selectedShelter.status === 'full'
                    ? t.home.statusFull
                    : selectedShelter.status === 'nearly_full'
                      ? t.home.statusNearlyFull
                      : t.home.statusOpen}
                </span>
              </div>

              <p className="mt-1.5 text-[13px] text-[var(--color-text-muted)] tabular-nums">
                {selectedShelter.occupancy} / {selectedShelter.capacity} persons ({selectedPct}
                %) • {selectedShelter.families} families
              </p>

              <div className="mt-4 h-[8px] w-full overflow-hidden rounded-full bg-[#e2e8f0] dark:bg-white/10">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    selectedPct >= 100
                      ? 'bg-[#dc2626]'
                      : selectedPct >= 85
                        ? 'bg-[#d97706]'
                        : 'bg-[#15803d]'
                  }`}
                  style={{ width: `${selectedPct}%` }}
                />
              </div>

              <p className="mt-3.5 text-[12px] text-[var(--color-text-muted)]">
                Facilities: {selectedShelter.facilities.join(' • ')}
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                {selectedShelter.facilities.map((fac) => (
                  <span
                    key={fac}
                    className="flex h-[32px] items-center rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-3.5 text-[11px] font-semibold text-[var(--color-text-primary)]"
                  >
                    {fac}
                  </span>
                ))}
              </div>

              <div className="mt-4 rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-4 py-3">
                <div className="text-[11px] font-medium text-[var(--color-text-muted)]">
                  {t.map.recommendedApproach}
                </div>
                <div className="mt-0.5 text-[12px] font-semibold text-[var(--color-success)]">
                  {selectedShelter.walkDistanceText}
                </div>
              </div>

              <button
                type="button"
                onClick={handleToggleHighlight}
                className="btn-tactile mt-4 flex h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#0f2d4a] text-[13px] font-semibold text-white hover:bg-[#163a5f] dark:bg-white dark:text-[#0f172a]"
              >
                <MapPin className="h-4 w-4" strokeWidth={1.8} />
                <span>
                  {highlightedRouteId
                    ? 'Route Highlighted on Map'
                    : t.map.highlightRouteDesktop}
                </span>
              </button>
            </m.section>

            {/* Official Safe Routes Card (436x352 r=30) */}
            <section className="liquid-glass-card flex-1 rounded-[30px] p-7">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-[18px] font-semibold text-[var(--color-text-primary)]">
                  {t.map.officialSafeRoutes}
                </h2>
                <ShieldAlert className="h-4 w-4 text-[var(--color-text-muted)]" strokeWidth={1.6} />
              </div>

              <div className="mt-5 space-y-4">
                {safeRoutes.map((route) => {
                  const isHighlighted = highlightedRouteId === route.id;
                  const statusColor =
                    route.status === 'passable'
                      ? 'text-[var(--color-success)]'
                      : route.status === 'caution'
                        ? 'text-[var(--color-warning-ink)]'
                        : 'text-[var(--color-danger-ink)]';
                  const statusLabel =
                    route.status === 'passable'
                      ? t.map.passable
                      : route.status === 'caution'
                        ? t.map.caution
                        : t.map.flooded;

                  return (
                    <button
                      key={route.id}
                      type="button"
                      onClick={() =>
                        setHighlightedRouteId(isHighlighted ? null : route.id)
                      }
                      className={`btn-tactile flex w-full items-center justify-between rounded-[16px] px-3 py-2 text-left transition-colors ${
                        isHighlighted
                          ? 'bg-[#eff6ff] dark:bg-white/10'
                          : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                      }`}
                    >
                      <div>
                        <div className="font-display text-[14px] font-semibold text-[var(--color-text-primary)]">
                          {route.name}
                        </div>
                        <div className="mt-0.5 text-[12px] text-[var(--color-text-muted)]">
                          {lang === 'fil' ? route.conditionTextFil : route.conditionText}
                        </div>
                      </div>
                      <span className={`text-[13px] font-semibold ${statusColor}`}>
                        {statusLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      </div>
    </ResidentShell>
  );
};
