import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, m } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  GitMerge,
  Lock,
  Phone,
  Send,
  ShieldAlert,
  X,
} from 'lucide-react';
import { ResponderShell } from '../../components/layout/ResponderShell';
import { RESPONSE_TEAMS } from '../../data/seedData';
import { getIncidentSpotlight } from '../../utils/incidentSpotlight';
import { useAlertayoStore } from '../../store/useAlertayoStore';
import type { ResponseTeam } from '../../types/domain';

/** Dispatchable teams. `value` is the label saved on the incident. */
const TEAM_OPTIONS: { value: string; team: ResponseTeam | undefined }[] = [
  { value: 'Tanod Rescue Team Alpha (Boat Ready)', team: RESPONSE_TEAMS.find((t) => t.id === 'team-alpha') },
  { value: 'Tanod Rescue Team Bravo', team: RESPONSE_TEAMS.find((t) => t.id === 'team-bravo') },
  { value: 'CDRRMO Rescue 02', team: RESPONSE_TEAMS.find((t) => t.id === 'team-cdrrmo-02') },
];
const DEFAULT_TEAM =
  TEAM_OPTIONS.find((o) => o.team?.availability === 'Available')?.value ?? TEAM_OPTIONS[0].value;

type Stage = 'verify' | 'dispatch' | 'resolve' | 'closed';

export const IncidentTriagePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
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
  const portalPrefix = location.pathname.startsWith('/bdrrmc') ? '/bdrrmc' : '/barangay';
  const queuePath = `${portalPrefix}/dashboard`;
  const queueLabel = isFil ? 'Bumalik sa Mga Ulat' : 'Back to Incident Queue';

  const focusCode = getIncidentSpotlight(incidents).focus?.trackingCode ?? '';
  const targetCode = (id || focusCode).toUpperCase();
  const incident =
    incidents.find((i) => i.trackingCode.toUpperCase() === targetCode) ??
    incidents.find((i) => i.trackingCode === focusCode) ??
    incidents[0];
  const duplicateChild = incidents.find(
    (i) => i.trackingCode === incident.duplicateCandidateCode,
  );

  const initialTeam = (code?: string) =>
    code && TEAM_OPTIONS.some((o) => o.value === code) ? code : DEFAULT_TEAM;

  const [selectedTeam, setSelectedTeam] = useState(initialTeam(incident.assignedTeam));
  const [remark, setRemark] = useState(incident.officialRemark);
  const [noteOpen, setNoteOpen] = useState(false);
  /* Closing note starts empty so staff write what actually happened. */
  const [closingNote, setClosingNote] = useState('');
  const [confirmFalse, setConfirmFalse] = useState(false);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const isTeamDispatched =
    incident.status === 'dispatched' || incident.status === 'resolved';
  const isResolved = incident.status === 'resolved';

  /* One clear next step per status. Tanod can't verify, so they go straight to dispatch. */
  const stage: Stage = isResolved
    ? 'closed'
    : incident.status === 'dispatched'
      ? 'resolve'
      : incident.status === 'verified' || isTanodPortal
        ? 'dispatch'
        : 'verify';

  useEffect(() => {
    setSelectedTeam(initialTeam(incident.assignedTeam));
    setRemark(incident.officialRemark);
    setValidationError(null);
    setConfirmFalse(false);
    setNoteOpen(false);
    setClosingNote('');
    logPiiAccess(incident.trackingCode);
  }, [incident.trackingCode, incident.assignedTeam, incident.officialRemark, logPiiAccess]);

  const handleVerify = () => {
    setValidationError(null);
    updateIncidentTriage(incident.trackingCode, 'verified', selectedTeam, remark);
  };

  const handleDispatchTeam = () => {
    if (isTeamDispatched) return;
    if (!selectedTeam.trim()) {
      setValidationError(
        isFil
          ? 'Pumili muna ng response team bago mag-dispatch.'
          : 'Please select a response team before dispatching.',
      );
      return;
    }
    setValidationError(null);
    updateIncidentTriage(incident.trackingCode, 'dispatched', selectedTeam, remark);
  };

  const handleMarkResolved = () => {
    if (!closingNote.trim()) {
      setValidationError(
        isFil
          ? 'Magsulat ng maikling tala kung ano ang nangyari bago isara.'
          : 'Write a short closing note before closing this ticket.',
      );
      return;
    }
    setValidationError(null);
    updateIncidentTriage(
      incident.trackingCode,
      'resolved',
      incident.assignedTeam || selectedTeam,
      closingNote.trim(),
    );
  };

  const handleFlagFalse = () => {
    setConfirmFalse(false);
    updateIncidentTriage(incident.trackingCode, 'false', selectedTeam, remark);
  };

  /* Next open report, so staff can keep working without going back to the queue. */
  const nextOpen = incidents.find(
    (i) =>
      i.trackingCode !== incident.trackingCode &&
      !i.mergedIntoCode &&
      !i.isFalseReport &&
      i.status === 'received',
  ) ??
    incidents.find(
      (i) =>
        i.trackingCode !== incident.trackingCode &&
        !i.mergedIntoCode &&
        !i.isFalseReport &&
        i.status !== 'resolved',
    );

  const incidentAudits = auditLogs.filter(
    (a) => a.targetCode === incident.trackingCode,
  );

  const statusText = incident.isFalseReport
    ? 'False Report'
    : incident.status === 'received'
      ? 'Unverified'
      : incident.status === 'verified'
        ? 'Verified'
        : incident.status === 'dispatched'
          ? 'Dispatched'
          : 'Resolved';

  const statusPillClass = incident.isFalseReport
    ? 'bg-[var(--color-danger-soft)] text-[var(--color-danger-ink)]'
    : incident.status === 'received'
      ? 'bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)]'
      : incident.status === 'resolved'
        ? 'bg-[var(--color-success-soft)] text-[var(--color-success)]'
        : 'bg-[var(--color-info-soft)] text-[var(--color-info)]';

  const priorityLabel =
    incident.priorityFlags.length > 0
      ? incident.priorityFlags
          .map((f) =>
            f === 'senior' ? 'Senior' : f === 'infant' ? 'Infant' : f.toUpperCase(),
          )
          .join(' + ')
      : 'Standard Priority';

  /* ------------------------------------------------------------------
     Triage panel — shared by mobile and desktop.
     Shows progress, then ONLY the action that fits the current status.
     ------------------------------------------------------------------ */
  const steps = [
    { key: 'received', label: isFil ? 'Natanggap' : 'Reported' },
    { key: 'verified', label: isFil ? 'Nasuri' : 'Verified' },
    { key: 'dispatched', label: isFil ? 'Naipadala' : 'Dispatched' },
    { key: 'resolved', label: isFil ? 'Sarado' : 'Resolved' },
  ] as const;
  const currentStepIdx = steps.findIndex((s) => s.key === incident.status);

  const renderTriagePanel = (compact: boolean) => {
    const h = compact ? 'h-[46px]' : 'h-[50px]';
    const textSize = compact ? 'text-[12px]' : 'text-[13px]';

    const stepper = (
      <ol className="mt-4 grid grid-cols-4 gap-1.5" aria-label="Incident progress">
        {steps.map((step, idx) => {
          const done = idx < currentStepIdx || (idx === currentStepIdx && isResolved);
          const current = idx === currentStepIdx && !isResolved;
          return (
            <li key={step.key} className="flex flex-col gap-1.5">
              <span
                className={`h-[5px] rounded-full ${
                  done
                    ? 'bg-[#15803d]'
                    : current
                      ? 'bg-[#1d4ed8]'
                      : 'bg-[#e2e8f0] dark:bg-white/10'
                }`}
              />
              <span
                className={`flex items-center gap-1 text-[10.5px] font-semibold ${
                  done
                    ? 'text-[var(--color-success)]'
                    : current
                      ? 'text-[var(--color-text-primary)]'
                      : 'text-[var(--color-text-muted)]'
                }`}
                aria-current={current ? 'step' : undefined}
              >
                {done && <Check className="h-3 w-3" strokeWidth={3} />}
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>
    );

    const errorBox = validationError && (
      <div className="mt-3 flex items-start gap-2 rounded-[14px] border border-[#b45309]/40 bg-[var(--color-warning-soft)] p-3 text-[12px] font-semibold text-[var(--color-warning-ink)]">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{validationError}</span>
      </div>
    );

    /* Optional public note — tucked away until needed during verify/dispatch. */
    const optionalNote = (
      <div className="mt-4 rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)]">
        <button
          type="button"
          onClick={() => setNoteOpen((o) => !o)}
          aria-expanded={noteOpen}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
        >
          <span className="min-w-0">
            <span className="block text-[12px] font-semibold text-[var(--color-text-primary)]">
              {isFil ? 'Tala para sa residente' : 'Note shown to resident'}
              <span className="ml-1.5 font-normal text-[var(--color-text-muted)]">
                {isFil ? '(opsyonal)' : '(optional)'}
              </span>
            </span>
            {!noteOpen && (
              <span className="mt-0.5 block truncate text-[11.5px] text-[var(--color-text-muted)]">
                {remark.trim() || (isFil ? 'Walang tala' : 'No note yet')}
              </span>
            )}
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[var(--color-text-muted)] transition-transform ${
              noteOpen ? 'rotate-180' : ''
            }`}
          />
        </button>
        {noteOpen && (
          <div className="px-4 pb-4">
            <textarea
              rows={3}
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              aria-label="Note shown to resident"
              className="w-full resize-none rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] p-3 text-[12.5px] leading-relaxed text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
            />
            <p className="mt-1 text-[10.5px] text-[var(--color-text-muted)]">
              {isFil
                ? 'Makikita ito ng residente sa kanilang tracking page. Huwag isama ang pangalan o numero.'
                : "Residents see this on their tracking page. Don't include names or phone numbers."}
            </p>
          </div>
        )}
      </div>
    );

    let body: React.ReactNode = null;

    if (stage === 'verify') {
      body = (
        <>
          <h3 className="mt-6 font-display text-[15px] font-semibold text-[var(--color-text-primary)]">
            {isFil ? 'Hakbang 1: Suriin ang ulat' : 'Step 1: Verify the report'}
          </h3>
          <p className="mt-1 text-[12px] leading-relaxed text-[var(--color-text-muted)]">
            {isFil
              ? 'Tawagan ang residente o tingnan ang litrato. Kapag totoo, i-verify para makapagpadala ng team.'
              : 'Call the resident or check the photo. Once you confirm it is real, verify it so you can send a team.'}
          </p>
          {optionalNote}
          {errorBox}
          <button
            type="button"
            onClick={handleVerify}
            className={`btn-tactile mt-5 flex ${h} w-full items-center justify-center gap-2 rounded-full bg-[#15803d] ${textSize} font-semibold text-white hover:bg-[#166534]`}
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{isFil ? 'I-verify ang Ulat' : 'Verify Report'}</span>
          </button>
        </>
      );
    } else if (stage === 'dispatch') {
      const pickedName =
        TEAM_OPTIONS.find((o) => o.value === selectedTeam)?.team?.name ?? selectedTeam;
      body = (
        <>
          <h3 className="mt-6 font-display text-[15px] font-semibold text-[var(--color-text-primary)]">
            {isTanodPortal
              ? isFil
                ? 'Magpadala ng team'
                : 'Send a response team'
              : isFil
                ? 'Hakbang 2: Magpadala ng team'
                : 'Step 2: Send a response team'}
          </h3>
          <div role="radiogroup" aria-label="Response team" className="mt-3 space-y-2">
            {TEAM_OPTIONS.map((opt) => {
              const selected = opt.value === selectedTeam;
              const availability = opt.team?.availability;
              const availColor =
                availability === 'Available'
                  ? 'text-[var(--color-success)]'
                  : availability === 'On Field'
                    ? 'text-[#1d4ed8] dark:text-[#60a5fa]'
                    : 'text-[var(--color-text-muted)]';
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    setSelectedTeam(opt.value);
                    setValidationError(null);
                  }}
                  className={`btn-tactile flex w-full items-center gap-3 rounded-[16px] border px-3.5 py-3 text-left transition-colors ${
                    selected
                      ? 'border-[#1d4ed8] bg-[var(--color-info-soft)] ring-1 ring-[#1d4ed8]/40'
                      : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] hover:border-[#1d4ed8]/40'
                  }`}
                >
                  <span
                    className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-2 ${
                      selected ? 'border-[#1d4ed8] bg-[#1d4ed8]' : 'border-[var(--color-border-subtle)]'
                    }`}
                  >
                    {selected && <span className="h-[6px] w-[6px] rounded-full bg-white" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-[13px] font-semibold text-[var(--color-text-primary)]">
                      {opt.team?.name ?? opt.value}
                    </span>
                    <span className="block truncate text-[11px] text-[var(--color-text-muted)]">
                      {opt.team?.detail}
                    </span>
                  </span>
                  {availability && (
                    <span className={`shrink-0 text-[11px] font-semibold ${availColor}`}>
                      {availability}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {optionalNote}
          {errorBox}
          <button
            type="button"
            onClick={handleDispatchTeam}
            className={`btn-tactile mt-5 flex ${h} w-full items-center justify-center gap-2 rounded-full bg-[#1d4ed8] px-4 ${textSize} font-semibold text-white hover:bg-[#1e40af]`}
          >
            <Send className="h-4 w-4 shrink-0" />
            <span className="truncate">
              {isFil ? `Ipadala ang ${pickedName}` : `Dispatch ${pickedName}`}
            </span>
          </button>
        </>
      );
    } else if (stage === 'resolve') {
      body = (
        <>
          <div className="mt-6 flex items-center gap-3 rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-4 py-3">
            <Lock className="h-4 w-4 shrink-0 text-[var(--color-success)]" />
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-[var(--color-text-muted)]">
                {isFil ? 'Papunta na' : 'On the way'}
              </div>
              <div className="truncate font-display text-[13px] font-semibold text-[var(--color-text-primary)]">
                {incident.assignedTeam || selectedTeam}
              </div>
            </div>
          </div>
          <h3 className="mt-5 font-display text-[15px] font-semibold text-[var(--color-text-primary)]">
            {isFil ? 'Isara kapag tapos na' : 'Close when the team is done'}
          </h3>
          <label className="mt-2 block text-[12px] font-medium text-[var(--color-text-muted)]">
            {isFil
              ? 'Tala sa pagsasara (makikita ng residente)'
              : 'Closing note (shown to resident)'}
          </label>
          <textarea
            rows={compact ? 3 : 4}
            value={closingNote}
            onChange={(e) => {
              setClosingNote(e.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder={
              isFil
                ? 'hal. Nailikas ang 5 miyembro ng pamilya papuntang Cuyab ES.'
                : 'e.g. 5 household members evacuated to Cuyab ES.'
            }
            aria-label="Closing note"
            className="mt-2 w-full resize-none rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] p-3.5 text-[12.5px] leading-relaxed text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
          />
          {errorBox}
          <button
            type="button"
            onClick={handleMarkResolved}
            className={`btn-tactile mt-4 flex ${h} w-full items-center justify-center gap-2 rounded-full bg-[#0f2d4a] ${textSize} font-semibold text-white hover:bg-[#163a5f] dark:bg-white dark:text-[#0f172a]`}
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{isFil ? 'Markahang Nalutas at Isara' : 'Mark Resolved & Close'}</span>
          </button>
        </>
      );
    } else {
      body = (
        <>
          <div
            className={`mt-6 rounded-[16px] border p-4 ${
              incident.isFalseReport
                ? 'border-[#b91c1c]/30 bg-[var(--color-danger-soft)]'
                : 'border-[#15803d]/30 bg-[var(--color-success-soft)]'
            }`}
          >
            <div
              className={`flex items-center gap-2 font-display text-[14px] font-semibold ${
                incident.isFalseReport
                  ? 'text-[var(--color-danger-ink)]'
                  : 'text-[var(--color-success)]'
              }`}
            >
              {incident.isFalseReport ? (
                <ShieldAlert className="h-4 w-4" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              <span>
                {incident.isFalseReport
                  ? isFil
                    ? 'Minarkahang maling ulat'
                    : 'Closed as a false report'
                  : isFil
                    ? 'Nalutas at sarado na'
                    : 'Resolved and closed'}
              </span>
            </div>
            {incident.assignedTeam && !incident.isFalseReport && (
              <p className="mt-1.5 text-[12px] text-[var(--color-text-muted)]">
                {isFil ? 'Team: ' : 'Team: '}
                {incident.assignedTeam}
              </p>
            )}
            {incident.officialRemark && (
              <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--color-text-primary)]">
                “{incident.officialRemark}”
              </p>
            )}
          </div>
          {nextOpen ? (
            <button
              type="button"
              onClick={() => navigate(`${portalPrefix}/incidents/${nextOpen.trackingCode}`)}
              className={`btn-tactile mt-4 flex ${h} w-full items-center justify-center gap-2 rounded-full bg-[#0f2d4a] ${textSize} font-semibold text-white hover:bg-[#163a5f] dark:bg-white dark:text-[#0f172a]`}
            >
              <span>
                {isFil ? 'Susunod na ulat' : 'Next open report'} ({nextOpen.trackingCode})
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <Link
              to={queuePath}
              className={`btn-tactile mt-4 flex ${h} w-full items-center justify-center rounded-full bg-[#0f2d4a] ${textSize} font-semibold text-white dark:bg-white dark:text-[#0f172a]`}
            >
              {queueLabel}
            </Link>
          )}
        </>
      );
    }

    /* Destructive action: low emphasis, and asks before it closes the ticket. */
    const falseReportControl = stage !== 'closed' && (
      <div className="mt-5 border-t border-[var(--color-border-subtle)] pt-4">
        {confirmFalse ? (
          <div className="rounded-[16px] border border-[#b91c1c]/30 bg-[var(--color-danger-soft)] p-3.5">
            <p className="text-[12px] font-semibold text-[var(--color-danger-ink)]">
              {isFil
                ? `Isara ang ${incident.trackingCode} bilang maling ulat?`
                : `Close ${incident.trackingCode} as a false report?`}
            </p>
            <p className="mt-0.5 text-[11.5px] text-[var(--color-text-muted)]">
              {isFil
                ? 'Isasara ang ticket at itatala sa Activity Log.'
                : 'This closes the ticket and is saved in the Activity Log.'}
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmFalse(false)}
                className="btn-tactile h-[36px] flex-1 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] text-[12px] font-semibold text-[var(--color-text-primary)]"
              >
                {isFil ? 'Huwag' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleFlagFalse}
                className="btn-tactile h-[36px] flex-1 rounded-full bg-[#b91c1c] text-[12px] font-semibold text-white hover:bg-[#991b1b]"
              >
                {isFil ? 'Oo, maling ulat' : 'Yes, flag as false'}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmFalse(true)}
            className="btn-tactile mx-auto flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold text-[var(--color-danger-ink)] hover:bg-[var(--color-danger-soft)]"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>{isFil ? 'Hindi totoo? Markahang maling ulat' : 'Not real? Flag as false report'}</span>
          </button>
        )}
      </div>
    );

    return (
      <section
        className={`liquid-glass-card ${compact ? 'mt-4 rounded-[28px] p-5' : 'self-start rounded-[32px] p-8'}`}
      >
        <div className="flex items-center justify-between gap-2">
          <h2
            className={`font-display font-semibold text-[var(--color-text-primary)] ${
              compact ? 'text-[16px]' : 'text-[20px]'
            }`}
          >
            {isFil ? 'Aksyon' : 'Triage & Dispatch'}
          </h2>
          <span className={`rounded-full px-3 py-1 text-[11.5px] font-semibold ${statusPillClass}`}>
            {statusText}
          </span>
        </div>
        {stepper}
        {body}
        {falseReportControl}
      </section>
    );
  };

  return (
    <ResponderShell
      title={`${isFil ? 'Ulat' : 'Incident'} ${incident.trackingCode}`}
      backTo={{ to: queuePath, label: isFil ? 'Mga Ulat' : 'Incident Queue' }}
    >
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
          MOBILE VIEW (< 1024px)
          ==================================================================== */}
      <div className="lg:hidden">
        <div className="mt-4 px-0.5">
          <Link
            to={queuePath}
            className="inline-flex items-center gap-1 text-[12px] font-semibold text-white/85"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>{isFil ? 'Mga Ulat' : 'Incident Queue'}</span>
          </Link>
          <h1 className="mt-1 font-display tabular-nums text-[24px] font-semibold text-white">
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

        {renderTriagePanel(true)}

        {incidentAudits.length > 0 && (
          <p className="mt-3 px-1 text-[11px] leading-snug text-white/80">
            {isFil ? 'Huling aktibidad: ' : 'Recent activity: '}
            {incidentAudits
              .slice(-3)
              .map((a) => `${a.timestamp} — ${a.summary}`)
              .join(' • ')}
          </p>
        )}
      </div>

      {/* ====================================================================
          DESKTOP VIEW (>= 1024px)
          ==================================================================== */}
      <div className="hidden lg:grid lg:grid-cols-[1fr_440px] lg:items-start lg:gap-6">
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
        {renderTriagePanel(false)}
      </div>
    </ResponderShell>
  );
};
