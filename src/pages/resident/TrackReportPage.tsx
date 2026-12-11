import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { m } from 'motion/react';
import { Check, CloudUpload, Lock, RefreshCw, ShieldCheck } from 'lucide-react';
import { ResidentShell } from '../../components/layout/ResidentShell';
import { ListenButton } from '../../components/accessibility/ListenButton';
import { getCopy } from '../../data/i18n';
import { useActiveBarangay } from '../../hooks/useActiveBarangay';
import { getIncidentSpotlight } from '../../utils/incidentSpotlight';
import { useAlertayoStore } from '../../store/useAlertayoStore';

export const TrackReportPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { lang, offlineQueue, incidents, lookupTrackingCode, syncOfflineQueue } =
    useAlertayoStore();
  const barangay = useActiveBarangay();
  const t = getCopy(lang, barangay);

  const sampleCodes = getIncidentSpotlight(incidents).sampleCodes;
  const initialCode = searchParams.get('code') || sampleCodes[0] || '';
  const [inputCode, setInputCode] = useState(initialCode.toUpperCase());
  const [activeCode, setActiveCode] = useState(initialCode.toUpperCase());
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const paramCode = searchParams.get('code');
    if (paramCode) {
      const upper = paramCode.toUpperCase();
      setInputCode(upper);
      setActiveCode(upper);
    }
  }, [searchParams]);

  const report = lookupTrackingCode(activeCode);

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inputCode.trim().toUpperCase();
    if (cleaned) setActiveCode(cleaned);
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    try {
      const codes = await syncOfflineQueue();
      if (codes.length > 0) {
        const latest = codes[codes.length - 1];
        setInputCode(latest);
        setActiveCode(latest);
      }
    } finally {
      setSyncing(false);
    }
  };

  const completedCount = report
    ? report.milestones.filter((ms) => ms.completed).length
    : 0;
  const progressRatio = report
    ? Math.max(0, Math.min(1, (completedCount - 1) / Math.max(1, report.milestones.length - 1)))
    : 0;

  return (
    <ResidentShell backdropVariant="calm">
      {/* ====================================================================
          MOBILE VIEW (< 1024px) — Exact Penpot 01A 04 / Track Report
          ==================================================================== */}
      <div className="lg:hidden">
        <div className="mt-5 px-0.5">
          <h1 className="font-display text-[30px] font-semibold leading-tight tracking-[-0.02em] text-white">
            {t.track.titleMobile}
          </h1>
          <p className="mt-1 text-[13px] text-white/90">{t.track.subMobile}</p>
        </div>

        {/* Tracking Lookup Card (Exact Penpot 346x94px r=26) */}
        <form
          onSubmit={handleCheck}
          className="liquid-glass-card mt-5 flex items-center gap-2.5 rounded-[26px] p-4"
        >
          <input
            type="text"
            value={inputCode}
            onChange={(e) => setInputCode(e.target.value.toUpperCase())}
            placeholder={sampleCodes[0] ?? 'ALR-2026-0000'}
            aria-label="Tracking Code"
            className="h-[48px] min-w-0 flex-1 rounded-[16px] border border-[#1d4ed8]/85 bg-[var(--color-surface-input)] px-3.5 font-display text-[15px] font-semibold uppercase tracking-wide text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/35"
          />
          <button
            type="submit"
            className="btn-tactile h-[48px] shrink-0 rounded-[16px] bg-[#0f2d4a] px-6 text-[13px] font-semibold text-white dark:bg-white dark:text-[#0f172a]"
          >
            {t.track.check}
          </button>
        </form>

        {/* Offline Queue Card (Exact Penpot 346x86px r=24 amber glass) */}
        {offlineQueue.length > 0 && (
          <m.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="liquid-glass-amber mt-4 flex items-center justify-between gap-3 rounded-[24px] px-4 py-4"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2 font-display text-[13px] font-semibold text-[var(--color-text-primary)]">
                <CloudUpload className="h-4 w-4 shrink-0 text-[var(--color-warning-ink)]" />
                <span>
                  {offlineQueue.length} {t.track.offlineQueuedTitle}
                </span>
              </div>
              <p className="mt-1 truncate text-[11.5px] text-[var(--color-text-muted)] tabular-nums">
                {offlineQueue[0].localCode} • {t.track.offlineQueuedSub}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSyncNow}
              disabled={syncing}
              className="btn-tactile flex h-[36px] shrink-0 items-center gap-1.5 rounded-full bg-[#b45309] px-5 text-[12px] font-semibold text-white"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span>{t.track.sync}</span>
            </button>
          </m.section>
        )}

        {/* Result Timeline Card (Exact Penpot 346x454px r=28) */}
        <m.section
          key={activeCode}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
          className="liquid-glass-card mt-4 rounded-[28px] p-5"
        >
          {report ? (
            <>
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display tabular-nums text-[18px] font-bold text-[var(--color-text-primary)]">
                  {report.trackingCode}
                </h2>
                <span className="text-[12px] font-semibold text-[#1d4ed8] dark:text-[#60a5fa]">
                  {t.status[report.status]}
                </span>
              </div>
              <p className="mt-0.5 text-[12px] text-[var(--color-text-muted)]">
                {report.categoryLabel} • {report.purok} • {report.sourceChannel}
              </p>

              {report.mirroredFromCode && (
                <p className="mt-2 rounded-[10px] bg-[var(--color-info-soft)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--color-info)]">
                  Same emergency as report {report.mirroredFromCode} — status follows that report
                </p>
              )}

              {/* 4-Step Vertical Timeline with Animated Green Line & Pulsing Active Dot */}
              <div className="relative mt-5 space-y-5 pl-8">
                <div className="absolute bottom-3 left-[11px] top-3 w-[3px] rounded-full bg-[#e2e8f0] dark:bg-white/12">
                  <m.div
                    initial={{ height: 0 }}
                    animate={{ height: `${Math.round(progressRatio * 100)}%` }}
                    transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
                    className="w-full rounded-full bg-[#15803d] dark:bg-[#4ade80]"
                  />
                </div>

                {report.milestones.map((ms) => (
                  <div key={ms.step} className="relative">
                    {/* Milestone Dot */}
                    <div className="absolute -left-8 top-0.5 flex h-6 w-6 items-center justify-center">
                      {ms.active ? (
                        <>
                          <span className="animate-pulse-ring absolute inset-0 rounded-full bg-[#1d4ed8]/35" />
                          <span className="relative h-3.5 w-3.5 rounded-full border-2 border-white bg-[#1d4ed8] shadow-xs" />
                        </>
                      ) : ms.completed ? (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#15803d] text-white">
                          <Check className="h-3 w-3" strokeWidth={2.6} />
                        </span>
                      ) : (
                        <span className="h-3.5 w-3.5 rounded-full border-2 border-[#cbd5e1] bg-white dark:border-white/25 dark:bg-[#12161f]" />
                      )}
                    </div>

                    <div
                      className={`font-display text-[14px] font-semibold ${
                        ms.completed || ms.active
                          ? 'text-[var(--color-text-primary)]'
                          : 'text-[var(--color-text-muted)]'
                      }`}
                    >
                      {t.status[ms.step]}
                    </div>
                    <div className="mt-0.5 text-[12px] text-[var(--color-text-muted)]">
                      {ms.timestamp} • {lang === 'fil' ? ms.detailFil : ms.detail}
                    </div>
                  </div>
                ))}
              </div>

              {/* Official Responder Remark Box (Exact Penpot r=18) */}
              <div className="mt-5 rounded-[18px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                    {lang === 'fil' ? 'Opisyal na Mensahe ng Responder' : 'Official Responder Update'}
                  </span>
                  <ListenButton
                    id="track-mobile-voice"
                    text={
                      lang === 'fil'
                        ? `Ulat ${report.trackingCode}. Status: ${t.status[report.status]}. Mensahe ng responder: ${report.officialRemarkFil}`
                        : `Report ${report.trackingCode}. Current status: ${t.status[report.status]}. Responder note: ${report.officialRemark}`
                    }
                    lang={lang}
                    variant="surface"
                  />
                </div>
                <p className="text-[12px] leading-relaxed text-[var(--color-text-primary)]">
                  “{lang === 'fil' ? report.officialRemarkFil : report.officialRemark}”
                </p>
              </div>
            </>
          ) : (
            <p className="py-6 text-center text-[13px] text-[var(--color-text-muted)]">
              {t.track.notFound}
            </p>
          )}
        </m.section>
      </div>

      {/* ====================================================================
          DESKTOP VIEW (>= 1024px) — Exact Penpot 01B 1440x960 Track Layout
          ==================================================================== */}
      <div className="hidden lg:block">
        <div className="mt-6 px-2">
          <h1 className="font-display text-[34px] font-semibold tracking-[-0.02em] text-white drop-shadow-[0_1px_3px_rgba(15,45,74,0.3)]">
            {t.track.titleDesktop}
          </h1>
          <p className="mt-1 text-[14px] font-medium text-white/95 drop-shadow-[0_1px_2px_rgba(15,45,74,0.35)] dark:text-[#c2cbd8]">{t.track.subDesktop}</p>
        </div>

        {/* 2-Column Asymmetric Split: Left 464px (3 stacked cards) | Right 1fr (Timeline Card) */}
        <div className="mt-6 grid grid-cols-[464px_1fr] gap-7">
          {/* Left Column */}
          <div className="flex flex-col gap-6">
            {/* Tracking Reference Code Card (464x214 r=30) */}
            <section className="liquid-glass-card rounded-[30px] p-7">
              <h2 className="font-display text-[16px] font-semibold text-[var(--color-text-primary)]">
                {t.track.refLabel}
              </h2>
              <form onSubmit={handleCheck} className="mt-4 flex gap-3">
                <input
                  type="text"
                  value={inputCode}
                  onChange={(e) => setInputCode(e.target.value.toUpperCase())}
                  placeholder={sampleCodes[0] ?? 'ALR-2026-0000'}
                  className="h-[52px] min-w-0 flex-1 rounded-[16px] border border-[#1d4ed8]/85 bg-[var(--color-surface-input)] px-4 font-display text-[17px] font-semibold uppercase tracking-wide text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/35"
                />
                <button
                  type="submit"
                  className="btn-tactile h-[52px] shrink-0 rounded-[16px] bg-[#0f2d4a] px-7 text-[14px] font-semibold text-white hover:bg-[#163a5f] dark:bg-white dark:text-[#0f172a]"
                >
                  {t.track.check}
                </button>
              </form>
              <p className="mt-3.5 text-[12px] text-[var(--color-text-muted)]">
                {t.track.dupNote}
              </p>
              {/* Quick Test Pills (including merged duplicate 0103) */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {sampleCodes.map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      setInputCode(code);
                      setActiveCode(code);
                    }}
                    className="btn-tactile rounded-full bg-[var(--color-surface-pill)] px-2.5 py-1 text-[10.5px] font-semibold text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
                  >
                    {code}
                  </button>
                ))}
              </div>
            </section>

            {/* Offline Queue Card (464x210 r=30 amber glass) */}
            <section className="liquid-glass-amber rounded-[30px] p-7">
              <div className="flex items-center gap-2.5 font-display text-[16px] font-semibold text-[var(--color-text-primary)]">
                <CloudUpload className="h-5 w-5 text-[var(--color-warning-ink)]" />
                <span>
                  {offlineQueue.length > 0
                    ? `${offlineQueue.length} ${t.track.offlineQueuedTitle}`
                    : lang === 'fil' ? 'Walang ulat na naghihintay ipadala' : 'No reports waiting to be sent'}
                </span>
              </div>
              {offlineQueue.length > 0 ? (
                <>
                  <div className="mt-3 text-[14px] font-semibold text-[var(--color-text-primary)] tabular-nums">
                    {offlineQueue[0].localCode} • {offlineQueue[0].categoryLabel}
                  </div>
                  <p className="mt-1 text-[12px] text-[var(--color-text-muted)]">
                    {t.track.offlineQueuedDesktopSub}
                  </p>
                  <button
                    type="button"
                    onClick={handleSyncNow}
                    disabled={syncing}
                    className="btn-tactile mt-4 flex h-[40px] items-center gap-2 rounded-full bg-[#b45309] px-5 text-[12px] font-semibold text-white hover:bg-[#92400e]"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
                    <span>{t.track.syncPendingNow}</span>
                  </button>
                </>
              ) : (
                <p className="mt-2.5 text-[12.5px] text-[var(--color-text-muted)]">
                  {lang === 'fil' ? 'Naipadala na sa barangay ang lahat ng ulat na naka-save sa teleponong ito.' : 'All reports saved on this phone have been sent to the barangay.'}
                </p>
              )}
            </section>

            {/* RA 10173 Privacy Guarantee Card (464x232 r=30) */}
            <section className="liquid-glass-card flex-1 rounded-[30px] p-7">
              <div className="flex items-center gap-2 font-display text-[16px] font-semibold text-[var(--color-text-primary)]">
                <Lock className="h-4 w-4 text-[var(--color-success)]" />
                <span>{t.track.privacyTitle}</span>
              </div>
              <p className="mt-3 text-[13px] leading-[1.6] text-[var(--color-text-muted)]">
                {t.track.privacyBody}
              </p>
            </section>
          </div>

          {/* Right Column: Detailed Milestone Card (852x704 r=32) */}
          <m.section
            key={activeCode}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
            className="liquid-glass-card flex flex-col justify-between rounded-[32px] p-9"
          >
            {report ? (
              <>
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <h2 className="font-display tabular-nums text-[28px] font-bold text-[var(--color-text-primary)]">
                      {report.trackingCode}
                    </h2>
                    <div className="flex items-center gap-3">
                      <ListenButton
                        id="track-desktop-voice"
                        text={
                          lang === 'fil'
                            ? `Ulat ${report.trackingCode}. Status: ${t.status[report.status]}. Mensahe ng responder: ${report.officialRemarkFil}`
                            : `Report ${report.trackingCode}. Current status: ${t.status[report.status]}. Responder note: ${report.officialRemark}`
                        }
                        lang={lang}
                        variant="surface"
                      />
                      <span className="flex items-center gap-1.5 text-[14px] font-semibold text-[#1d4ed8] dark:text-[#60a5fa]">
                        <ShieldCheck className="h-4 w-4" />
                        {report.status === 'dispatched'
                          ? t.status.dispatchedFull
                          : t.status[report.status]}
                      </span>
                    </div>
                  </div>
                  <p className="mt-1.5 text-[14px] text-[var(--color-text-muted)]">
                    {report.categoryLabel} &nbsp;•&nbsp; {report.purok}, {report.barangayName ?? barangay.officialName}
                    &nbsp;•&nbsp; {report.sourceChannel}
                  </p>

                  {report.mirroredFromCode && (
                    <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-[var(--color-info-soft)] px-3.5 py-1 text-[12px] font-semibold text-[var(--color-info)]">
                      Same emergency as report{' '}
                      {report.mirroredFromCode}
                    </div>
                  )}

                  {/* Vertical 4-Step Timeline */}
                  <div className="relative mt-9 space-y-8 pl-11">
                    <div className="absolute bottom-4 left-[13px] top-4 w-[3px] rounded-full bg-[#e2e8f0] dark:bg-white/12">
                      <m.div
                        initial={{ height: 0 }}
                        animate={{ height: `${Math.round(progressRatio * 100)}%` }}
                        transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
                        className="w-full rounded-full bg-[#15803d] dark:bg-[#4ade80]"
                      />
                    </div>

                    {report.milestones.map((ms) => (
                      <div key={ms.step} className="relative flex items-start justify-between gap-4">
                        <div className="absolute -left-11 top-0.5 flex h-7 w-7 items-center justify-center">
                          {ms.active ? (
                            <>
                              <span className="animate-pulse-ring absolute inset-0 rounded-full bg-[#1d4ed8]/35" />
                              <span className="relative h-4 w-4 rounded-full border-2 border-white bg-[#1d4ed8]" />
                            </>
                          ) : ms.completed ? (
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#15803d] text-white">
                              <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                            </span>
                          ) : (
                            <span className="h-4 w-4 rounded-full border-2 border-[#cbd5e1] bg-white dark:border-white/25 dark:bg-[#12161f]" />
                          )}
                        </div>

                        <div>
                          <div
                            className={`font-display text-[16px] font-semibold ${
                              ms.completed || ms.active
                                ? 'text-[var(--color-text-primary)]'
                                : 'text-[var(--color-text-muted)]'
                            }`}
                          >
                            {lang === 'fil' ? ms.titleFil : ms.title}
                          </div>
                          <p className="mt-1 text-[13px] text-[var(--color-text-muted)]">
                            {lang === 'fil' ? ms.detailFil : ms.detail}
                          </p>
                        </div>

                        <span
                          className={`shrink-0 text-[13px] font-medium tabular-nums ${
                            ms.active
                              ? 'text-[#1d4ed8] dark:text-[#60a5fa]'
                              : 'text-[var(--color-text-muted)]'
                          }`}
                        >
                          {ms.timestamp}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Latest Official Remark Box (Exact Penpot 772x124 r=22) */}
                <div className="mt-8 rounded-[22px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-6">
                  <div className="text-[12px] font-semibold text-[#1d4ed8] dark:text-[#60a5fa]">
                    {t.track.latestRemark}
                  </div>
                  <p className="mt-2 text-[14px] leading-relaxed text-[var(--color-text-primary)]">
                    “{lang === 'fil' ? report.officialRemarkFil : report.officialRemark}”
                  </p>
                </div>
              </>
            ) : (
              <div className="flex h-full items-center justify-center text-[14px] text-[var(--color-text-muted)]">
                {t.track.notFound}
              </div>
            )}
          </m.section>
        </div>
      </div>
    </ResidentShell>
  );
};
