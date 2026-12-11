import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { Check, ChevronDown, Lock, Radio, ShieldAlert } from 'lucide-react';
import { ResponderShell } from '../../components/layout/ResponderShell';
import { SmsBlastCard } from '../../components/advisory/SmsBlastCard';
import { getAdvisoryBannerGradient } from '../../components/advisory/LiveBannerCarousel';
import { useActiveBarangay } from '../../hooks/useActiveBarangay';
import { purokShortName } from '../../data/barangays';
import { useAlertayoStore } from '../../store/useAlertayoStore';
import type { AlertLevel, RoutePassability } from '../../types/domain';

const BarangaySafeMap = lazy(() =>
  import('../../components/map/BarangaySafeMap').then((mod) => ({
    default: mod.BarangaySafeMap,
  })),
);

const SPRING_PILL = { type: 'spring' as const, bounce: 0, duration: 0.34 };

interface TemplateSelectProps {
  value: string;
  disabled?: boolean;
  variant: 'mobile' | 'desktop';
  onChange: (id: string) => void;
}

const AdvisoryTemplateSelect: React.FC<TemplateSelectProps> = ({
  value,
  disabled,
  variant,
  onChange,
}) => {
  const ADVISORY_TEMPLATES = useActiveBarangay().advisoryTemplates;
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const selected =
    ADVISORY_TEMPLATES.find((t) => t.id === value) ?? ADVISORY_TEMPLATES[0];

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const heightClass =
    variant === 'desktop'
      ? 'mt-2 h-[48px] px-4 text-[13px]'
      : 'mt-1.5 h-[42px] px-3.5 text-[12px]';

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex w-full items-center justify-between gap-2 rounded-[14px] border border-[#1d4ed8]/85 bg-[var(--color-surface-input)] text-left font-medium text-[var(--color-text-primary)] transition-colors focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/35 disabled:cursor-not-allowed disabled:opacity-60 ${heightClass}`}
      >
        <span className="truncate">
          {variant === 'desktop' ? selected.labelDesktop : selected.labelShort}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[var(--color-text-muted)] transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {open && !disabled && (
          <m.ul
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
            className="liquid-glass-card-strong absolute left-0 right-0 z-40 mt-2 overflow-hidden rounded-[16px] p-1.5 shadow-xl"
          >
            {ADVISORY_TEMPLATES.map((tpl) => {
              const isSelected = tpl.id === value;
              return (
                <li key={tpl.id} role="option" aria-selected={isSelected}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(tpl.id);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-[11px] px-3 py-2.5 text-left transition-colors ${
                      variant === 'desktop' ? 'text-[12.5px]' : 'text-[11.5px]'
                    } ${
                      isSelected
                        ? 'bg-[#0f2d4a] font-semibold text-white dark:bg-white dark:text-[#0f172a]'
                        : 'font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-subtle)]'
                    }`}
                  >
                    <span className="truncate">
                      {variant === 'desktop' ? tpl.labelDesktop : tpl.labelShort}
                    </span>
                    {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                </li>
              );
            })}
          </m.ul>
        )}
      </AnimatePresence>
    </div>
  );
};

export const BarangayAdvisoriesPage: React.FC = () => {
  const {
    staffUser,
    theme,
    lang,
    advisory,
    advisoryFeed,
    safeRoutes,
    shelters,
    roadAuditLogs,
    signInStaffRole,
    publishPurokAdvisory,
    supersedeAdvisory,
    updateSafeRoutePassability,
  } = useAlertayoStore();
  const isFil = lang === 'fil';

  const isReadOnlyTanod = staffUser?.role === 'tanod';
  const barangay = useActiveBarangay();
  const ADVISORY_TEMPLATES = barangay.advisoryTemplates;
  const PUROKS = barangay.puroks.map((p) => p.code);
  const ALL_PUROK_COUNT = PUROKS.length;

  const [activeTab, setActiveTab] = useState<'advisories' | 'roads'>('advisories');
  const [templateId, setTemplateId] = useState(ADVISORY_TEMPLATES[0].id);
  const [level, setLevel] = useState<AlertLevel | 'info'>('orange');
  const [selectedPuroks, setSelectedPuroks] = useState<string[]>(() => [...barangay.defaultPuroks]);
  const [messageEn, setMessageEn] = useState(ADVISORY_TEMPLATES[0].messageEn);
  const [messageFil, setMessageFil] = useState(ADVISORY_TEMPLATES[0].messageFil);
  const [routeNotes, setRouteNotes] = useState<Record<string, string>>(() =>
    Object.fromEntries(safeRoutes.map((r) => [r.id, r.conditionText])),
  );

  const handleTemplateChange = (id: string) => {
    setTemplateId(id);
    const tpl = ADVISORY_TEMPLATES.find((t) => t.id === id);
    if (!tpl) return;
    setLevel(tpl.level);
    setSelectedPuroks(tpl.puroks);
    setMessageEn(tpl.messageEn);
    setMessageFil(tpl.messageFil);
  };

  const togglePurok = (p: string) => {
    if (isReadOnlyTanod) return;
    setSelectedPuroks((prev) => {
      if (prev.includes(p)) {
        return prev.length > 1 ? prev.filter((x) => x !== p) : prev;
      }
      return [...prev, p].sort();
    });
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnlyTanod) return;
    const purokTag =
      selectedPuroks.length >= ALL_PUROK_COUNT
        ? 'All Puroks'
        : selectedPuroks.length > 2
          ? `${selectedPuroks[0]}–${selectedPuroks[selectedPuroks.length - 1]}`
          : selectedPuroks.join(' & ');
    const levelLabel =
      level === 'red'
        ? 'Red Mandatory Evac'
        : level === 'orange'
          ? 'Orange Pre-Emptive'
          : level === 'yellow'
            ? 'Yellow Rainfall'
            : level === 'normal'
              ? 'All-Clear Notice'
              : 'Civic Info Bulletin';
    publishPurokAdvisory({
      level,
      puroks: selectedPuroks,
      title: `${levelLabel} • ${purokTag}`,
      messageEn,
      messageFil,
    });
  };

  const handleRouteToggle = (routeId: string, status: RoutePassability) => {
    if (isReadOnlyTanod) return;
    const defaultNoteByStatus: Record<RoutePassability, string> = {
      passable: 'Dry surface • Clear for all vehicles',
      caution: 'Knee-deep runoff • High-clearance only',
      impassable: 'Waist-deep flood • Blocked',
    };
    const nextNote = defaultNoteByStatus[status];
    setRouteNotes((prev) => ({ ...prev, [routeId]: nextNote }));
    updateSafeRoutePassability(routeId, status, nextNote);
  };

  const handleRouteNoteBlur = (routeId: string, status: RoutePassability) => {
    if (isReadOnlyTanod) return;
    updateSafeRoutePassability(routeId, status, routeNotes[routeId]);
  };

  /* Dynamic Banner Preview Gradient matching current draft severity (Emerald Green for All-Clear!) */
  const previewGradient = getAdvisoryBannerGradient(level);

  const previewBannerTitle =
    level === 'red'
      ? '38mm • RED WARNING'
      : level === 'orange'
        ? '24mm • ORANGE RAINFALL'
        : level === 'yellow'
          ? '12mm • YELLOW RAINFALL'
          : level === 'normal'
            ? '28° • ALL-CLEAR NORMAL'
            : `${barangay.shortLabel.toUpperCase()} INFO`;

  const desktopHeaderTabs = (
    <div className="liquid-glass-header-pill flex h-[44px] w-[348px] items-center rounded-full p-1">
      <button
        type="button"
        onClick={() => setActiveTab('advisories')}
        className={`btn-tactile relative flex h-full flex-1 items-center justify-center rounded-full text-[12px] transition-colors ${
          activeTab === 'advisories'
            ? 'font-semibold text-[#0f2d4a]'
            : 'font-medium text-white/95'
        }`}
      >
        {activeTab === 'advisories' && (
          <m.span
            layoutId="bdrrmc-desktop-tab"
            transition={SPRING_PILL}
            className="absolute inset-0 rounded-full bg-white shadow-xs"
          />
        )}
        <span className="relative z-10">
          {isFil ? 'Abiso sa Purok' : 'Purok Advisories'}
        </span>
      </button>
      <button
        type="button"
        onClick={() => setActiveTab('roads')}
        className={`btn-tactile relative flex h-full flex-1 items-center justify-center rounded-full text-[12px] transition-colors ${
          activeTab === 'roads'
            ? 'font-semibold text-[#0f2d4a]'
            : 'font-medium text-white/95'
        }`}
      >
        {activeTab === 'roads' && (
          <m.span
            layoutId="bdrrmc-desktop-tab"
            transition={SPRING_PILL}
            className="absolute inset-0 rounded-full bg-white shadow-xs"
          />
        )}
        <span className="relative z-10">
          {isFil ? 'Kalagayan ng Daan' : 'Safe-Route Roads'}
        </span>
      </button>
    </div>
  );

  return (
    <ResponderShell
      title={isFil ? 'Mga Abiso at Kalagayan ng Daan' : 'Advisories & Road Status'}
      mobileSubline={isFil ? 'Mga Abiso at Daan' : `${barangay.shortLabel} • Advisories`}
      headerCenter={desktopHeaderTabs}
    >
      {/* Strict RBAC Safeguard Banner if accessed as Tanod */}
      {isReadOnlyTanod && (
        <div className="liquid-glass-amber mb-4 mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[22px] px-5 py-3.5 lg:mt-0">
          <div className="flex items-center gap-2.5 text-[12.5px] text-[var(--color-text-primary)]">
            <ShieldAlert className="h-4 w-4 shrink-0 text-[var(--color-warning-ink)]" />
            <span>
              <strong>Tanod Read-Only Notice:</strong> Only authorized{' '}
              <strong>Barangay Admin (BDRRMC Chair)</strong> accounts can publish advisories or alter Safe-Route passability.
            </span>
          </div>
          <button
            type="button"
            onClick={() => signInStaffRole('barangay_admin')}
            className="btn-tactile rounded-full bg-[#b45309] px-4 py-1.5 text-[11.5px] font-semibold text-white"
          >
            Switch to BDRRMC Admin
          </button>
        </div>
      )}

      {/* ====================================================================
          MOBILE VIEW (< 1024px) — Exact Penpot 03A 12A & 12B
          ==================================================================== */}
      <div className="lg:hidden">
        {/* Top Segmented Tab Pill (Exact Penpot 346x44 r=999) */}
        <div className="liquid-glass-card-strong mt-4 flex h-[44px] items-center rounded-full p-1">
          <button
            type="button"
            onClick={() => setActiveTab('advisories')}
            className={`btn-tactile relative flex h-full flex-1 items-center justify-center rounded-full text-[12px] transition-colors ${
              activeTab === 'advisories'
                ? 'font-semibold text-white dark:text-[#0f172a]'
                : 'font-medium text-[var(--color-text-primary)]'
            }`}
          >
            {activeTab === 'advisories' && (
              <m.span
                layoutId="bdrrmc-mobile-tab"
                transition={SPRING_PILL}
                className="absolute inset-0 rounded-full bg-[#0f2d4a] dark:bg-white"
              />
            )}
            <span className="relative z-10">
              {isFil ? 'Abiso sa Purok' : 'Purok Advisories'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('roads')}
            className={`btn-tactile relative flex h-full flex-1 items-center justify-center rounded-full text-[12px] transition-colors ${
              activeTab === 'roads'
                ? 'font-semibold text-white dark:text-[#0f172a]'
                : 'font-medium text-[var(--color-text-primary)]'
            }`}
          >
            {activeTab === 'roads' && (
              <m.span
                layoutId="bdrrmc-mobile-tab"
                transition={SPRING_PILL}
                className="absolute inset-0 rounded-full bg-[#0f2d4a] dark:bg-white"
              />
            )}
            <span className="relative z-10">
              {isFil ? 'Kalagayan ng Daan' : 'Safe-Route Roads'}
            </span>
          </button>
        </div>

        {activeTab === 'advisories' ? (
          <>
            {/* 12A Quick-Publish Purok Advisory Card (346x518 r=28) */}
            <form
              onSubmit={handlePublish}
              className="liquid-glass-card mt-4 space-y-3.5 rounded-[28px] p-5"
            >
              <div>
                <h1 className="font-display text-[16px] font-semibold text-[var(--color-text-primary)]">
                  Quick-Publish Purok Advisory
                </h1>
                <p className="mt-0.5 text-[11.5px] text-[var(--color-text-muted)]">
                  Under 30s • Auto-stamps BDRRMC &amp; PHT time
                </p>
              </div>

              <div>
                <label className="text-[11.5px] font-semibold text-[var(--color-text-muted)]">
                  Advisory Template
                </label>
                <AdvisoryTemplateSelect
                  value={templateId}
                  disabled={isReadOnlyTanod}
                  variant="mobile"
                  onChange={handleTemplateChange}
                />
              </div>

              <div>
                <label className="text-[11.5px] font-semibold text-[var(--color-text-muted)]">
                  Alert Level
                </label>
                <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: 'yellow', label: 'Yellow', activeBg: 'bg-[#ca8a04] text-white' },
                      { id: 'orange', label: 'Orange', activeBg: 'bg-[#d97706] text-white' },
                      { id: 'red', label: 'Red', activeBg: 'bg-[#dc2626] text-white' },
                      { id: 'normal', label: 'Clear', activeBg: 'bg-[#15803d] text-white' },
                    ] as const
                  ).map((item) => {
                    const active = level === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={isReadOnlyTanod}
                        onClick={() => setLevel(item.id)}
                        className={`btn-tactile flex h-[32px] items-center justify-center rounded-full text-[11px] font-semibold transition-colors disabled:opacity-60 ${
                          active
                            ? item.activeBg
                            : 'bg-[var(--color-surface-subtle)] text-[var(--color-text-muted)]'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-[11.5px] font-semibold text-[var(--color-text-muted)]">
                  Affected Puroks
                </label>
                <div className="mt-1.5 grid grid-cols-6 gap-1.5">
                  {PUROKS.map((p) => {
                    const active = selectedPuroks.includes(p);
                    return (
                      <button
                        key={p}
                        type="button"
                        disabled={isReadOnlyTanod}
                        onClick={() => togglePurok(p)}
                        className={`btn-tactile flex h-[30px] items-center justify-center rounded-full text-[11px] font-semibold transition-colors disabled:opacity-60 ${
                          active
                            ? 'bg-[#0f2d4a] text-white dark:bg-white dark:text-[#0f172a]'
                            : 'bg-[var(--color-surface-subtle)] text-[var(--color-text-muted)]'
                        }`}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-[11.5px] font-semibold text-[var(--color-text-muted)]">
                  Bilingual Message (EN / FIL)
                </label>
                <textarea
                  rows={3}
                  disabled={isReadOnlyTanod}
                  value={messageEn}
                  onChange={(e) => setMessageEn(e.target.value)}
                  aria-label="English Advisory Message"
                  className="mt-1.5 w-full resize-none rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] p-3 text-[11.5px] leading-snug text-[var(--color-text-primary)] focus:outline-none disabled:opacity-60"
                />
                <textarea
                  rows={3}
                  disabled={isReadOnlyTanod}
                  value={messageFil}
                  onChange={(e) => setMessageFil(e.target.value)}
                  aria-label="Filipino Advisory Message"
                  className="mt-2 w-full resize-none rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] p-3 text-[11.5px] leading-snug text-[var(--color-text-primary)] focus:outline-none disabled:opacity-60"
                />
              </div>

              <button
                type="submit"
                disabled={isReadOnlyTanod}
                className="btn-tactile flex h-[48px] w-full items-center justify-center rounded-full bg-[#0f2d4a] text-[13.5px] font-semibold text-white disabled:cursor-not-allowed disabled:bg-[var(--color-surface-pill)] disabled:text-[var(--color-text-muted)] disabled:opacity-75 dark:bg-white dark:text-[#0f172a] dark:disabled:bg-[var(--color-surface-pill)] dark:disabled:text-[var(--color-text-muted)]"
              >
                {isFil ? 'Ilabas ang Opisyal na Abiso' : 'Publish Official Advisory'}
              </button>

              <SmsBlastCard
                scope="barangay"
                level={level}
                areaTag={
                  selectedPuroks.length >= ALL_PUROK_COUNT
                    ? 'All Puroks'
                    : selectedPuroks.join(',')
                }
                messageEn={messageEn}
                messageFil={messageFil}
                lang={lang}
                areaCodes={selectedPuroks}
                canSend={!isReadOnlyTanod}
                compact
              />
            </form>

            {/* Active & Recent Advisories Card (346x184 r=28) */}
            <section className="liquid-glass-card mt-4 rounded-[28px] p-5">
              <h2 className="font-display text-[15px] font-semibold text-[var(--color-text-primary)]">
                Active &amp; Recent Advisories
              </h2>

              <div className="mt-3 space-y-3">
                {advisoryFeed.slice(0, 3).map((item) => {
                  if (item.status === 'active') {
                    const activeBorder =
                      item.level === 'red'
                        ? 'border-[#b91c1c]'
                        : item.level === 'normal'
                          ? 'border-[#15803d]'
                          : 'border-[#b45309]';
                    const activeInk =
                      item.level === 'red'
                        ? 'text-[var(--color-danger-ink)]'
                        : item.level === 'normal'
                          ? 'text-[var(--color-success)]'
                          : 'text-[var(--color-warning-ink)]';
                    const activePillBg =
                      item.level === 'red'
                        ? 'bg-[var(--color-danger-soft)] text-[var(--color-danger-ink)]'
                        : item.level === 'normal'
                          ? 'bg-[var(--color-success-soft)] text-[var(--color-success)]'
                          : 'bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)]';
                    return (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between gap-2 rounded-[16px] border ${activeBorder} bg-[var(--color-surface-subtle)] p-3.5`}
                      >
                        <div className="min-w-0">
                          <div className="truncate font-display text-[12.5px] font-semibold text-[var(--color-text-primary)]">
                            {item.title}
                          </div>
                          <div className={`mt-0.5 text-[11px] font-medium ${activeInk}`}>
                            Active • {item.timestamp}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isReadOnlyTanod}
                          onClick={() => supersedeAdvisory(item.id)}
                          className={`btn-tactile shrink-0 rounded-full px-3.5 py-1.5 text-[10.5px] font-semibold disabled:opacity-50 ${activePillBg}`}
                        >
                          Supersede
                        </button>
                      </div>
                    );
                  }
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 px-1 text-[11.5px] text-[var(--color-text-muted)]"
                    >
                      <span className="truncate">
                        {item.title} • {item.timestamp} (
                        {item.readOnly ? 'Read-Only' : 'Superseded'})
                      </span>
                      {item.readOnly && <Lock className="h-3 w-3 shrink-0" />}
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        ) : (
          /* 12B Safe-Route Passability Control Card (Mobile) */
          <section className="liquid-glass-card mt-4 rounded-[28px] p-5">
            <h1 className="font-display text-[16px] font-semibold text-[var(--color-text-primary)]">
              Safe-Route Passability Control
            </h1>
            <p className="mt-1 text-[11.5px] text-[var(--color-text-muted)]">
              Changes show on the residents' Safe Map right away.
            </p>

            <div className="mt-4 space-y-4">
              {safeRoutes.map((route) => {
                const statusColor =
                  route.status === 'passable'
                    ? 'text-[var(--color-success)]'
                    : route.status === 'caution'
                      ? 'text-[var(--color-warning-ink)]'
                      : 'text-[var(--color-danger-ink)]';
                const statusWord =
                  route.status === 'passable'
                    ? 'Passable'
                    : route.status === 'caution'
                      ? 'Caution'
                      : 'Impassable';

                return (
                  <div
                    key={route.id}
                    className="rounded-[22px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-4"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="font-display text-[14px] font-semibold text-[var(--color-text-primary)]">
                        {route.name}
                      </h2>
                      <span className={`text-[11.5px] font-semibold ${statusColor}`}>
                        {statusWord}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-[var(--color-text-muted)]">
                      To {route.destination}
                    </p>

                    <div className="mt-3 grid grid-cols-3 gap-1.5">
                      {(
                        [
                          {
                            id: 'passable',
                            label: 'Passable',
                            activeCls:
                              'border-[#15803d] bg-[var(--color-success-soft)] text-[var(--color-success)] font-bold',
                          },
                          {
                            id: 'caution',
                            label: 'Caution',
                            activeCls:
                              'border-[#b45309] bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)] font-bold',
                          },
                          {
                            id: 'impassable',
                            label: 'Impassable',
                            activeCls:
                              'border-[#b91c1c] bg-[var(--color-danger-soft)] text-[var(--color-danger-ink)] font-bold',
                          },
                        ] as const
                      ).map((opt) => {
                        const active = route.status === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={isReadOnlyTanod}
                            onClick={() => handleRouteToggle(route.id, opt.id)}
                            className={`btn-tactile flex h-[34px] items-center justify-center rounded-full border text-[10.5px] transition-colors disabled:opacity-60 ${
                              active
                                ? opt.activeCls
                                : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] font-medium text-[var(--color-text-muted)]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>

                    <input
                      type="text"
                      disabled={isReadOnlyTanod}
                      value={routeNotes[route.id] ?? route.conditionText}
                      onChange={(e) =>
                        setRouteNotes((prev) => ({
                          ...prev,
                          [route.id]: e.target.value,
                        }))
                      }
                      onBlur={() => handleRouteNoteBlur(route.id, route.status)}
                      aria-label={`${route.name} flood depth note`}
                      className="mt-3 h-[44px] w-full rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-3 text-[11.5px] text-[var(--color-text-primary)] focus:outline-none disabled:opacity-60"
                    />
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* ====================================================================
          DESKTOP VIEW (>= 1024px) — Exact Penpot 03B 12A & 12B
          ==================================================================== */}
      <div className="hidden lg:block">
        {activeTab === 'advisories' ? (
          /* 12A Desktop Purok Advisories Publisher (items-start so Publish button NEVER jumps!) */
          <div className="grid grid-cols-[1fr_468px] items-start gap-6">
            {/* Left Card: Quick-Publish Official Advisory */}
            <form
              onSubmit={handlePublish}
              className="liquid-glass-card flex flex-col gap-5 rounded-[32px] p-8"
            >
              <div className="space-y-5">
                <div>
                  <h2 className="font-display text-[20px] font-semibold text-[var(--color-text-primary)]">
                    Quick-Publish Official Advisory
                  </h2>
                  <p className="mt-1 text-[12.5px] text-[var(--color-text-muted)]">
                    Send the same instructions to selected puroks in under 30 seconds • Date, time and BDRRMC name added automatically
                  </p>
                </div>

                <div>
                  <label className="text-[12px] font-semibold text-[var(--color-text-muted)]">
                    1. Advisory Template
                  </label>
                  <AdvisoryTemplateSelect
                    value={templateId}
                    disabled={isReadOnlyTanod}
                    variant="desktop"
                    onChange={handleTemplateChange}
                  />
                </div>

                <div>
                  <label className="text-[12px] font-semibold text-[var(--color-text-muted)]">
                    2. Alert Severity Level
                  </label>
                  <div className="mt-2.5 grid grid-cols-5 gap-2">
                    {(
                      [
                        { id: 'info', label: 'Info', activeBg: 'bg-[#0369a1] text-white border-transparent' },
                        { id: 'yellow', label: 'Yellow', activeBg: 'bg-[#ca8a04] text-white border-transparent' },
                        { id: 'orange', label: 'Orange (Evac)', activeBg: 'bg-[#d97706] text-white border-transparent' },
                        { id: 'red', label: 'Red Warning', activeBg: 'bg-[#dc2626] text-white border-transparent' },
                        { id: 'normal', label: 'All-Clear', activeBg: 'bg-[#15803d] text-white border-transparent' },
                      ] as const
                    ).map((item) => {
                      const active = level === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          disabled={isReadOnlyTanod}
                          onClick={() => setLevel(item.id)}
                          className={`btn-tactile flex h-[36px] items-center justify-center rounded-full border text-[11px] transition-colors disabled:opacity-60 ${
                            active
                              ? `${item.activeBg} font-semibold`
                              : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] font-medium text-[var(--color-text-muted)]'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="text-[12px] font-semibold text-[var(--color-text-muted)]">
                    3. Target Puroks ({barangay.shortLabel})
                  </label>
                  <div className="mt-2.5 grid grid-cols-6 gap-2">
                    {PUROKS.map((p) => {
                      const active = selectedPuroks.includes(p);
                      return (
                        <button
                          key={p}
                          type="button"
                          disabled={isReadOnlyTanod}
                          onClick={() => togglePurok(p)}
                          className={`btn-tactile flex h-[34px] items-center justify-center rounded-full border text-[11.5px] font-semibold transition-colors disabled:opacity-60 ${
                            active
                              ? 'border-transparent bg-[#0f2d4a] text-white dark:bg-white dark:text-[#0f172a]'
                              : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-[var(--color-text-muted)]'
                          }`}
                        >
                          {purokShortName(barangay, p)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="text-[12px] font-semibold text-[var(--color-text-muted)]">
                    4. Bilingual Safety Instructions (English &amp; Filipino)
                  </label>
                  <textarea
                    rows={3}
                    disabled={isReadOnlyTanod}
                    value={messageEn}
                    onChange={(e) => setMessageEn(e.target.value)}
                    className="mt-2.5 w-full resize-none rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] p-4 text-[13px] leading-relaxed text-[var(--color-text-primary)] focus:outline-none disabled:opacity-60"
                  />
                  <textarea
                    rows={3}
                    disabled={isReadOnlyTanod}
                    value={messageFil}
                    onChange={(e) => setMessageFil(e.target.value)}
                    className="mt-3 w-full resize-none rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] p-4 text-[13px] leading-relaxed text-[var(--color-text-primary)] focus:outline-none disabled:opacity-60"
                  />
                </div>
              </div>

              <div className="pt-5">
                <button
                  type="submit"
                  disabled={isReadOnlyTanod}
                  className="btn-tactile flex h-[56px] w-full items-center justify-center gap-2 rounded-full bg-[#0f2d4a] text-[15px] font-semibold text-white hover:bg-[#163a5f] disabled:cursor-not-allowed disabled:bg-[var(--color-surface-pill)] disabled:text-[var(--color-text-muted)] disabled:opacity-75 disabled:hover:bg-[var(--color-surface-pill)] dark:bg-white dark:text-[#0f172a] dark:hover:bg-white/90 dark:disabled:bg-[var(--color-surface-pill)] dark:disabled:text-[var(--color-text-muted)]"
                >
                  <Radio className="h-4 w-4" />
                  <span>Publish Official Purok Advisory</span>
                </button>
                <p className="mt-3 text-center text-[12px] text-[var(--color-text-muted)]">
                  Shows on the residents' home page right away, even offline • Recorded in the activity history
                </p>
              </div>
            </form>

            {/* Right Column: Live Public Banner Preview (/) + Active & Superseded Feed */}
            <div className="flex flex-col gap-6">
              <section className="liquid-glass-card rounded-[32px] p-7">
                <h2 className="font-display text-[17px] font-semibold text-[var(--color-text-primary)]">
                  What Residents See on the Home Page
                </h2>

                <div
                  className="relative mt-4 overflow-hidden rounded-[24px] p-6 text-white shadow-lg transition-all duration-500"
                  style={{ background: previewGradient }}
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-6 -top-6 h-28 w-28 rounded-full bg-[#fbbf24]/35 blur-2xl"
                  />
                  <div className="relative z-10">
                    <div className="font-display text-[20px] font-bold tracking-tight">
                      {previewBannerTitle}
                    </div>
                    <div className="mt-1 text-[12px] font-medium text-[#fef3c7]">
                      {barangay.bdrrmcName} •{' '}
                      {selectedPuroks.length >= ALL_PUROK_COUNT
                        ? 'All Puroks'
                        : selectedPuroks.map((p) => purokShortName(barangay, p)).join(' & ')}
                    </div>
                    <p className="mt-3 line-clamp-3 text-[13px] leading-relaxed text-white/95">
                      {messageEn}
                    </p>
                    <div className="mt-4 text-[11px] font-semibold text-[#fde68a] tabular-nums">
                      Issued {advisory.issuedDate} • {advisory.issuedTime} PHT • Active
                    </div>
                  </div>
                </div>

                <div className="mt-4">
                  <SmsBlastCard
                    scope="barangay"
                    level={level}
                    areaTag={
                      selectedPuroks.length >= ALL_PUROK_COUNT
                        ? 'All Puroks'
                        : selectedPuroks.join(',')
                    }
                    messageEn={messageEn}
                    messageFil={messageFil}
                    lang={lang}
                    areaCodes={selectedPuroks}
                    canSend={!isReadOnlyTanod}
                  />
                </div>
              </section>

              <section className="liquid-glass-card flex-1 rounded-[32px] p-7">
                <h2 className="font-display text-[18px] font-semibold text-[var(--color-text-primary)]">
                  Active &amp; Superseded Advisories
                </h2>

                <div className="mt-4 space-y-3.5">
                  {advisoryFeed.slice(0, 4).map((item) => {
                    const isActive = item.status === 'active';
                    const activeBorder =
                      item.level === 'red'
                        ? 'border-[#b91c1c]'
                        : item.level === 'normal'
                          ? 'border-[#15803d]'
                          : 'border-[#b45309]';
                    const activeInk =
                      item.level === 'red'
                        ? 'text-[var(--color-danger-ink)]'
                        : item.level === 'normal'
                          ? 'text-[var(--color-success)]'
                          : 'text-[var(--color-warning-ink)]';
                    const activePillBg =
                      item.level === 'red'
                        ? 'bg-[var(--color-danger-soft)] text-[var(--color-danger-ink)]'
                        : item.level === 'normal'
                          ? 'bg-[var(--color-success-soft)] text-[var(--color-success)]'
                          : 'bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)]';
                    return (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between gap-3 rounded-[18px] border bg-[var(--color-surface-subtle)] p-4 ${
                          isActive
                            ? activeBorder
                            : 'border-[var(--color-border-subtle)]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="truncate font-display text-[14px] font-semibold text-[var(--color-text-primary)]">
                            {item.title}
                          </div>
                          <div
                            className={`mt-1 text-[12px] font-medium ${
                              isActive
                                ? activeInk
                                : item.readOnly
                                  ? 'text-[#1d4ed8] dark:text-[#60a5fa]'
                                  : 'text-[var(--color-text-muted)]'
                            }`}
                          >
                            {item.sourceOrg} • {item.timestamp} •{' '}
                            {isActive
                              ? 'Active'
                              : item.readOnly
                                ? 'Read-Only'
                                : 'Superseded'}
                          </div>
                        </div>

                        {isActive && (
                          <button
                            type="button"
                            disabled={isReadOnlyTanod}
                            onClick={() => supersedeAdvisory(item.id)}
                            className={`btn-tactile shrink-0 rounded-full px-4 py-2 text-[11px] font-semibold disabled:opacity-50 ${activePillBg}`}
                          >
                            {isFil ? 'Palitan (Luma)' : 'Archive Old Alert'}
                          </button>
                        )}
                        {item.readOnly && (
                          <span className="flex shrink-0 items-center gap-1 rounded-full bg-[var(--color-info-soft)] px-3 py-1 text-[10.5px] font-semibold text-[var(--color-info)]">
                            <Lock className="h-3 w-3" />
                            PAGASA
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          </div>
        ) : (
          /* 12B Desktop Safe-Route Passability Manager (648px | 452px split) */
          <div className="grid grid-cols-[1fr_440px] gap-6">
            {/* Left Card: Official Safe-Route Passability Controls */}
            <section className="liquid-glass-card rounded-[32px] p-8">
              <h2 className="font-display text-[20px] font-semibold text-[var(--color-text-primary)]">
                Official Safe-Route Passability Controls
              </h2>
              <p className="mt-1 text-[12.5px] text-[var(--color-text-muted)]">
                Changing a route's status updates the residents' Safe Map and list right away.
              </p>

              <div className="mt-6 space-y-5">
                {safeRoutes.map((route) => {
                  const statusColor =
                    route.status === 'passable'
                      ? 'text-[var(--color-success)]'
                      : route.status === 'caution'
                        ? 'text-[var(--color-warning-ink)]'
                        : 'text-[var(--color-danger-ink)]';
                  const statusWord =
                    route.status === 'passable'
                      ? 'Passable'
                      : route.status === 'caution'
                        ? 'Caution'
                        : 'Impassable';

                  return (
                    <div
                      key={route.id}
                      className="rounded-[22px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-6"
                    >
                      <div className="flex items-baseline justify-between gap-4">
                        <h3 className="font-display text-[15px] font-semibold text-[var(--color-text-primary)]">
                          {route.name} → {route.destination}
                        </h3>
                        <span className={`text-[13px] font-semibold ${statusColor}`}>
                          {statusWord}
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-3 gap-2.5">
                        {(
                          [
                            {
                              id: 'passable',
                              label: 'Passable (Solid Green)',
                              activeCls:
                                'border-[#15803d] bg-[var(--color-success-soft)] text-[var(--color-success)] font-bold',
                            },
                            {
                              id: 'caution',
                              label: 'Caution (Dashed Amber)',
                              activeCls:
                                'border-[#b45309] bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)] font-bold',
                            },
                            {
                              id: 'impassable',
                              label: 'Impassable (Dotted Red)',
                              activeCls:
                                'border-[#b91c1c] bg-[var(--color-danger-soft)] text-[var(--color-danger-ink)] font-bold',
                            },
                          ] as const
                        ).map((opt) => {
                          const active = route.status === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={isReadOnlyTanod}
                              onClick={() => handleRouteToggle(route.id, opt.id)}
                              className={`btn-tactile flex h-[38px] items-center justify-center rounded-full border px-2 text-[11px] transition-colors disabled:opacity-60 ${
                                active
                                  ? opt.activeCls
                                  : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] font-medium text-[var(--color-text-muted)]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>

                      <label className="mt-4 block text-[11.5px] font-medium text-[var(--color-text-muted)]">
                        Flood-Depth &amp; Field Note (Shown on Public Map)
                      </label>
                      <input
                        type="text"
                        disabled={isReadOnlyTanod}
                        value={routeNotes[route.id] ?? route.conditionText}
                        onChange={(e) =>
                          setRouteNotes((prev) => ({
                            ...prev,
                            [route.id]: e.target.value,
                          }))
                        }
                        onBlur={() => handleRouteNoteBlur(route.id, route.status)}
                        className="mt-1.5 h-[46px] w-full rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-4 text-[12.5px] text-[var(--color-text-primary)] focus:outline-none disabled:opacity-60"
                      />
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Right Card: Live /map Polyline Sync Preview + Recent Road-Status Audit Log */}
            <section className="liquid-glass-card flex flex-col justify-between rounded-[32px] p-7">
              <div>
                <h2 className="font-display text-[18px] font-semibold text-[var(--color-text-primary)]">
                  Safe Map as Residents See It
                </h2>
                <p className="mt-1 text-[12px] text-[var(--color-text-muted)]">
                  Reflects current {barangay.officialName} road status.
                </p>

                <div className="mt-4 h-[430px] overflow-hidden rounded-[22px] border border-[var(--color-border-subtle)]">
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
                      className="h-full w-full"
                    />
                  </Suspense>
                </div>
              </div>

              <div className="mt-5 rounded-[22px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-5">
                <h3 className="font-display text-[14px] font-semibold text-[var(--color-text-primary)]">
                  Recent Road-Status Audit Log
                </h3>
                <ul className="mt-3 space-y-2.5 text-[12px] text-[var(--color-text-muted)]">
                  {roadAuditLogs.slice(0, 4).map((entry) => (
                    <li key={entry.id} className="leading-snug">
                      • <strong className="font-semibold text-[var(--color-text-primary)] tabular-nums">{entry.timestamp}</strong> — {entry.summary}
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>
        )}
      </div>
    </ResponderShell>
  );
};
