import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useActiveBarangay } from '../../hooks/useActiveBarangay';
import {
  Check,
  CheckCircle2,
  Copy,
  MessageSquareText,
  RotateCcw,
  Send,
  Users,
} from 'lucide-react';
import { useAlertayoStore } from '../../store/useAlertayoStore';
import { BARANGAY_PROFILES, purokShortName } from '../../data/barangays';
import { CITY_OTHER_SMS_PRIORITY, CITY_OTHER_SMS_SUBSCRIBERS } from '../../data/seedData';
import type { AlertLevel, BarangayProfile, Language } from '../../types/domain';

interface SmsBlastCardProps {
  scope: 'barangay' | 'city';
  level: AlertLevel | 'info';
  areaTag: string;
  messageEn: string;
  messageFil: string;
  lang: Language;
  compact?: boolean;
  /** Purok/zone codes the advisory targets (barangay scope). */
  areaCodes?: string[];
  /** Whether this account may send (tanods can only view and copy). */
  canSend?: boolean;
}

const MAX_SMS_CHARS = 160;

type Phase = 'idle' | 'confirm' | 'sending' | 'done';

interface Audience {
  id: string;
  label: string;
  detail: string;
  count: number;
}

function buildSmsText({
  scope,
  level,
  areaTag,
  messageEn,
  messageFil,
  lang,
  barangaySender,
}: Pick<SmsBlastCardProps, 'scope' | 'level' | 'areaTag' | 'messageEn' | 'messageFil' | 'lang'> & {
  barangaySender: string;
}): string {
  const isFil = lang === 'fil';
  const levelTag =
    level === 'red'
      ? isFil
        ? 'RED BABALA'
        : 'RED ALERT'
      : level === 'orange'
        ? isFil
          ? 'ORANGE BABALA'
          : 'ORANGE ALERT'
        : level === 'yellow'
          ? isFil
            ? 'YELLOW BANTAY'
            : 'YELLOW WATCH'
          : level === 'normal'
            ? 'ALL-CLEAR'
            : 'INFO';

  const sender = scope === 'city' ? 'SAN PEDRO CDRRMO' : barangaySender;
  const rawBody = (isFil ? messageFil : messageEn)
    .replace(/\s+/g, ' ')
    .replace(/—|–/g, '-')
    .trim();

  const header = `[ALERTAYO] ${sender} ${levelTag} (${areaTag}): `;
  const remaining = MAX_SMS_CHARS - header.length;

  if (remaining <= 10) {
    return header.slice(0, MAX_SMS_CHARS);
  }

  if (rawBody.length <= remaining) {
    return `${header}${rawBody}`;
  }

  // Trim cleanly at a word boundary so the text fits in one 160-character SMS.
  const slice = rawBody.slice(0, remaining - 3);
  const lastSpace = slice.lastIndexOf(' ');
  const trimmed = lastSpace > remaining * 0.55 ? slice.slice(0, lastSpace) : slice;
  return `${header}${trimmed.replace(/[.,;:\s]+$/, '')}...`;
}

const sumBy = (items: BarangayProfile['puroks'], key: 'smsSubscribers' | 'smsPriority') =>
  items.reduce((n, p) => n + (p[key] ?? 0), 0);

const joinNames = (names: string[]) =>
  names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`;

function buildAudiences(
  scope: 'barangay' | 'city',
  barangay: BarangayProfile,
  areaCodes: string[] | undefined,
  isFil: boolean,
): Audience[] {
  if (scope === 'city') {
    const live = BARANGAY_PROFILES.flatMap((p) => p.puroks);
    const liveCount = sumBy(live, 'smsSubscribers');
    const livePriority = sumBy(live, 'smsPriority');
    return [
      {
        id: 'all',
        label: isFil ? 'Lahat ng 27 barangay' : 'All 27 barangays',
        detail: isFil ? 'Lahat ng nakarehistrong residente' : 'Every registered resident in San Pedro',
        count: liveCount + CITY_OTHER_SMS_SUBSCRIBERS,
      },
      {
        id: 'priority',
        label: isFil ? 'Priority na pamilya (27 brgy)' : 'Priority households (27 brgys)',
        detail: isFil ? 'May senior, PWD o sanggol' : 'Homes with seniors, PWDs or infants',
        count: livePriority + CITY_OTHER_SMS_PRIORITY,
      },
      {
        id: 'live',
        label: joinNames(BARANGAY_PROFILES.map((p) => p.shortLabel)),
        detail: isFil ? 'Mga barangay na naka-ALERTAYO' : 'Barangays already on ALERTAYO',
        count: liveCount,
      },
    ];
  }

  const all = barangay.puroks;
  const selected = areaCodes?.length
    ? all.filter((p) => areaCodes.includes(p.code))
    : all;
  const isPartial = selected.length > 0 && selected.length < all.length;
  const selectedNames = joinNames(selected.map((p) => purokShortName(barangay, p.code)));

  const list: Audience[] = [];
  if (isPartial) {
    list.push({
      id: 'selected',
      label: selectedNames,
      detail: isFil ? 'Mga napiling lugar sa abiso' : 'Areas chosen in this advisory',
      count: sumBy(selected, 'smsSubscribers'),
    });
  }
  list.push({
    id: 'all',
    label: isFil ? `Buong ${barangay.shortLabel}` : `All of ${barangay.shortLabel}`,
    detail: isFil ? 'Lahat ng nakarehistrong residente' : 'Every registered resident',
    count: sumBy(all, 'smsSubscribers'),
  });
  list.push({
    id: 'priority',
    label: isFil
      ? `Priority na pamilya${isPartial ? ` (${selectedNames})` : ''}`
      : `Priority households${isPartial ? ` (${selectedNames})` : ''}`,
    detail: isFil ? 'May senior, PWD o sanggol' : 'Homes with seniors, PWDs or infants',
    count: sumBy(isPartial ? selected : all, 'smsPriority'),
  });
  return list;
}

export const SmsBlastCard: React.FC<SmsBlastCardProps> = ({
  scope,
  level,
  areaTag,
  messageEn,
  messageFil,
  lang,
  compact = false,
  areaCodes,
  canSend = true,
}) => {
  const pushToast = useAlertayoStore((s) => s.pushToast);
  const recordSmsBlast = useAlertayoStore((s) => s.recordSmsBlast);
  const resendSmsBlastFailed = useAlertayoStore((s) => s.resendSmsBlastFailed);
  const smsBlasts = useAlertayoStore((s) => s.smsBlasts);
  const barangay = useActiveBarangay();
  const [copied, setCopied] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [progress, setProgress] = useState(0);
  const [lastBlastId, setLastBlastId] = useState<string | null>(null);
  const [audienceId, setAudienceId] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const isFil = lang === 'fil';

  useEffect(
    () => () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    },
    [],
  );

  const smsText = useMemo(
    () =>
      buildSmsText({
        scope,
        level,
        areaTag,
        messageEn,
        messageFil,
        lang,
        barangaySender: barangay.smsSender,
      }),
    [scope, level, areaTag, messageEn, messageFil, lang, barangay.smsSender],
  );
  const hasMessage = (isFil ? messageFil : messageEn).trim().length > 0;
  const charCount = smsText.length;

  const audiences = useMemo(
    () => buildAudiences(scope, barangay, areaCodes, isFil),
    [scope, barangay, areaCodes, isFil],
  );
  const audience = audiences.find((a) => a.id === audienceId) ?? audiences[0];

  const history = smsBlasts
    .filter((b) => (scope === 'city' ? b.scope === 'city' : b.barangayId === barangay.id))
    .slice(0, compact ? 2 : 3);
  const lastBlast = lastBlastId ? smsBlasts.find((b) => b.id === lastBlastId) : undefined;

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(smsText);
      } else {
        const el = document.createElement('textarea');
        el.value = smsText;
        el.setAttribute('readonly', '');
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopied(true);
      pushToast({
        title: isFil ? 'Nakopya ang SMS' : 'SMS Text Copied',
        subtitle: isFil
          ? 'Puwede itong i-text mula sa telepono ng barangay.'
          : 'You can text it from the barangay phone if sending is down.',
        tone: 'success',
      });
      setTimeout(() => setCopied(false), 2400);
    } catch {
      pushToast({
        title: isFil ? 'Hindi nakopya awtomatiko' : 'Could not auto-copy',
        subtitle: isFil
          ? 'Piliin at kopyahin ang mensahe sa kahon.'
          : 'Please select and copy the SMS text manually.',
        tone: 'warning',
      });
    }
  };

  const startSending = () => {
    const target = audience.count;
    const failed = Math.max(1, Math.round(target * 0.0065));
    const duration = Math.min(3200, 1400 + target / 8);
    const started = performance.now();
    setProgress(0);
    setPhase('sending');
    timerRef.current = window.setInterval(() => {
      const t = Math.min(1, (performance.now() - started) / duration);
      setProgress(Math.round(target * t));
      if (t >= 1) {
        if (timerRef.current) window.clearInterval(timerRef.current);
        timerRef.current = null;
        const blast = recordSmsBlast({
          scope,
          audienceLabel: audience.label,
          recipients: target,
          delivered: target - failed,
          failed,
          text: smsText,
        });
        setLastBlastId(blast.id);
        setPhase('done');
        pushToast({
          tone: 'success',
          title: isFil ? 'Naipadala ang SMS Alert' : 'SMS Alert Sent',
          subtitle: `${(target - failed).toLocaleString()} of ${target.toLocaleString()} ${
            isFil ? 'natanggap' : 'delivered'
          } • ${audience.label}`,
        });
      }
    }, 80);
  };

  const pct = audience.count ? Math.round((progress / audience.count) * 100) : 0;

  return (
    <div
      className={`rounded-[20px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] ${
        compact ? 'p-3.5' : 'p-4'
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <MessageSquareText className="h-3.5 w-3.5 shrink-0 text-[#1d4ed8] dark:text-[#60a5fa]" />
          <span className="font-display text-[12.5px] font-semibold text-[var(--color-text-primary)]">
            {isFil ? 'SMS Alert sa mga Residente' : 'SMS Alert to Residents'}
          </span>
        </div>
        <span className="rounded-full bg-[var(--color-success-soft)] px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--color-success)] tabular-nums">
          {charCount} / {MAX_SMS_CHARS} • 1 SMS
        </span>
      </div>

      {/* Message preview */}
      <p className="mt-2 rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] px-3 py-2.5 font-mono text-[11px] leading-relaxed text-[var(--color-text-primary)] break-words">
        {smsText}
      </p>

      {/* Recipients */}
      {phase === 'idle' && (
        <div className="mt-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--color-text-muted)]">
            <Users className="h-3.5 w-3.5" />
            <span>{isFil ? 'Ipadala kay:' : 'Send to:'}</span>
          </div>
          <div className="mt-1.5 grid gap-1.5" role="radiogroup" aria-label={isFil ? 'Mga padadalhan' : 'Recipients'}>
            {audiences.map((a) => {
              const active = a.id === audience.id;
              return (
                <button
                  key={a.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={!canSend}
                  onClick={() => setAudienceId(a.id)}
                  className={`btn-tactile flex items-center justify-between gap-3 rounded-[12px] border px-3 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                    active
                      ? 'border-[#1d4ed8]/50 bg-[var(--color-info-soft)]'
                      : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] hover:border-[#1d4ed8]/30'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${
                        active ? 'border-[#1d4ed8] dark:border-[#60a5fa]' : 'border-[var(--color-border-strong,#94a3b8)]'
                      }`}
                    >
                      {active && <span className="h-1.5 w-1.5 rounded-full bg-[#1d4ed8] dark:bg-[#60a5fa]" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[11.5px] font-semibold text-[var(--color-text-primary)]">
                        {a.label}
                      </span>
                      <span className="block truncate text-[10.5px] text-[var(--color-text-muted)]">
                        {a.detail}
                      </span>
                    </span>
                  </span>
                  <span className="shrink-0 text-[11px] font-semibold text-[var(--color-text-primary)] tabular-nums">
                    {a.count.toLocaleString()}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Confirm step */}
      {phase === 'confirm' && (
        <div className="mt-3 rounded-[14px] border border-[#d97706]/35 bg-[var(--color-warning-soft)] p-3">
          <p className="text-[12px] font-semibold text-[var(--color-text-primary)]">
            {isFil
              ? `Ipadala ang SMS sa ${audience.count.toLocaleString()} residente (${audience.label})?`
              : `Send this SMS to ${audience.count.toLocaleString()} residents (${audience.label})?`}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--color-text-muted)]">
            {isFil
              ? 'Hindi na mababawi ang text kapag naipadala na.'
              : "Texts can't be recalled once sent."}
          </p>
          <div className="mt-2.5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPhase('idle')}
              className="btn-tactile h-[32px] rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] px-3.5 text-[11px] font-semibold text-[var(--color-text-primary)]"
            >
              {isFil ? 'Kanselahin' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={startSending}
              className="btn-tactile inline-flex h-[32px] items-center gap-1.5 rounded-full bg-[#b91c1c] px-3.5 text-[11px] font-semibold text-white"
            >
              <Send className="h-3.5 w-3.5" />
              {isFil ? 'Ipadala Ngayon' : 'Send Now'}
            </button>
          </div>
        </div>
      )}

      {/* Sending progress */}
      {phase === 'sending' && (
        <div className="mt-3 rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-3" aria-live="polite">
          <div className="flex items-center justify-between text-[11.5px] font-semibold text-[var(--color-text-primary)]">
            <span>{isFil ? 'Ipinapadala…' : 'Sending…'}</span>
            <span className="tabular-nums">
              {progress.toLocaleString()} / {audience.count.toLocaleString()}
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--color-surface-pill)]">
            <div
              className="h-full rounded-full bg-[#1d4ed8] transition-[width] duration-75 dark:bg-[#60a5fa]"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="mt-1.5 text-[10.5px] text-[var(--color-text-muted)]">{audience.label}</p>
        </div>
      )}

      {/* Delivery report */}
      {phase === 'done' && lastBlast && (
        <div className="mt-3 rounded-[14px] border border-[var(--color-success)]/30 bg-[var(--color-success-soft)] p-3">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--color-success)]">
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {isFil ? 'Naipadala' : 'Sent'} {lastBlast.sentAt} • {lastBlast.audienceLabel}
            </span>
          </div>
          <div className="mt-1.5 text-[11.5px] text-[var(--color-text-primary)] tabular-nums">
            {lastBlast.delivered.toLocaleString()} {isFil ? 'natanggap' : 'delivered'}
            {lastBlast.failed > 0 && (
              <span className="text-[var(--color-text-muted)]">
                {' '}
                • {lastBlast.failed} {isFil ? 'hindi naipadala (patay o walang signal)' : 'failed (phone off or no signal)'}
              </span>
            )}
          </div>
          <div className="mt-2.5 flex flex-wrap justify-end gap-2">
            {lastBlast.failed > 0 && (
              <button
                type="button"
                onClick={() => resendSmsBlastFailed(lastBlast.id)}
                className="btn-tactile inline-flex h-[30px] items-center gap-1.5 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] px-3 text-[11px] font-semibold text-[var(--color-text-primary)]"
              >
                <RotateCcw className="h-3 w-3" />
                {isFil ? `Ipadala ulit sa ${lastBlast.failed}` : `Resend to ${lastBlast.failed} failed`}
              </button>
            )}
            <button
              type="button"
              onClick={() => setPhase('idle')}
              className="btn-tactile h-[30px] rounded-full bg-[#0f2d4a] px-3.5 text-[11px] font-semibold text-white dark:bg-white dark:text-[#0f172a]"
            >
              {isFil ? 'Tapos' : 'Done'}
            </button>
          </div>
        </div>
      )}

      {/* Actions */}
      {phase === 'idle' && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="btn-tactile inline-flex h-[34px] items-center gap-1.5 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] px-3.5 text-[11px] font-semibold text-[var(--color-text-primary)]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[var(--color-success)]" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? (isFil ? 'Nakopya!' : 'Copied!') : isFil ? 'Kopyahin' : 'Copy Text'}</span>
          </button>
          {canSend ? (
            <button
              type="button"
              disabled={!hasMessage}
              onClick={() => setPhase('confirm')}
              className="btn-tactile inline-flex h-[34px] items-center gap-1.5 rounded-full bg-[#0f2d4a] px-4 text-[11.5px] font-semibold text-white hover:bg-[#163a5f] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-[#0f172a]"
            >
              <Send className="h-3.5 w-3.5" />
              <span>
                {isFil
                  ? `Ipadala sa ${audience.count.toLocaleString()}`
                  : `Send to ${audience.count.toLocaleString()} residents`}
              </span>
            </button>
          ) : (
            <span className="text-[10.5px] text-[var(--color-text-muted)]">
              {isFil ? 'Ang BDRRMC admin lang ang puwedeng magpadala.' : 'Only the BDRRMC admin can send SMS alerts.'}
            </span>
          )}
        </div>
      )}

      {/* Recent SMS alerts */}
      {history.length > 0 && (
        <div className="mt-3 border-t border-[var(--color-border-subtle)] pt-2.5">
          <div className="text-[10.5px] font-bold tracking-wide text-[var(--color-text-muted)] uppercase">
            {isFil ? 'Mga Naunang SMS' : 'Recent SMS Alerts'}
          </div>
          <ul className="mt-1.5 space-y-1">
            {history.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-2 text-[11px]">
                <span className="min-w-0 truncate text-[var(--color-text-primary)]">
                  <span className="font-semibold tabular-nums">{b.sentAt}</span> • {b.audienceLabel}
                </span>
                <span className="shrink-0 text-[var(--color-text-muted)] tabular-nums">
                  {b.delivered.toLocaleString()} / {b.recipients.toLocaleString()} {isFil ? 'natanggap' : 'delivered'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-2.5 text-[10px] leading-snug text-[var(--color-text-muted)]">
        {isFil
          ? 'Ipinapadala sa mga residenteng nag-register ng numero, kahit keypad phone. Kung may aberya, gamitin ang Kopyahin at i-text mula sa telepono ng barangay.'
          : 'Goes to residents who registered their number, including keypad phones. If sending is down, use Copy Text and send from the barangay phone.'}
      </p>
    </div>
  );
};
