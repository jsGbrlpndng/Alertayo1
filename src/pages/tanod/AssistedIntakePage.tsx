import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { Check, ChevronDown, Printer, RotateCcw } from 'lucide-react';
import { ResponderShell } from '../../components/layout/ResponderShell';
import { purokShortName } from '../../data/barangays';
import { useActiveBarangay } from '../../hooks/useActiveBarangay';
import { useAlertayoStore } from '../../store/useAlertayoStore';
import type { IncidentCategory, PriorityFlag, UrgencyLevel } from '../../types/domain';

type IntakeChannel = 'Walk-In (Assisted)' | 'Phone Call' | 'SMS' | 'Two-Way Radio';

interface IntakeOption<T extends string> {
  value: T;
  label: string;
}

function IntakeDropdown<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  tone = 'surface',
  size = 'desktop',
}: {
  value: T;
  options: readonly IntakeOption<T>[];
  onChange: (next: T) => void;
  ariaLabel: string;
  tone?: 'surface' | 'danger';
  size?: 'mobile' | 'desktop';
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const triggerClasses =
    tone === 'danger'
      ? `bg-[#dc2626] text-white font-semibold ${
          size === 'desktop' ? 'h-[44px] rounded-[16px] px-4 text-[13px]' : 'h-[40px] rounded-[14px] px-3.5 text-[12px]'
        }`
      : `border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] text-[var(--color-text-primary)] font-medium ${
          size === 'desktop' ? 'h-[48px] rounded-[16px] px-4 text-[13px]' : 'h-[44px] rounded-[14px] px-3 text-[12px]'
        }`;

  return (
    <div ref={ref} className="relative w-full">
      <button
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((v) => !v)}
        className={`btn-tactile flex w-full items-center justify-between gap-2 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30 ${triggerClasses}`}
      >
        <span className="truncate leading-none">{current.label}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
            tone === 'danger' ? 'text-white/90' : 'text-[var(--color-text-muted)]'
          } ${open ? 'rotate-180' : ''}`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <m.ul
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
            className="liquid-glass-card-strong absolute left-0 right-0 z-40 mt-1.5 overflow-hidden rounded-[16px] p-1.5 shadow-xl"
          >
            {options.map((opt) => {
              const selected = opt.value === value;
              return (
                <li key={opt.value} role="option" aria-selected={selected}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-[11px] px-3 py-2 text-left text-[12.5px] transition-colors ${
                      selected
                        ? 'bg-[#0f2d4a] font-semibold text-white dark:bg-white dark:text-[#0f172a]'
                        : 'font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-subtle)]'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                </li>
              );
            })}
          </m.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

export const AssistedIntakePage: React.FC = () => {
  const { incidents, createAssistedIntake, staffUser } = useAlertayoStore();
  const barangay = useActiveBarangay();
  const officerName = staffUser?.name ?? barangay.staff.tanodName;
  const officerBadge = staffUser?.badgeCode ?? barangay.staff.tanodBadge;
  /* "Kenneth Delicano" → "K. Delicano" */
  const officerWords = officerName.split(/\s+/);
  const officerShort =
    officerWords.length > 1
      ? `${officerWords[0][0]}. ${officerWords[officerWords.length - 1]}`
      : officerName;

  const [channel, setChannel] = useState<IntakeChannel>('Walk-In (Assisted)');
  const [residentName, setResidentName] = useState('David Kristian Vallejera');
  const [residentPhone, setResidentPhone] = useState('');
  const [purok, setPurok] = useState(() =>
    purokShortName(barangay, barangay.puroks[1]?.code ?? barangay.puroks[0]?.code ?? 'P1'),
  );
  const [landmark, setLandmark] = useState('Near the chapel sari-sari store');
  const [category, setCategory] = useState<IncidentCategory>('rescue');
  const [urgency, setUrgency] = useState<UrgencyLevel>('high');
  const [priorityFlags, setPriorityFlags] = useState<PriorityFlag[]>(['senior', 'pwd']);
  const [preVerify, setPreVerify] = useState(true);
  const [generatedCode, setGeneratedCode] = useState('ALR-2026-0107');

  const toggleFlag = (flag: PriorityFlag) => {
    setPriorityFlags((prev) =>
      prev.includes(flag) ? prev.filter((f) => f !== flag) : [...prev, flag],
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const categoryLabel =
      category === 'rescue'
        ? 'Trapped / Rescue Needed'
        : category === 'flooding'
          ? 'Flooding (Waist-Deep)'
          : category === 'blocked_road'
            ? 'Blocked Road'
            : 'Medical / Relief Need';

    const created = createAssistedIntake({
      channel,
      residentName,
      residentPhone,
      purok,
      landmark,
      category,
      categoryLabel,
      urgency,
      priorityFlags,
      preVerify,
    });
    setGeneratedCode(created.trackingCode);
  };

  const handleReset = () => {
    setResidentName('');
    setResidentPhone('');
    setLandmark('');
  };

  const recentSlips = incidents
    .filter((i) => i.sourceChannel !== 'Web Resident' && i.sourceChannel !== 'Offline Sync')
    .slice(0, 3);

  const channels: { id: IntakeChannel; short: string; desktop: string }[] = [
    { id: 'Walk-In (Assisted)', short: 'Walk-In', desktop: 'Walk-In' },
    { id: 'Phone Call', short: 'Phone', desktop: 'Phone Call' },
    { id: 'SMS', short: 'SMS', desktop: 'SMS' },
    { id: 'Two-Way Radio', short: 'Radio', desktop: 'Two-Way Radio' },
  ];

  return (
    <ResponderShell title="Barangay-Assisted Intake">
      {/* ====================================================================
          MOBILE VIEW (< 1024px) — Exact Penpot 02A 09 / Assisted Intake
          ==================================================================== */}
      <div className="lg:hidden">
        <div className="mt-4 px-0.5">
          <h1 className="font-display text-[26px] font-semibold text-white">
            Assisted Intake
          </h1>
          <p className="mt-0.5 text-[12px] text-[#e0f2fe]">
            30s logging for seniors &amp; non-smartphone residents
          </p>
        </div>

        {/* Intake Form Card (Exact Penpot 346x466 r=28) */}
        <form
          onSubmit={handleSubmit}
          className="liquid-glass-card mt-4 space-y-3.5 rounded-[28px] p-4"
        >
          {/* Channel 4-Pill Row */}
          <div className="grid grid-cols-4 gap-1.5">
            {channels.map((ch) => {
              const active = channel === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setChannel(ch.id)}
                  className={`btn-tactile flex h-[34px] items-center justify-center rounded-full text-[11px] font-semibold transition-colors ${
                    active
                      ? 'bg-[#0f2d4a] text-white dark:bg-white dark:text-[#0f172a]'
                      : 'bg-[var(--color-surface-subtle)] text-[var(--color-text-muted)]'
                  }`}
                >
                  {ch.short}
                </button>
              );
            })}
          </div>

          {/* Resident Name (No Smartphone) */}
          <input
            type="text"
            required
            value={residentName}
            onChange={(e) => setResidentName(e.target.value)}
            placeholder="Resident full name (no smartphone)"
            aria-label="Resident Full Name"
            className="h-[44px] w-full rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-3.5 text-[12.5px] font-medium text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
          />

          {/* Purok + Landmark */}
          <div className="grid grid-cols-[126px_1fr] gap-2.5">
            <IntakeDropdown
              value={purok}
              onChange={setPurok}
              ariaLabel="Purok"
              size="mobile"
              options={barangay.puroks.map((x) => {
                const p = purokShortName(barangay, x.code);
                return { value: p, label: p };
              })}
            />
            <input
              type="text"
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              placeholder="Near Chapel Store"
              aria-label="Landmark"
              className="h-[44px] min-w-0 rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-3 text-[12px] text-[var(--color-text-primary)] focus:outline-none"
            />
          </div>

          {/* Category + Urgency Selectors (Custom Liquid Glass combobox — single crisp chevron) */}
          <div className="grid grid-cols-[1.35fr_1fr] gap-2.5">
            <IntakeDropdown
              value={category}
              onChange={setCategory}
              ariaLabel="Incident Category"
              tone="danger"
              size="mobile"
              options={[
                { value: 'rescue', label: 'Rescue Needed' },
                { value: 'flooding', label: 'Flooding' },
                { value: 'blocked_road', label: 'Blocked Road' },
                { value: 'medical_relief', label: 'Medical / Relief' },
              ]}
            />
            <IntakeDropdown
              value={urgency}
              onChange={setUrgency}
              ariaLabel="Urgency Level"
              tone="danger"
              size="mobile"
              options={[
                { value: 'high', label: 'High' },
                { value: 'moderate', label: 'Moderate' },
                { value: 'low', label: 'Low' },
              ]}
            />
          </div>

          {/* Priority Flags */}
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'senior', label: 'Senior 60+' },
                { id: 'pwd', label: 'PWD' },
                { id: 'infant', label: 'Infant' },
              ] as const
            ).map((flag) => {
              const active = priorityFlags.includes(flag.id);
              return (
                <button
                  key={flag.id}
                  type="button"
                  onClick={() => toggleFlag(flag.id)}
                  className={`btn-tactile flex h-[34px] items-center justify-center rounded-full text-[11px] transition-colors ${
                    active
                      ? 'bg-[var(--color-warning-soft)] font-semibold text-[var(--color-warning-ink)]'
                      : 'bg-[var(--color-surface-subtle)] font-medium text-[var(--color-text-muted)]'
                  }`}
                >
                  {flag.label}
                </button>
              );
            })}
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 pt-0.5">
            <input
              type="checkbox"
              checked={preVerify}
              onChange={(e) => setPreVerify(e.target.checked)}
              className="h-4 w-4 rounded accent-[#0f2d4a]"
            />
            <span className="text-[12px] font-medium text-[var(--color-text-primary)]">
              Pre-Verify (Witnessed by Tanod {officerShort})
            </span>
          </label>

          <button
            type="submit"
            className="btn-tactile flex h-[50px] w-full items-center justify-center rounded-full bg-[#0f2d4a] text-[13px] font-semibold text-white dark:bg-white dark:text-[#0f172a]"
          >
            Log &amp; Generate Tracking Slip
          </button>

          <p className="text-center text-[11px] text-[var(--color-text-muted)]">
            Phone number optional for walk-in residents
          </p>
        </form>

        {/* Generated 32px Walk-In Tracking Slip Card (Exact Penpot 346x222 r=28) */}
        <m.section
          key={generatedCode}
          initial={{ opacity: 0, scale: 0.96, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', bounce: 0.16, duration: 0.38 }}
          className="liquid-glass-success mt-4 rounded-[28px] p-5 text-center"
        >
          <div className="text-[12px] font-semibold text-[var(--color-success)]">
            Generated Walk-In Tracking Code
          </div>
          <div className="mt-2 font-display tabular-nums text-[32px] font-bold tracking-tight text-[#0f2d4a] dark:text-white">
            {generatedCode}
          </div>
          <p className="mt-1 text-[11.5px] text-[var(--color-text-muted)]">
            Read aloud over phone/radio or write on paper slip.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-tactile flex h-[40px] items-center justify-center gap-1.5 rounded-full bg-[#15803d] text-[12px] font-semibold text-white"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Slip</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="btn-tactile flex h-[40px] items-center justify-center gap-1.5 rounded-full bg-white text-[12px] font-semibold text-[#0f172a] dark:bg-white/10 dark:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Log Another</span>
            </button>
          </div>
        </m.section>
      </div>

      {/* ====================================================================
          DESKTOP VIEW (>= 1024px) — Exact Penpot 02B 1440x960 Assisted Intake
          ==================================================================== */}
      <div className="hidden lg:grid lg:grid-cols-[1fr_460px] lg:items-start lg:gap-6">
        {/* Left Card: 30-Second Walk-In & Phone-In Encoding (Fixed spacing — button never jumps) */}
        <form
          onSubmit={handleSubmit}
          className="liquid-glass-card flex flex-col gap-7 rounded-[32px] p-8"
        >
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-[20px] font-semibold text-[var(--color-text-primary)]">
                30-Second Walk-In &amp; Phone-In Encoding
              </h2>
              <p className="mt-1 text-[12.5px] text-[var(--color-text-muted)]">
                Auto-stamped to Officer {officerName} ({officerBadge}) • Phone optional for walk-ins
              </p>
            </div>

            {/* 4 Channel Pills */}
            <div className="grid grid-cols-4 gap-3">
              {channels.map((ch) => {
                const active = channel === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setChannel(ch.id)}
                    className={`btn-tactile flex h-[40px] items-center justify-center rounded-full text-[12px] font-semibold transition-colors ${
                      active
                        ? 'bg-[#0f2d4a] text-white dark:bg-white dark:text-[#0f172a]'
                        : 'bg-[var(--color-surface-subtle)] text-[var(--color-text-muted)]'
                    }`}
                  >
                    {ch.desktop}
                  </button>
                );
              })}
            </div>

            {/* Resident Name + Optional Phone */}
            <div className="grid grid-cols-2 gap-4">
              <input
                type="text"
                required
                value={residentName}
                onChange={(e) => setResidentName(e.target.value)}
                placeholder="Resident full name"
                className="h-[48px] rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-4 text-[14px] font-medium text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
              />
              <input
                type="tel"
                value={residentPhone}
                onChange={(e) => setResidentPhone(e.target.value)}
                placeholder="No smartphone (Optional)"
                className="h-[48px] rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-4 text-[13px] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
              />
            </div>

            {/* Purok + Landmark */}
            <div className="grid grid-cols-[200px_1fr] gap-4">
              <IntakeDropdown
                value={purok}
                onChange={setPurok}
                ariaLabel="Purok"
                size="desktop"
                options={barangay.puroks.map((x) => ({
                  value: purokShortName(barangay, x.code),
                  label: x.label,
                }))}
              />
              <input
                type="text"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="Near Purok 2 Chapel Sari-Sari Store"
                className="h-[48px] rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-4 text-[13px] text-[var(--color-text-primary)] focus:outline-none"
              />
            </div>

            {/* Category + Urgency (Custom Liquid Glass combobox — perfectly centered, single chevron) */}
            <div className="grid grid-cols-[1.45fr_1fr] gap-3.5">
              <IntakeDropdown
                value={category}
                onChange={setCategory}
                ariaLabel="Incident Category"
                tone="danger"
                size="desktop"
                options={[
                  { value: 'rescue', label: 'Trapped / Rescue Needed' },
                  { value: 'flooding', label: 'Flooding (Waist-Deep)' },
                  { value: 'blocked_road', label: 'Blocked Road' },
                  { value: 'medical_relief', label: 'Medical / Relief Need' },
                ]}
              />
              <IntakeDropdown
                value={urgency}
                onChange={setUrgency}
                ariaLabel="Urgency Level"
                tone="danger"
                size="desktop"
                options={[
                  { value: 'high', label: 'High' },
                  { value: 'moderate', label: 'Moderate' },
                  { value: 'low', label: 'Low' },
                ]}
              />
            </div>

            {/* Priority Chips */}
            <div className="flex flex-wrap gap-3">
              {(
                [
                  { id: 'senior', label: 'Senior Citizen 60+' },
                  { id: 'pwd', label: 'PWD Member' },
                  { id: 'infant', label: 'Infant / Child' },
                ] as const
              ).map((flag) => {
                const active = priorityFlags.includes(flag.id);
                return (
                  <button
                    key={flag.id}
                    type="button"
                    onClick={() => toggleFlag(flag.id)}
                    className={`btn-tactile flex h-[38px] items-center justify-center rounded-full px-5 text-[12px] transition-colors ${
                      active
                        ? 'bg-[var(--color-warning-soft)] font-semibold text-[var(--color-warning-ink)]'
                        : 'bg-[var(--color-surface-subtle)] font-medium text-[var(--color-text-muted)]'
                    }`}
                  >
                    {flag.label}
                  </button>
                );
              })}
            </div>

            <label className="flex cursor-pointer items-center gap-3 pt-1">
              <input
                type="checkbox"
                checked={preVerify}
                onChange={(e) => setPreVerify(e.target.checked)}
                className="h-4 w-4 rounded accent-[#0f2d4a]"
              />
              <span className="text-[13px] font-medium text-[var(--color-text-primary)]">
                Pre-Verify Immediately (Witnessed directly by Tanod on patrol)
              </span>
            </label>
          </div>

          <button
            type="submit"
            className="btn-tactile flex h-[56px] w-full items-center justify-center rounded-full bg-[#0f2d4a] text-[15px] font-semibold text-white hover:bg-[#163a5f] dark:bg-white dark:text-[#0f172a]"
          >
            Log &amp; Generate 32px Tracking Slip
          </button>
        </form>

        {/* Right Column: Generated 40px Tracking Slip (460x440) + Recent Slips (460x356) */}
        <div className="flex flex-col gap-6">
          <m.section
            key={generatedCode}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', bounce: 0.14, duration: 0.36 }}
            className="liquid-glass-success flex flex-col justify-between rounded-[32px] p-9 text-center"
          >
            <div>
              <div className="text-[13px] font-semibold text-[var(--color-success)]">
                Generated Walk-In Tracking Slip
              </div>
              <div className="mt-4 font-display tabular-nums text-[40px] font-bold tracking-tight text-[#0f2d4a] dark:text-white">
                {generatedCode}
              </div>
              <p className="mt-3 text-[13px] leading-relaxed text-[var(--color-text-muted)]">
                Read aloud over phone/radio or hand written slip to the resident.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-3.5">
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-tactile flex h-[46px] items-center justify-center gap-2 rounded-full bg-[#15803d] text-[13px] font-semibold text-white hover:bg-[#166534]"
              >
                <Printer className="h-4 w-4" />
                <span>Print Slip</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="btn-tactile flex h-[46px] items-center justify-center gap-2 rounded-full bg-white text-[13px] font-semibold text-[#0f172a] dark:bg-white/10 dark:text-white"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Log Another</span>
              </button>
            </div>
          </m.section>

          <section className="liquid-glass-card flex-1 rounded-[32px] p-8">
            <h2 className="font-display text-[18px] font-semibold text-[var(--color-text-primary)]">
              Recent Assisted Intake Slips
            </h2>
            <p className="mt-1 text-[12px] text-[var(--color-text-muted)]">
              Tap any slip to re-read aloud or reprint for walk-in residents.
            </p>

            <div className="mt-5 space-y-3">
              {recentSlips.map((slip) => (
                <button
                  key={slip.id}
                  type="button"
                  onClick={() => setGeneratedCode(slip.trackingCode)}
                  className="btn-tactile flex w-full items-center justify-between rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-4 py-3 text-left"
                >
                  <div>
                    <div className="font-display tabular-nums text-[13px] font-bold text-[var(--color-text-primary)]">
                      {slip.trackingCode}
                    </div>
                    <div className="mt-0.5 text-[12px] text-[var(--color-text-muted)]">
                      {slip.reporterName} • {slip.sourceChannel.replace(' (Assisted)', '')}
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-[#1d4ed8] dark:text-[#60a5fa]">
                    {slip.purok} • {slip.status}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </ResponderShell>
  );
};
