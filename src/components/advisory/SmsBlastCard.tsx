import React, { useMemo, useState } from 'react';
import { useActiveBarangay } from '../../hooks/useActiveBarangay';
import { Check, Copy, MessageSquareText } from 'lucide-react';
import { useAlertayoStore } from '../../store/useAlertayoStore';
import type { AlertLevel, Language } from '../../types/domain';

interface SmsBlastCardProps {
  scope: 'barangay' | 'city';
  level: AlertLevel | 'info';
  areaTag: string;
  messageEn: string;
  messageFil: string;
  lang: Language;
  compact?: boolean;
}

const MAX_SMS_CHARS = 160;

function buildSmsText({
  scope,
  level,
  areaTag,
  messageEn,
  messageFil,
  lang,
  barangaySender,
}: Omit<SmsBlastCardProps, 'compact'> & { barangaySender: string }): string {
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

  // Trim cleanly at word boundary to guarantee <= 160 GSM characters (1 SMS segment)
  const slice = rawBody.slice(0, remaining - 3);
  const lastSpace = slice.lastIndexOf(' ');
  const trimmed = lastSpace > remaining * 0.55 ? slice.slice(0, lastSpace) : slice;
  return `${header}${trimmed.replace(/[.,;:\s]+$/, '')}...`;
}

export const SmsBlastCard: React.FC<SmsBlastCardProps> = ({
  scope,
  level,
  areaTag,
  messageEn,
  messageFil,
  lang,
  compact = false,
}) => {
  const pushToast = useAlertayoStore((s) => s.pushToast);
  const [copied, setCopied] = useState(false);
  const isFil = lang === 'fil';
  const barangaySender = useActiveBarangay().smsSender;

  const smsText = useMemo(
    () => buildSmsText({ scope, level, areaTag, messageEn, messageFil, lang, barangaySender }),
    [scope, level, areaTag, messageEn, messageFil, lang, barangaySender],
  );

  const charCount = smsText.length;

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
          ? `${charCount}/160 letra (1 SMS) • Handa nang i-paste sa keypad/LGU SMS blast.`
          : `${charCount}/160 chars (1 SMS segment) • Ready to send to keypad phones.`,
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

  return (
    <div
      className={`rounded-[20px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] ${
        compact ? 'p-3.5' : 'p-4'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <MessageSquareText className="h-3.5 w-3.5 shrink-0 text-[#1d4ed8] dark:text-[#60a5fa]" />
          <span className="font-display text-[12px] font-semibold text-[var(--color-text-primary)]">
            {isFil ? '160-Character na SMS (para sa keypad phone)' : '160-Character SMS Text (for phones without internet)'}
          </span>
        </div>
        <span className="rounded-full bg-[var(--color-success-soft)] px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--color-success)] tabular-nums">
          {charCount} / {MAX_SMS_CHARS} • 1 SMS
        </span>
      </div>

      <p className="mt-2 rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] px-3 py-2.5 font-mono text-[11px] leading-relaxed text-[var(--color-text-primary)] break-words">
        {smsText}
      </p>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[10.5px] text-[var(--color-text-muted)]">
          {isFil
            ? 'Para sa mga residente na naka-keypad phone o walang data'
            : 'For basic keypad phones & seniors • LGU SMS Gateway-ready'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className={`btn-tactile inline-flex h-[32px] shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[11px] font-semibold transition-colors ${
            copied
              ? 'bg-[#15803d] text-white'
              : 'bg-[#0f2d4a] text-white hover:bg-[#163a5f] dark:bg-white dark:text-[#0f172a]'
          }`}
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5" />
              <span>{isFil ? 'Nakopya!' : 'Copied!'}</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>{isFil ? 'Kopyahin ang SMS' : 'Copy 160-Char SMS'}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
