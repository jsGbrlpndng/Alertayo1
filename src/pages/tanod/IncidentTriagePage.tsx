import React, { useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { AnimatePresence, m } from 'motion/react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronDown,
  GitMerge,
  Lock,
  Phone,
  ShieldAlert,
  X,
} from 'lucide-react';
import { ResponderShell } from '../../components/layout/ResponderShell';
import { RESPONSE_TEAMS } from '../../data/seedData';
import { getIncidentSpotlight } from '../../utils/incidentSpotlight';
import { useAlertayoStore } from '../../store/useAlertayoStore';

export const IncidentTriagePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const {
    lang,
    staffUser,
    incidents,
    auditLogs,
    logPiiAccess,
    mergeDuplicateIncident,
    updateIncidentTriage,
    pushToast,
  } = useAlertayoStore();
  const isFil = lang === 'fil';
  const isTanodPortal =
    location.pathname.startsWith('/barangay') && staffUser?.role !== 'barangay_admin';

  const focusCode = getIncidentSpotlight(incidents).focus?.trackingCode ?? '';
  const targetCode = (id || focusCode).toUpperCase();
  const incident =
    incidents.find((i) => i.trackingCode.toUpperCase() === targetCode) ??
    incidents.find((i) => i.trackingCode === focusCode) ??
    incidents[0];
  const duplicateChild = incidents.find(
    (i) => i.trackingCode === incident.duplicateCandidateCode,
  );

  const [selectedTeam, setSelectedTeam] = useState(
    incident.assignedTeam || 'Tanod Rescue Team Alpha (Boat Ready)',
  );
  const [remark, setRemark] = useState(incident.officialRemark);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const isTeamDispatched =
    incident.status === 'dispatched' || incident.status === 'resolved';
  const isResolved = incident.status === 'resolved';

  useEffect(() => {
    setSelectedTeam(incident.assignedTeam || 'Tanod Rescue Team Alpha (Boat Ready)');
    setRemark(incident.officialRemark);
    setValidationError(null);
    logPiiAccess(incident.trackingCode);
  }, [incident.trackingCode, incident.assignedTeam, incident.officialRemark, logPiiAccess]);

  const handleDispatchTeam = () => {
    if (isTeamDispatched) return;
    if (!selectedTeam.trim()) {
      const msg = isFil
        ? 'Pumili muna ng response team bago mag-dispatch.'
        : 'Please select a response team before dispatching.';
      setValidationError(msg);
      pushToast({ tone: 'warning', title: 'Team Required', subtitle: msg });
      return;
    }
    setValidationError(null);
    updateIncidentTriage(incident.trackingCode, 'dispatched', selectedTeam, remark);
  };

  const handleMarkResolved = () => {
    if (!isTeamDispatched) {
      const msg = isFil
        ? 'Mag-dispatch muna ng response team bago markahang nalutas (Resolved) ang insidente.'
        : 'Please dispatch a response team first before marking this incident resolved.';
      setValidationError(msg);
      pushToast({
        tone: 'warning',
        title: isFil ? 'Hindi pa nakakapag-dispatch' : 'Dispatch Team First',
        subtitle: msg,
      });
      return;
    }
    setValidationError(null);
    updateIncidentTriage(incident.trackingCode, 'resolved', selectedTeam, remark);
  };

  const incidentAudits = auditLogs.filter(
    (a) => a.targetCode === incident.trackingCode,
  );

  const statusText =
    incident.status === 'received'
      ? 'Unverified'
      : incident.status === 'verified'
        ? 'Verified'
        : incident.status === 'dispatched'
          ? 'Dispatched'
          : 'Resolved';

  const priorityLabel =
    incident.priorityFlags.length > 0
      ? incident.priorityFlags
          .map((f) =>
            f === 'senior' ? 'Senior' : f === 'infant' ? 'Infant' : f.toUpperCase(),
          )
          .join(' + ')
      : 'Standard Priority';

  return (
    <ResponderShell title={`Incident Triage — ${incident.trackingCode}`}>
      {/* Photo Proof Lightbox Modal */}
      <AnimatePresence>
        {showPhotoModal && (
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-5 backdrop-blur-sm"
            onClick={() => setShowPhotoModal(false)}
          >
            <m.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="liquid-glass-card-strong w-full max-w-[420px] rounded-[28px] p-5"
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-[15px] font-semibold text-[var(--color-text-primary)]">
                  Photo from Resident
                </span>
                <button
                  type="button"
                  onClick={() => setShowPhotoModal(false)}
                  className="btn-tactile rounded-full p-1.5 text-[var(--color-text-muted)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 overflow-hidden rounded-[18px] border border-[var(--color-border-subtle)] bg-gradient-to-br from-[#1e3a5f] via-[#3b6e9c] to-[#1e293b] p-6 text-center text-white">
                {incident.photoDataUrl ? (
                  <img
                    src={incident.photoDataUrl}
                    alt="Compressed incident evidence"
                    className="mx-auto max-h-[260px] rounded-[12px] object-contain"
                  />
                ) : (
                  <div className="py-8">
                    <Camera className="mx-auto h-8 w-8 opacity-85" strokeWidth={1.6} />
                    <p className="mt-2 font-display text-[14px] font-semibold">
                      {incident.landmark} — {incident.purok}
                    </p>
                    <p className="mt-1 text-[11.5px] text-white/80">
                      For staff only
                    </p>
                  </div>
                )}
              </div>
            </m.div>
          </m.div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MOBILE VIEW (< 1024px) — Exact Penpot 02A 08 / Incident Triage
          ==================================================================== */}
      <div className="lg:hidden">
        <div className="mt-4 px-0.5">
          <h1 className="font-display tabular-nums text-[24px] font-semibold text-white">
            {incident.trackingCode}
          </h1>
          <p className="mt-0.5 text-[12px] text-[#e0f2fe]">
            {incident.categoryLabel} • {incident.landmark} • {statusText}
          </p>
        </div>

        {/* Collapsible 50m/60m Duplicate Detection Banner (AC-06) */}
        <AnimatePresence>
          {incident.duplicateCandidateCode && (
            <m.section
              initial={{ opacity: 0, height: 0, marginTop: 0 }}
              animate={{ opacity: 1, height: 'auto', marginTop: 16 }}
              exit={{ opacity: 0, height: 0, marginTop: 0 }}
              transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
              className="liquid-glass-amber overflow-hidden rounded-[24px]"
            >
              <div className="p-4">
                <div className="flex items-center gap-2 font-display text-[14px] font-semibold text-[var(--color-text-primary)]">
                  <GitMerge className="h-4 w-4 text-[var(--color-warning-ink)]" />
                  <span>
                    Nearby Duplicate Detected ({incident.duplicateDistanceM ?? 35}m)
                  </span>
                </div>
                <p className="mt-1 text-[11.5px] text-[var(--color-text-muted)]">
                  {incident.duplicateCandidateCode} was reported 12 minutes ago. Merging keeps both tracking codes updated.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    mergeDuplicateIncident(
                      incident.trackingCode,
                      incident.duplicateCandidateCode!,
                    )
                  }
                  className="btn-tactile mt-3 flex h-[34px] items-center justify-center rounded-full bg-[#b45309] px-5 text-[11.5px] font-semibold text-white"
                >
                  Merge into This Report
                </button>
              </div>
            </m.section>
          )}
        </AnimatePresence>

        {/* Staff-Only Unmasked PII Card (Exact Penpot 346x162 r=26) */}
        <section className="liquid-glass-card mt-4 rounded-[26px] p-5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-[16px] font-semibold text-[var(--color-text-primary)]">
              {incident.reporterName || 'Walk-In Resident'}
            </h2>
            <span className="text-[11px] font-semibold text-[var(--color-warning-ink)]">
              {priorityLabel}
            </span>
          </div>
          <p className="mt-1 text-[12px] text-[var(--color-text-muted)]">
            {incident.purok} • {incident.landmark} • {incident.householdMembers ?? 5} Members
          </p>
          <p className="mt-1 text-[12px] font-medium text-[#1d4ed8] tabular-nums dark:text-[#60a5fa]">
            {incident.reporterPhone || 'No phone (Walk-In)'} (Staff only)
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <a
              href={`tel:${incident.reporterPhone || '09174829910'}`}
              className="btn-tactile flex h-[38px] items-center justify-center gap-1.5 rounded-full bg-[var(--color-success-soft)] text-[12px] font-semibold text-[var(--color-success)]"
            >
              <Phone className="h-3.5 w-3.5" />
              <span>Call Resident</span>
            </a>
            <button
              type="button"
              onClick={() => setShowPhotoModal(true)}
              className="btn-tactile flex h-[38px] items-center justify-center gap-1.5 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-[12px] font-medium text-[var(--color-text-primary)]"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>View Photo</span>
            </button>
          </div>
        </section>

        {/* Dispatch & Resolution Card (Exact Penpot 346x396 r=28) */}
        <section className="liquid-glass-card mt-4 rounded-[28px] p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-[16px] font-semibold text-[var(--color-text-primary)]">
              Dispatch &amp; Resolution
            </h2>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                isTeamDispatched
                  ? 'bg-[var(--color-success-soft)] text-[var(--color-success)]'
                  : 'bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)]'
              }`}
            >
              {isTeamDispatched ? (
                <>
                  <Lock className="h-3 w-3" />
                  <span>{isResolved ? 'Resolved' : 'Dispatched'}</span>
                </>
              ) : (
                <span>No Team Dispatched</span>
              )}
            </span>
          </div>

          <div className="relative mt-3">
            <select
              value={selectedTeam}
              disabled={isTeamDispatched}
              onChange={(e) => {
                setSelectedTeam(e.target.value);
                setValidationError(null);
              }}
              aria-label="Assign Responder Team"
              className="h-[44px] w-full appearance-none rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] pl-3.5 pr-10 text-[12px] font-medium text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30 disabled:cursor-not-allowed disabled:opacity-65"
            >
              <option value="Tanod Rescue Team Alpha (Boat Ready)">
                Tanod Rescue Team Alpha (Boat Ready)
              </option>
              <option value="Tanod Rescue Team Bravo">Tanod Rescue Team Bravo</option>
              <option value="CDRRMO Rescue 02">CDRRMO Rescue 02</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
          </div>

          <textarea
            rows={3}
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
            aria-label="Official Remark and Closure Notes"
            className="mt-3 w-full resize-none rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] p-3.5 text-[12px] leading-relaxed text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
          />

          {validationError && (
            <div className="mt-3 flex items-start gap-2 rounded-[14px] border border-[#b45309]/40 bg-[var(--color-warning-soft)] p-3 text-[11.5px] font-semibold text-[var(--color-warning-ink)]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          <div className={`mt-4 grid gap-3 ${isTanodPortal ? 'grid-cols-1' : 'grid-cols-2'}`}>
            {!isTanodPortal && (
              <button
                type="button"
                disabled={incident.status !== 'received'}
                onClick={() =>
                  updateIncidentTriage(incident.trackingCode, 'verified', selectedTeam, remark)
                }
                className="btn-tactile flex h-[44px] items-center justify-center rounded-full bg-[var(--color-success-soft)] text-[13px] font-semibold text-[var(--color-success)] disabled:cursor-not-allowed disabled:opacity-55"
              >
                {incident.status === 'received' ? 'Verify' : 'Verified'}
              </button>
            )}
            <button
              type="button"
              disabled={isTeamDispatched}
              onClick={handleDispatchTeam}
              className={`btn-tactile flex h-[44px] items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold transition-colors ${
                isTeamDispatched
                  ? 'cursor-not-allowed border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-[var(--color-text-muted)]'
                  : 'bg-[#1d4ed8] text-white'
              }`}
            >
              {isTeamDispatched && <Lock className="h-3.5 w-3.5" />}
              <span>{isTeamDispatched ? 'Team Dispatched • Locked' : 'Dispatch Team'}</span>
            </button>
          </div>

          <div className="mt-3 grid grid-cols-[1fr_92px] gap-2.5">
            <button
              type="button"
              disabled={isResolved}
              onClick={handleMarkResolved}
              className={`btn-tactile flex h-[44px] items-center justify-center rounded-full text-[13px] font-semibold ${
                isResolved
                  ? 'cursor-not-allowed bg-[var(--color-success-soft)] text-[var(--color-success)]'
                  : !isTeamDispatched
                    ? 'bg-[#0f2d4a]/55 text-white/90 dark:bg-white/40 dark:text-[#0f172a]'
                    : 'bg-[#0f2d4a] text-white dark:bg-white dark:text-[#0f172a]'
              }`}
            >
              {isResolved ? 'Resolved & Closed' : 'Mark Resolved'}
            </button>
            <button
              type="button"
              onClick={() =>
                updateIncidentTriage(incident.trackingCode, 'false', selectedTeam, remark)
              }
              className="btn-tactile flex h-[44px] items-center justify-center rounded-full bg-[var(--color-danger-soft)] text-[12px] font-semibold text-[var(--color-danger-ink)]"
            >
              False
            </button>
          </div>

          <p className="mt-4 text-[11px] leading-snug text-[var(--color-text-muted)]">
            Recent activity:{' '}
            {incidentAudits
              .slice(-3)
              .map((a) => `${a.timestamp} — ${a.summary}`)
              .join(' • ')}
          </p>
        </section>
      </div>

      {/* ====================================================================
          DESKTOP VIEW (>= 1024px) — Exact Penpot 02B 1440x960 Incident Triage
          ==================================================================== */}
      <div className="hidden lg:grid lg:grid-cols-[1fr_460px] lg:gap-6">
        {/* Left Column: PII Card + Collapsible Duplicate Banner + Immutable Audit Trail */}
        <div className="flex flex-col gap-6">
          {/* Reporter PII Card (640x276 r=30) */}
          <section className="liquid-glass-card rounded-[30px] p-8">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-display text-[22px] font-semibold text-[var(--color-text-primary)]">
                {incident.reporterName || 'Walk-In Resident'}
              </h2>
              <span className="text-[12px] font-semibold text-[var(--color-warning-ink)]">
                {priorityLabel} Priority
              </span>
            </div>

            <p className="mt-1.5 text-[13px] text-[var(--color-text-muted)]">
              {incident.householdMembers ?? 5} Household Members • {incident.purok},{' '}
              {incident.landmark}
            </p>

            <p className="mt-2 text-[13px] font-medium text-[#1d4ed8] tabular-nums dark:text-[#60a5fa]">
              {incident.reporterPhone || 'No phone number'} &nbsp;(Visible to staff only •
              Access is recorded for privacy)
            </p>

            <p className="mt-4 text-[13.5px] leading-relaxed text-[var(--color-text-primary)]">
              “{incident.description}”
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <a
                href={`tel:${incident.reporterPhone || '09174829910'}`}
                className="btn-tactile flex h-[40px] items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--color-success-soft)] px-4 text-[12.5px] font-semibold text-[var(--color-success)]"
              >
                <Phone className="h-3.5 w-3.5 shrink-0" />
                <span>Call Resident</span>
              </a>
              <button
                type="button"
                onClick={() => setShowPhotoModal(true)}
                className="btn-tactile flex h-[40px] items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-4 text-[12px] font-medium text-[var(--color-text-primary)]"
              >
                <Camera className="h-3.5 w-3.5 shrink-0" />
                <span>View Photo</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  pushToast({
                    tone: 'info',
                    title: `What residents see for ${incident.trackingCode}`,
                    subtitle: `Status: ${incident.status.toUpperCase()} • ${incident.purok} only — name and phone number are hidden.`,
                  })
                }
                className="btn-tactile ml-auto whitespace-nowrap text-[12px] font-semibold text-[#1d4ed8] hover:underline dark:text-[#60a5fa]"
              >
                Check What Residents See
              </button>
            </div>
          </section>

          {/* Collapsible 50m/60m Duplicate Cluster Banner (640x178 r=30) */}
          <AnimatePresence>
            {incident.duplicateCandidateCode && (
              <m.section
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
                className="liquid-glass-amber overflow-hidden rounded-[30px]"
              >
                <div className="p-8">
                  <div className="flex items-center gap-2 font-display text-[17px] font-semibold text-[var(--color-text-primary)]">
                    <GitMerge className="h-5 w-5 text-[var(--color-warning-ink)]" />
                    <span>
                      Nearby Duplicate Detected ({incident.duplicateDistanceM ?? 35}m apart • 12m
                      ago)
                    </span>
                  </div>
                  <p className="mt-2 text-[13px] leading-relaxed text-[var(--color-text-muted)]">
                    {incident.duplicateCandidateCode} reported{' '}
                    {duplicateChild?.categoryLabel ?? incident.categoryLabel} at{' '}
                    {duplicateChild?.landmark ?? incident.landmark}.
                    Merging combines both reports into one, and both residents can still track their own code.
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      mergeDuplicateIncident(
                        incident.trackingCode,
                        incident.duplicateCandidateCode!,
                      )
                    }
                    className="btn-tactile mt-5 flex h-[40px] items-center justify-center rounded-full bg-[#b45309] px-6 text-[12px] font-semibold text-white hover:bg-[#92400e]"
                  >
                    Merge {incident.duplicateCandidateCode} into This Report
                  </button>
                </div>
              </m.section>
            )}
          </AnimatePresence>

          {/* Immutable RA 10173 Audit Trail Card (640x318 r=30) */}
          <section className="liquid-glass-card flex-1 rounded-[30px] p-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-display text-[17px] font-semibold text-[var(--color-text-primary)]">
                <Lock className="h-4 w-4 text-[var(--color-success)]" />
                <span>Activity History (RA 10173)</span>
              </div>
              <span className="rounded-full bg-[var(--color-surface-pill)] px-3 py-1 text-[11px] font-semibold text-[var(--color-text-muted)]">
                Cannot be edited ({incidentAudits.length})
              </span>
            </div>

            <ul className="mt-5 space-y-3 text-[13px] text-[var(--color-text-muted)]">
              {incidentAudits.map((entry) => (
                <li key={entry.id} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-success)]" />
                  <span>
                    <strong className="font-semibold text-[var(--color-text-primary)] tabular-nums">
                      {entry.timestamp}
                    </strong>{' '}
                    — {entry.summary}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Right Column: Triage & Dispatch Card (460x820 r=32) */}
        <section className="liquid-glass-card flex flex-col justify-between rounded-[32px] p-8">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-[20px] font-semibold text-[var(--color-text-primary)]">
                Triage &amp; Dispatch
              </h2>
              <span className="rounded-full bg-[var(--color-info-soft)] px-3 py-1 text-[11.5px] font-semibold text-[var(--color-info)]">
                {statusText}
              </span>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-4 py-2.5 text-[12px]">
              <span className="font-medium text-[var(--color-text-muted)]">
                Dispatch Status
              </span>
              {isTeamDispatched ? (
                <span className="inline-flex items-center gap-1.5 font-bold text-[var(--color-success)]">
                  <Lock className="h-3.5 w-3.5" />
                  <span>Dispatched: {incident.assignedTeam || selectedTeam}</span>
                </span>
              ) : (
                <span className="font-semibold text-[var(--color-warning-ink)]">
                  No Team Dispatched Yet
                </span>
              )}
            </div>

            <div className="mt-5">
              <label className="text-[12px] font-medium text-[var(--color-text-muted)]">
                Assign Responder Team {isTeamDispatched ? '(Locked after dispatch)' : ''}
              </label>
              <div className="relative mt-2">
                <select
                  value={selectedTeam}
                  disabled={isTeamDispatched}
                  onChange={(e) => {
                    setSelectedTeam(e.target.value);
                    setValidationError(null);
                  }}
                  className="h-[48px] w-full appearance-none rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] pl-4 pr-10 text-[13px] font-medium text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30 disabled:cursor-not-allowed disabled:opacity-65"
                >
                  <option value="Tanod Rescue Team Alpha (Boat Ready)">
                    Tanod Rescue Team Alpha (Boat Ready)
                  </option>
                  <option value="Tanod Rescue Team Bravo">Tanod Rescue Team Bravo</option>
                  <option value="CDRRMO Rescue 02">CDRRMO Rescue 02</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
              </div>
            </div>

            <div className="mt-5">
              <label className="text-[12px] font-medium text-[var(--color-text-muted)]">
                Public Remark / Mandatory Closure Notes
              </label>
              <textarea
                rows={4}
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                className="mt-2 w-full resize-none rounded-[18px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] p-4 text-[13px] leading-relaxed text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
              />
            </div>

            {validationError && (
              <div className="mt-4 flex items-start gap-2 rounded-[14px] border border-[#b45309]/40 bg-[var(--color-warning-soft)] p-3.5 text-[12px] font-semibold text-[var(--color-warning-ink)]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{validationError}</span>
              </div>
            )}

            <div className={`mt-6 grid gap-3.5 ${isTanodPortal ? 'grid-cols-1' : 'grid-cols-2'}`}>
              {!isTanodPortal && (
                <button
                  type="button"
                  disabled={incident.status !== 'received'}
                  onClick={() =>
                    updateIncidentTriage(incident.trackingCode, 'verified', selectedTeam, remark)
                  }
                  className="btn-tactile flex h-[48px] items-center justify-center rounded-full bg-[var(--color-success-soft)] text-[13px] font-semibold text-[var(--color-success)] disabled:cursor-not-allowed disabled:opacity-55"
                >
                  {incident.status === 'received' ? 'Verify Incident' : 'Incident Verified'}
                </button>
              )}
              <button
                type="button"
                disabled={isTeamDispatched}
                onClick={handleDispatchTeam}
                className={`btn-tactile flex h-[48px] items-center justify-center gap-2 rounded-full text-[13px] font-semibold transition-colors ${
                  isTeamDispatched
                    ? 'cursor-not-allowed border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-[var(--color-text-muted)]'
                    : 'bg-[#1d4ed8] text-white hover:bg-[#1e40af]'
                }`}
              >
                {isTeamDispatched && <Lock className="h-4 w-4" />}
                <span>{isTeamDispatched ? 'Team Dispatched • Locked' : 'Dispatch Team'}</span>
              </button>
            </div>

            <button
              type="button"
              disabled={isResolved}
              onClick={handleMarkResolved}
              className={`btn-tactile mt-3.5 flex h-[52px] w-full items-center justify-center rounded-full text-[14px] font-semibold ${
                isResolved
                  ? 'cursor-not-allowed bg-[var(--color-success-soft)] text-[var(--color-success)]'
                  : !isTeamDispatched
                    ? 'bg-[#0f2d4a]/55 text-white/90 hover:bg-[#0f2d4a]/70 dark:bg-white/40 dark:text-[#0f172a]'
                    : 'bg-[#0f2d4a] text-white hover:bg-[#163a5f] dark:bg-white dark:text-[#0f172a]'
              }`}
            >
              {isResolved ? 'Resolved & Closed' : 'Mark Resolved & Close Ticket'}
            </button>

            <button
              type="button"
              onClick={() =>
                updateIncidentTriage(incident.trackingCode, 'false', selectedTeam, remark)
              }
              className="btn-tactile mt-3 flex h-[44px] w-full items-center justify-center gap-1.5 rounded-full bg-[var(--color-danger-soft)] text-[13px] font-semibold text-[var(--color-danger-ink)]"
            >
              <ShieldAlert className="h-4 w-4" />
              <span>Flag as False Report</span>
            </button>
          </div>

          {/* Active Barangay Response Teams Sub-Card (396x240 r=22) */}
          <div className="mt-7 rounded-[22px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-5">
            <h3 className="font-display text-[14px] font-semibold text-[var(--color-text-primary)]">
              Active Barangay Response Teams
            </h3>
            <div className="mt-4 space-y-3.5">
              {RESPONSE_TEAMS.map((team) => {
                const badgeColor =
                  team.availability === 'Available'
                    ? 'text-[var(--color-success)]'
                    : team.availability === 'On Field'
                      ? 'text-[#1d4ed8] dark:text-[#60a5fa]'
                      : 'text-[var(--color-text-muted)]';
                return (
                  <div key={team.id} className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-display text-[13px] font-semibold text-[var(--color-text-primary)]">
                        {team.name}
                      </div>
                      <div className="text-[11.5px] text-[var(--color-text-muted)]">
                        {team.detail}
                      </div>
                    </div>
                    <span className={`text-[11.5px] font-semibold ${badgeColor}`}>
                      {team.availability}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </ResponderShell>
  );
};
