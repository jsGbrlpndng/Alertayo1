import React, { Suspense, lazy, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, m } from 'motion/react';
import {
  Camera,
  CheckCircle2,
  Copy,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { ResidentShell } from '../../components/layout/ResidentShell';
import { getCopy } from '../../data/i18n';
import { purokShortName } from '../../data/barangays';
import { useActiveBarangay } from '../../hooks/useActiveBarangay';
import { useAlertayoStore } from '../../store/useAlertayoStore';
import { compressPhotoToLimit } from '../../utils/compressPhoto';
import type {
  IncidentCategory,
  PriorityFlag,
  UrgencyLevel,
} from '../../types/domain';

const BarangaySafeMap = lazy(() =>
  import('../../components/map/BarangaySafeMap').then((mod) => ({
    default: mod.BarangaySafeMap,
  })),
);

export const ReportEmergencyPage: React.FC = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const {
    lang,
    theme,
    isOffline,
    shelters,
    safeRoutes,
    setOffline,
    submitEmergencyReport,
    syncOfflineQueue,
  } = useAlertayoStore();
  const barangay = useActiveBarangay();
  const t = getCopy(lang, barangay);

  const [category, setCategory] = useState<IncidentCategory>('rescue');
  const [urgency, setUrgency] = useState<UrgencyLevel>('high');
  const [purok, setPurok] = useState(barangay.puroks[0]?.code ?? 'P1');
  const [landmark, setLandmark] = useState('Near the blue gate');
  const [pinCoords, setPinCoords] = useState<[number, number]>(barangay.map.defaultPin);
  const [reporterName, setReporterName] = useState(barangay.seed.incidents[0]?.reporterName ?? '');
  const [reporterPhone, setReporterPhone] = useState('0917-482-9910');
  const [householdMembers, setHouseholdMembers] = useState<number>(4);
  const [priorityFlags, setPriorityFlags] = useState<PriorityFlag[]>(['senior', 'infant']);
  const [description, setDescription] = useState(barangay.sampleReportDescription);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>();
  const [photoSizeKb, setPhotoSizeKb] = useState<number | undefined>();
  const [consentChecked, setConsentChecked] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ mode: 'online' | 'offline'; code: string } | null>(
    null,
  );
  const [copied, setCopied] = useState(false);

  const toggleFlag = (flag: PriorityFlag) => {
    setPriorityFlags((prev) =>
      prev.includes(flag) ? prev.filter((f) => f !== flag) : [...prev, flag],
    );
  };

  const handlePhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressPhotoToLimit(file);
      setPhotoDataUrl(compressed.dataUrl);
      setPhotoSizeKb(compressed.sizeKb);
    } catch {
      useAlertayoStore.getState().pushToast({
        tone: 'danger',
        title: 'Photo could not be processed',
        subtitle: 'Please choose a different photo from your gallery.',
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consentChecked || submitting) return;
    setSubmitting(true);
    try {
      const categoryLabel =
        category === 'rescue'
          ? 'Trapped / Rescue Needed'
          : category === 'flooding'
            ? 'Flooding / Baha'
            : category === 'blocked_road'
              ? 'Blocked Road'
              : category === 'damaged_infra'
                ? 'Damaged Property'
                : 'Medical / Relief';

      const res = await submitEmergencyReport({
        category,
        categoryLabel,
        urgency,
        purok: purokShortName(barangay, purok),
        landmark: landmark.trim() || barangay.officialName,
        lat: pinCoords[0],
        lng: pinCoords[1],
        reporterName: reporterName.trim() || 'Resident',
        reporterPhone: reporterPhone.trim(),
        priorityFlags,
        householdMembers: Math.max(1, householdMembers),
        description: description.trim() || categoryLabel,
        photoDataUrl,
        photoSizeKb,
      });
      setResult(res);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(true);
    }
  };

  const handleRetrySync = async () => {
    setOffline(false, { skipAutoSync: true });
    const synced = await syncOfflineQueue();
    if (synced.length > 0) {
      setResult({ mode: 'online', code: synced[synced.length - 1] });
    }
  };

  return (
    <ResidentShell backdropVariant="storm">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handlePhotoPick}
        className="hidden"
      />

      {/* ====================================================================
          ONLINE & OFFLINE CONFIRMATION MODAL (Exact Penpot Page 06 States)
          ==================================================================== */}
      <AnimatePresence>
        {result && (
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-5 backdrop-blur-sm"
          >
            <m.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ type: 'spring', bounce: 0.14, duration: 0.36 }}
              className={`w-full max-w-[380px] rounded-[28px] p-6 ${
                result.mode === 'online' ? 'liquid-glass-success' : 'liquid-glass-amber'
              }`}
            >
              {result.mode === 'online' ? (
                <>
                  <div className="flex items-center gap-2 text-[12px] font-bold text-[var(--color-success)]">
                    <CheckCircle2 className="h-4 w-4" strokeWidth={2} />
                    <span>{t.report.receivedBadge}</span>
                  </div>
                  <div className="mt-3 font-display tabular-nums text-[30px] font-extrabold tracking-tight text-[#0f2d4a] dark:text-white">
                    {result.code}
                  </div>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-[#14532d] dark:text-[#bbf7d0]">
                    {t.report.receivedDesc}
                  </p>
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="btn-tactile flex h-[42px] items-center justify-center gap-1.5 rounded-full bg-[#15803d] text-[12.5px] font-semibold text-white"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>{copied ? t.report.copied : t.report.copyCode}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/track?code=${result.code}`)}
                      className="btn-tactile flex h-[42px] items-center justify-center rounded-full border border-[#86efac] bg-white text-[12.5px] font-semibold text-[#0f2d4a] dark:bg-white/10 dark:text-white"
                    >
                      {t.report.trackStatus}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2 font-display text-[14px] font-bold text-[var(--color-warning-ink)]">
                    <WifiOff className="h-4 w-4" strokeWidth={2} />
                    <span>{t.report.offlineSavedBadge}</span>
                  </div>
                  <div className="mt-3 font-display tabular-nums text-[24px] font-extrabold text-[var(--color-text-primary)]">
                    {result.code}
                  </div>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-[#92400e] dark:text-[#fde68a]">
                    {t.report.offlineSavedDesc}
                  </p>
                  <div className="mt-5 flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleRetrySync}
                      className="btn-tactile flex h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[#b45309] px-4 text-[12px] font-semibold text-white"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>{t.report.retrySyncNow}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/track')}
                      className="btn-tactile flex h-[40px] items-center justify-center rounded-full border border-[#f59e0b]/40 bg-white/80 px-4 text-[12px] font-semibold text-[#0f172a] dark:bg-white/10 dark:text-white"
                    >
                      {t.nav.track}
                    </button>
                  </div>
                </>
              )}
              <button
                type="button"
                onClick={() => setResult(null)}
                className="mt-3 w-full text-center text-[11.5px] font-medium text-[var(--color-text-muted)] hover:underline"
              >
                Close
              </button>
            </m.div>
          </m.div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MOBILE VIEW (< 1024px) — Exact Penpot 01A 03 / Report Emergency
          ==================================================================== */}
      <form onSubmit={handleSubmit} className="lg:hidden">
        <div className="mt-5 flex items-start justify-between gap-2 px-0.5">
          <div>
            <h1 className="font-display text-[30px] font-semibold leading-tight tracking-[-0.02em] text-white">
              {t.report.titleMobile}
            </h1>
            <p className="mt-1 text-[13px] text-white/90">{t.report.subMobile}</p>
          </div>
          {/* Offline Simulator Pill for Live AC-02 Testing */}
          <button
            type="button"
            onClick={() => setOffline(!isOffline)}
            title="Switch between online and offline mode"
            className="liquid-glass-header-pill btn-tactile mt-1 flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold text-white"
          >
            {isOffline ? (
              <>
                <WifiOff className="h-3 w-3 text-[#fde047]" />
                <span>Offline</span>
              </>
            ) : (
              <>
                <Wifi className="h-3 w-3 text-[#86efac]" />
                <span>Online</span>
              </>
            )}
          </button>
        </div>

        {/* Main Frosted Form Card (Exact Penpot 346x666px r=30) */}
        <div className="liquid-glass-card mt-5 space-y-4 rounded-[30px] p-5">
          {/* Incident Type 2x2 Grid */}
          <div>
            <label className="text-[12px] font-semibold text-[var(--color-text-muted)]">
              {t.report.step1Mobile}
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2.5">
              {(
                [
                  { id: 'rescue', label: t.report.types.rescue },
                  { id: 'flooding', label: t.report.types.flooding },
                  { id: 'blocked_road', label: t.report.types.blocked_road },
                  { id: 'medical_relief', label: t.report.types.medical_relief },
                ] as const
              ).map((item) => {
                const active = category === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCategory(item.id)}
                    className={`btn-tactile flex h-[40px] items-center justify-center rounded-[14px] px-2 text-[12px] font-semibold transition-colors ${
                      active
                        ? 'bg-[#dc2626] text-white shadow-sm'
                        : 'bg-[var(--color-surface-chip)] text-[var(--color-text-primary)]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Urgency 3-Pill Row (High / Moderate / Low) */}
          <div>
            <label className="text-[12px] font-semibold text-[var(--color-text-muted)]">
              {t.report.step2Mobile}
            </label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'high', label: t.report.urgency.high, activeCls: 'bg-[#dc2626] font-semibold text-white' },
                  { id: 'moderate', label: t.report.urgency.moderate, activeCls: 'bg-[#d97706] font-semibold text-white' },
                  { id: 'low', label: t.report.urgency.low, activeCls: 'bg-[#15803d] font-semibold text-white' },
                ] as const
              ).map((u) => {
                const active = urgency === u.id;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => setUrgency(u.id)}
                    className={`btn-tactile flex h-[36px] items-center justify-center rounded-full text-[12px] transition-colors ${
                      active
                        ? u.activeCls
                        : 'bg-[var(--color-surface-chip)] font-medium text-[var(--color-text-primary)]'
                    }`}
                  >
                    {u.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Location 2-Column Inputs */}
          <div>
            <label className="text-[12px] font-semibold text-[var(--color-text-muted)]">
              {t.report.step3Mobile}
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2.5">
              <select
                value={purok}
                onChange={(e) => setPurok(e.target.value)}
                aria-label="Purok"
                className="h-[42px] w-full rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-3 py-0 text-[13px] font-medium leading-[42px] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
              >
                {barangay.puroks.map((p) => (
                  <option key={p.code} value={p.code}>
                    {purokShortName(barangay, p.code)}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="Alley 3, Blue Gate"
                aria-label="Landmark"
                className="h-[42px] min-w-0 rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-3 text-[12px] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
              />
            </div>
          </div>

          {/* Household & Priority */}
          <div>
            <label className="text-[12px] font-semibold text-[var(--color-text-muted)]">
              {t.report.step4Mobile}
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                placeholder="Full Name"
                aria-label="Reporter Name"
                className="h-[42px] min-w-0 rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-3 text-[13px] font-medium text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
              />
              <input
                type="tel"
                value={reporterPhone}
                onChange={(e) => setReporterPhone(e.target.value)}
                placeholder="0917-482-9910"
                aria-label="Mobile Number"
                className="h-[42px] min-w-0 rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-3 text-[12px] font-medium text-[var(--color-text-primary)] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
              />
            </div>

            {/* Number of People Needing Help (Ilan kayo?) */}
            <div className="mt-3 flex items-center justify-between gap-3 rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-3.5 py-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <Users className="h-4 w-4 shrink-0 text-[#1d4ed8] dark:text-[#60a5fa]" />
                <span className="truncate text-[12px] font-semibold text-[var(--color-text-primary)]">
                  {t.report.peopleCountLabel}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Decrease number of people"
                  onClick={() => setHouseholdMembers((n) => Math.max(1, n - 1))}
                  className="btn-tactile flex h-[32px] w-[32px] items-center justify-center rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] text-[var(--color-text-primary)]"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={householdMembers}
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value, 10);
                    setHouseholdMembers(Number.isNaN(parsed) ? 1 : Math.max(1, Math.min(50, parsed)));
                  }}
                  aria-label="Number of people needing help"
                  className="h-[32px] w-[52px] rounded-[10px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] text-center font-display text-[13px] font-bold text-[var(--color-text-primary)] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
                />
                <button
                  type="button"
                  aria-label="Increase number of people"
                  onClick={() => setHouseholdMembers((n) => Math.min(50, n + 1))}
                  className="btn-tactile flex h-[32px] w-[32px] items-center justify-center rounded-full bg-[#0f2d4a] text-white dark:bg-white dark:text-[#0f172a]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'senior', label: t.report.flags.senior },
                  { id: 'infant', label: t.report.flags.infant },
                  { id: 'pwd', label: t.report.flags.pwd },
                ] as const
              ).map((flag) => {
                const active = priorityFlags.includes(flag.id);
                return (
                  <button
                    key={flag.id}
                    type="button"
                    onClick={() => toggleFlag(flag.id)}
                    className={`btn-tactile flex h-[32px] items-center justify-center rounded-full text-[11px] transition-colors ${
                      active
                        ? 'bg-[var(--color-warning-soft)] font-semibold text-[var(--color-warning-ink)]'
                        : 'bg-[var(--color-surface-chip)] font-medium text-[var(--color-text-muted)]'
                    }`}
                  >
                    {flag.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Auto-Compressed Photo Attachment */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-tactile flex h-[46px] w-full items-center justify-center gap-2 rounded-[14px] border border-dashed border-[var(--color-border-input)] bg-[var(--color-surface-input)] px-3 text-[12px] font-medium text-[var(--color-text-muted)]"
          >
            <Camera className="h-4 w-4 shrink-0" strokeWidth={1.6} />
            <span className="truncate">
              {photoSizeKb
                ? (lang === 'fil' ? 'May nakalakip na larawan' : 'Photo attached')
                : t.report.attachPhotoMobile}
            </span>
          </button>

          {/* RA 10173 Consent */}
          <label className="flex cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              checked={consentChecked}
              onChange={(e) => setConsentChecked(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded accent-[#0f2d4a]"
            />
            <span className="text-[11px] leading-snug text-[var(--color-text-muted)]">
              {t.report.privacyMobile}
            </span>
          </label>

          {/* Submit Emergency Report CTA */}
          <button
            type="submit"
            disabled={!consentChecked || submitting}
            className="btn-tactile btn-emergency-cta flex h-[52px] w-full items-center justify-center rounded-full text-[14px] font-semibold disabled:opacity-50"
          >
            {submitting ? 'Sending…' : t.report.submitCta}
          </button>
        </div>
      </form>

      {/* ====================================================================
          DESKTOP VIEW (>= 1024px) — Exact Penpot 01B 1440x960 2-Card Layout
          ==================================================================== */}
      <form onSubmit={handleSubmit} className="hidden lg:block">
        <div className="mt-6 flex items-end justify-between px-2">
          <div>
            <h1 className="font-display text-[34px] font-semibold tracking-[-0.02em] text-white drop-shadow-[0_1px_3px_rgba(15,45,74,0.3)]">
              {t.report.titleDesktop}
            </h1>
            <p className="mt-1 text-[14px] font-medium text-white/95 drop-shadow-[0_1px_2px_rgba(15,45,74,0.35)] dark:text-[#c2cbd8]">{t.report.subDesktop}</p>
          </div>
          <button
            type="button"
            onClick={() => setOffline(!isOffline)}
            className="liquid-glass-header-pill btn-tactile flex items-center gap-2 rounded-full px-4 py-2 text-[12px] font-semibold text-white"
          >
            {isOffline ? (
              <>
                <WifiOff className="h-4 w-4 text-[#fde047]" />
                <span>Offline Mode • Reports Saved on This Device</span>
              </>
            ) : (
              <>
                <Wifi className="h-4 w-4 text-[#86efac]" />
                <span>Online • Switch to Offline Mode</span>
              </>
            )}
          </button>
        </div>

        {/* Two Equal 656x704px r=32 Liquid Glass Cards */}
        <div className="mt-6 grid grid-cols-2 gap-8">
          {/* Left Card: 1. Incident Type, 2. Urgency Level, 3. Location + Interactive Map */}
          <section className="liquid-glass-card flex flex-col justify-between rounded-[32px] p-8">
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-[16px] font-semibold text-[var(--color-text-primary)]">
                  {t.report.step1Desktop}
                </h2>
                <div className="mt-3 grid grid-cols-2 gap-3.5">
                  {(
                    [
                      { id: 'rescue', label: t.report.types.rescueDesktop },
                      { id: 'flooding', label: t.report.types.floodingDesktop },
                    ] as const
                  ).map((item) => {
                    const active = category === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setCategory(item.id)}
                        className={`btn-tactile flex h-[48px] items-center justify-center rounded-[16px] text-[13px] transition-colors ${
                          active
                            ? 'bg-[#dc2626] font-semibold text-white'
                            : 'bg-[var(--color-surface-chip)] font-medium text-[var(--color-text-primary)]'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 grid grid-cols-3 gap-3.5">
                  {(
                    [
                      { id: 'blocked_road', label: t.report.types.blocked_road },
                      { id: 'damaged_infra', label: t.report.types.damaged_infra },
                      { id: 'medical_relief', label: t.report.types.medical_relief },
                    ] as const
                  ).map((item) => {
                    const active = category === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setCategory(item.id)}
                        className={`btn-tactile flex h-[48px] items-center justify-center rounded-[16px] text-[13px] transition-colors ${
                          active
                            ? 'bg-[#dc2626] font-semibold text-white'
                            : 'bg-[var(--color-surface-chip)] font-medium text-[var(--color-text-primary)]'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h2 className="font-display text-[16px] font-semibold text-[var(--color-text-primary)]">
                  {t.report.step2Desktop}
                </h2>
                <div className="mt-3 grid grid-cols-3 gap-3.5">
                  {(
                    [
                      { id: 'high', label: t.report.urgency.high, activeCls: 'bg-[#dc2626] font-semibold text-white' },
                      { id: 'moderate', label: t.report.urgency.moderate, activeCls: 'bg-[#d97706] font-semibold text-white' },
                      { id: 'low', label: t.report.urgency.low, activeCls: 'bg-[#15803d] font-semibold text-white' },
                    ] as const
                  ).map((u) => {
                    const active = urgency === u.id;
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => setUrgency(u.id)}
                        className={`btn-tactile flex h-[44px] items-center justify-center rounded-full text-[13px] transition-colors ${
                          active
                            ? u.activeCls
                            : 'bg-[var(--color-surface-chip)] font-medium text-[var(--color-text-primary)]'
                        }`}
                      >
                        {u.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h2 className="font-display text-[16px] font-semibold text-[var(--color-text-primary)]">
                  {t.report.step3Desktop}
                </h2>
                <div className="mt-3 grid grid-cols-2 gap-3.5">
                  <select
                    value={purok}
                    onChange={(e) => setPurok(e.target.value)}
                    aria-label="Purok"
                    className="h-[48px] rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-4 text-[13px] font-medium text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
                  >
                    {barangay.puroks.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    aria-label="Street or Landmark"
                    className="h-[48px] rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-4 text-[13px] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
                  />
                </div>

                {/* Interactive GPS Pin Mini-Map (Exact Penpot 592x248px r=22) */}
                <div className="relative mt-4 h-[238px] overflow-hidden rounded-[22px] border border-[var(--color-border-subtle)]">
                  <div className="pointer-events-none absolute left-4 top-4 z-[400] flex h-[32px] items-center rounded-full bg-white/95 px-4 text-[11px] font-bold text-[#0f172a] shadow-sm tabular-nums dark:bg-[#12161f]/95 dark:text-white">
                    {pinCoords[0].toFixed(4)}° N, {pinCoords[1].toFixed(4)}° E
                  </div>
                  <Suspense
                    fallback={
                      <div className="flex h-full items-center justify-center bg-[#eaf1f6] text-[12px] text-[#64748b]">
                        Loading map…
                      </div>
                    }
                  >
                    <BarangaySafeMap
                      shelters={shelters}
                      routes={safeRoutes}
                      theme={theme}
                      compact
                      interactivePin={pinCoords}
                      onPickLocation={(lat, lng) => setPinCoords([lat, lng])}
                      className="h-full w-full"
                    />
                  </Suspense>
                </div>
              </div>
            </div>
          </section>

          {/* Right Card: 4. Household Contact & Priority Flags, 5. Description & Photo, Submit */}
          <section className="liquid-glass-card flex flex-col justify-between rounded-[32px] p-8">
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-[16px] font-semibold text-[var(--color-text-primary)]">
                  {t.report.step4Desktop}
                </h2>
                <div className="mt-3 grid grid-cols-2 gap-3.5">
                  <input
                    type="text"
                    value={reporterName}
                    onChange={(e) => setReporterName(e.target.value)}
                    placeholder="Full Name"
                    className="h-[48px] rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-4 text-[14px] font-medium text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
                  />
                  <input
                    type="tel"
                    value={reporterPhone}
                    onChange={(e) => setReporterPhone(e.target.value)}
                    placeholder="0917-482-9910"
                    className="h-[48px] rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-4 text-[14px] font-medium text-[var(--color-text-primary)] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
                  />
                </div>

                {/* Number of People Needing Help (Desktop) */}
                <div className="mt-3.5 flex items-center justify-between gap-4 rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <Users className="h-4.5 w-4.5 shrink-0 text-[#1d4ed8] dark:text-[#60a5fa]" />
                    <div>
                      <div className="text-[13px] font-semibold text-[var(--color-text-primary)]">
                        {t.report.peopleCountLabel}
                      </div>
                      <div className="text-[11px] text-[var(--color-text-muted)]">
                        {lang === 'fil'
                          ? 'Kasama ang matatanda, bata, at PWD sa lokasyon'
                          : 'Include seniors, children, and everyone needing rescue'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Decrease number of people"
                      onClick={() => setHouseholdMembers((n) => Math.max(1, n - 1))}
                      className="btn-tactile flex h-[36px] w-[36px] items-center justify-center rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] text-[var(--color-text-primary)]"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={householdMembers}
                      onChange={(e) => {
                        const parsed = Number.parseInt(e.target.value, 10);
                        setHouseholdMembers(Number.isNaN(parsed) ? 1 : Math.max(1, Math.min(50, parsed)));
                      }}
                      aria-label="Number of people needing help"
                      className="h-[36px] w-[62px] rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] text-center font-display text-[14px] font-bold text-[var(--color-text-primary)] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
                    />
                    <button
                      type="button"
                      aria-label="Increase number of people"
                      onClick={() => setHouseholdMembers((n) => Math.min(50, n + 1))}
                      className="btn-tactile flex h-[36px] w-[36px] items-center justify-center rounded-full bg-[#0f2d4a] text-white dark:bg-white dark:text-[#0f172a]"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2.5">
                  {(
                    [
                      { id: 'senior', label: t.report.flags.seniorDesktop },
                      { id: 'infant', label: t.report.flags.infantDesktop },
                      { id: 'pwd', label: t.report.flags.pwd },
                      { id: 'pregnant', label: t.report.flags.pregnant },
                    ] as const
                  ).map((flag) => {
                    const active = priorityFlags.includes(flag.id);
                    return (
                      <button
                        key={flag.id}
                        type="button"
                        onClick={() => toggleFlag(flag.id)}
                        className={`btn-tactile flex h-[38px] items-center justify-center rounded-full px-4 text-[12px] transition-colors ${
                          active
                            ? 'bg-[var(--color-warning-soft)] font-semibold text-[var(--color-warning-ink)]'
                            : 'bg-[var(--color-surface-chip)] font-medium text-[var(--color-text-muted)]'
                        }`}
                      >
                        {flag.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h2 className="font-display text-[16px] font-semibold text-[var(--color-text-primary)]">
                  {t.report.step5Desktop}
                </h2>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-3 w-full resize-none rounded-[18px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] p-4 text-[13.5px] leading-relaxed text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="btn-tactile mt-3.5 flex h-[54px] w-full items-center justify-center gap-2.5 rounded-[16px] border border-dashed border-[var(--color-border-input)] bg-[var(--color-surface-input)] text-[13px] font-medium text-[var(--color-text-muted)] hover:border-[#1d4ed8]"
                >
                  <Camera className="h-4 w-4" strokeWidth={1.6} />
                  <span>
                    {photoSizeKb
                      ? (lang === 'fil' ? 'May nakalakip na larawan' : 'Photo attached')
                      : t.report.attachPhotoDesktop}
                  </span>
                </button>
              </div>

              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded accent-[#0f2d4a]"
                />
                <span className="text-[12.5px] leading-relaxed text-[var(--color-text-muted)]">
                  <ShieldCheck className="mr-1 inline h-3.5 w-3.5 text-[#15803d]" />
                  {t.report.privacyDesktop}
                </span>
              </label>
            </div>

            <div className="pt-4">
              <button
                type="submit"
                disabled={!consentChecked || submitting}
                className="btn-tactile btn-emergency-cta flex h-[58px] w-full items-center justify-center rounded-full text-[15px] font-semibold disabled:opacity-50"
              >
                {submitting ? 'Submitting Report…' : t.report.submitCta}
              </button>
              <p className="mt-3 text-center text-[12px] text-[var(--color-text-muted)]">
                {t.report.submitFoot}
              </p>
            </div>
          </section>
        </div>
      </form>
    </ResidentShell>
  );
};
