import React from 'react';
import { m } from 'motion/react';
import { Check, Phone, Radio } from 'lucide-react';
import { ResidentShell } from '../../components/layout/ResidentShell';
import { getEmergencyHotlines } from '../../data/barangays';
import { useActiveBarangay } from '../../hooks/useActiveBarangay';
import { getCopy } from '../../data/i18n';
import { useAlertayoStore } from '../../store/useAlertayoStore';

export const PreparednessPage: React.FC = () => {
  const { lang, goBag, toggleGoBagItem } = useAlertayoStore();
  const barangay = useActiveBarangay();
  const t = getCopy(lang, barangay);
  const EMERGENCY_HOTLINES = getEmergencyHotlines(barangay);

  const checkedCount = goBag.filter((i) => i.checked).length;
  const pct = Math.round((checkedCount / goBag.length) * 100);

  const pagasaLevels = [
    {
      dot: 'bg-[#eab308]',
      short: 'Yellow (7.5–15 mm/hr) • Monitor',
      title: 'Yellow Warning (7.5–15 mm/hr)',
      desc: 'Monitor low-lying riverbanks and stay updated.',
    },
    {
      dot: 'bg-[#f59e0b]',
      short: 'Orange (15–30 mm/hr) • Pre-Evacuate',
      title: 'Orange Warning (15–30 mm/hr)',
      desc: 'Pre-emptive evacuation for seniors, PWDs & infants.',
    },
    {
      dot: 'bg-[#dc2626]',
      short: 'Red (>30 mm/hr) • Evacuate Now',
      title: 'Red Warning (>30 mm/hr)',
      desc: 'Serious flooding expected — evacuate immediately.',
    },
  ];

  return (
    <ResidentShell backdropVariant="calm">
      {/* ====================================================================
          MOBILE VIEW (< 1024px) — Exact Penpot 01A 05 / Preparedness
          ==================================================================== */}
      <div className="lg:hidden">
        <div className="mt-5 px-0.5">
          <h1 className="font-display text-[30px] font-semibold leading-tight tracking-[-0.02em] text-white">
            {t.preparedness.titleMobile}
          </h1>
          <p className="mt-1 text-[13px] text-white/90">{t.preparedness.subMobile}</p>
        </div>

        {/* Emergency Hotlines Card (Exact Penpot 346x206px r=28) */}
        <section className="liquid-glass-card mt-5 rounded-[28px] p-5">
          <h2 className="font-display text-[15px] font-semibold text-[var(--color-text-primary)]">
            {t.preparedness.hotlinesTitle}
          </h2>
          <div className="mt-3.5 space-y-3.5">
            {EMERGENCY_HOTLINES.map((hl) => (
              <div key={hl.id} className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[13px] font-medium text-[var(--color-text-primary)]">
                    {lang === 'fil' ? hl.nameFil : hl.shortNameEn}
                  </div>
                  <div className="text-[12px] font-medium text-[#1d4ed8] tabular-nums dark:text-[#60a5fa]">
                    {hl.number}
                  </div>
                </div>
                <a
                  href={hl.telHref}
                  aria-label={`Call ${hl.shortNameEn}`}
                  className="btn-tactile flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-pill)] text-[#0f2d4a] dark:text-white"
                >
                  <Phone className="h-4 w-4" strokeWidth={1.7} />
                </a>
              </div>
            ))}
          </div>
        </section>

        {/* Go-Bag Checklist Card (Exact Penpot 346x286px r=28) */}
        <section className="liquid-glass-card mt-4 rounded-[28px] p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[15px] font-semibold text-[var(--color-text-primary)]">
              {t.preparedness.goBagTitleMobile}
            </h2>
            <span className="text-[13px] font-semibold text-[var(--color-success)] tabular-nums">
              {pct}%
            </span>
          </div>

          <div className="mt-3 h-[6px] w-full overflow-hidden rounded-full bg-[#e2e8f0] dark:bg-white/12">
            <m.div
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.36, ease: [0.23, 1, 0.32, 1] }}
              className="h-full rounded-full bg-[#15803d] dark:bg-[#4ade80]"
            />
          </div>

          <div className="mt-4 space-y-2.5">
            {goBag.map((item) => (
              <button
                key={item.id}
                type="button"
                role="checkbox"
                aria-checked={item.checked}
                onClick={() => toggleGoBagItem(item.id)}
                className="btn-tactile flex w-full items-center gap-3 py-0.5 text-left"
              >
                <span
                  className={`flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-full transition-colors ${
                    item.checked
                      ? 'bg-[#15803d] text-white'
                      : 'border border-[var(--color-border-input)] bg-transparent'
                  }`}
                >
                  {item.checked && <Check className="h-3 w-3" strokeWidth={2.8} />}
                </span>
                <span
                  className={`text-[13px] transition-colors ${
                    item.checked
                      ? 'font-medium text-[var(--color-text-primary)]'
                      : 'font-normal text-[var(--color-text-muted)]'
                  }`}
                >
                  {lang === 'fil' ? item.labelFil : item.labelShortEn}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* PAGASA Rainfall Levels Card (Exact Penpot 346x142px r=28) */}
        <section className="liquid-glass-card mt-4 rounded-[28px] p-5">
          <h2 className="font-display text-[15px] font-semibold text-[var(--color-text-primary)]">
            {t.preparedness.pagasaTitleMobile}
          </h2>
          <div className="mt-3 space-y-2">
            {pagasaLevels.map((lvl) => (
              <div key={lvl.short} className="flex items-center gap-2.5 text-[12px]">
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${lvl.dot}`} />
                <span className="font-medium text-[var(--color-text-primary)]">
                  {lvl.short}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* ====================================================================
          DESKTOP VIEW (>= 1024px) — Exact Penpot 01B 1440x960 Preparedness
          ==================================================================== */}
      <div className="hidden lg:block">
        <div className="mt-6 px-2">
          <h1 className="font-display text-[34px] font-semibold tracking-[-0.02em] text-white drop-shadow-[0_1px_3px_rgba(15,45,74,0.3)]">
            {t.preparedness.titleDesktop}
          </h1>
          <p className="mt-1 text-[14px] font-medium text-white/95 drop-shadow-[0_1px_2px_rgba(15,45,74,0.35)] dark:text-[#c2cbd8]">{t.preparedness.subDesktop}</p>
        </div>

        {/* 2 Equal Columns (656px | 656px) */}
        <div className="mt-6 grid grid-cols-2 gap-8">
          {/* Left Column: Household Go-Bag Checklist (656x548) + Hybrid Reminder (656x132) */}
          <div className="flex flex-col gap-6">
            <section className="liquid-glass-card rounded-[32px] p-8">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-[20px] font-semibold text-[var(--color-text-primary)]">
                  {t.preparedness.goBagTitleDesktop}
                </h2>
                <span className="text-[14px] font-semibold text-[var(--color-success)] tabular-nums">
                  {pct}% {t.preparedness.packedSuffix}
                </span>
              </div>

              <div className="mt-4 h-[8px] w-full overflow-hidden rounded-full bg-[#e2e8f0] dark:bg-white/12">
                <m.div
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
                  className="h-full rounded-full bg-[#15803d] dark:bg-[#4ade80]"
                />
              </div>

              <div className="mt-7 space-y-5">
                {goBag.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="checkbox"
                    aria-checked={item.checked}
                    onClick={() => toggleGoBagItem(item.id)}
                    className="btn-tactile flex w-full items-center gap-4 text-left"
                  >
                    <span
                      className={`flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded-full transition-colors ${
                        item.checked
                          ? 'bg-[#15803d] text-white'
                          : 'bg-[#e2e8f0] dark:bg-white/12'
                      }`}
                    >
                      {item.checked && <Check className="h-3.5 w-3.5" strokeWidth={2.8} />}
                    </span>
                    <span
                      className={`text-[14px] transition-colors ${
                        item.checked
                          ? 'font-medium text-[var(--color-text-primary)]'
                          : 'font-normal text-[var(--color-text-muted)]'
                      }`}
                    >
                      {lang === 'fil' ? item.labelFil : item.labelEn}
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {/* Hybrid Coexistence Reminder Card (656x132 r=28) */}
            <section className="liquid-glass-card rounded-[28px] p-7">
              <div className="flex items-center gap-2 font-display text-[16px] font-semibold text-[var(--color-text-primary)]">
                <Radio className="h-4 w-4 text-[#1d4ed8] dark:text-[#60a5fa]" />
                <span>{t.preparedness.hybridTitle}</span>
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-[var(--color-text-muted)]">
                {t.preparedness.hybridBody}
              </p>
            </section>
          </div>

          {/* Right Column: Emergency Hotlines (656x330) + PAGASA Guide (656x350) */}
          <div className="flex flex-col gap-6">
            <section className="liquid-glass-card rounded-[32px] p-8">
              <h2 className="font-display text-[20px] font-semibold text-[var(--color-text-primary)]">
                {t.preparedness.hotlinesTitle}
              </h2>

              <div className="mt-6 space-y-5">
                {EMERGENCY_HOTLINES.map((hl) => (
                  <div
                    key={hl.id}
                    className="flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="font-display text-[15px] font-semibold text-[var(--color-text-primary)]">
                        {lang === 'fil' ? hl.nameFil : hl.nameEn}
                      </div>
                      <div className="mt-0.5 text-[13px] text-[var(--color-text-muted)] tabular-nums">
                        {hl.displaySub}
                      </div>
                    </div>
                    <a
                      href={hl.telHref}
                      className="btn-tactile flex h-[40px] w-[116px] shrink-0 items-center justify-center rounded-full bg-[#0f2d4a] text-[13px] font-semibold text-white hover:bg-[#163a5f] dark:bg-white dark:text-[#0f172a]"
                    >
                      {t.preparedness.callNow}
                    </a>
                  </div>
                ))}
              </div>
            </section>

            <section className="liquid-glass-card flex-1 rounded-[32px] p-8">
              <h2 className="font-display text-[20px] font-semibold text-[var(--color-text-primary)]">
                {t.preparedness.pagasaTitleDesktop}
              </h2>

              <div className="mt-6 space-y-6">
                {pagasaLevels.map((lvl) => (
                  <div key={lvl.title} className="flex items-start gap-3.5">
                    <span
                      className={`mt-1.5 h-3 w-3 shrink-0 rounded-full ${lvl.dot}`}
                    />
                    <div>
                      <div className="font-display text-[15px] font-semibold text-[var(--color-text-primary)]">
                        {lvl.title}
                      </div>
                      <p className="mt-0.5 text-[13px] text-[var(--color-text-muted)]">
                        {lvl.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </ResidentShell>
  );
};
