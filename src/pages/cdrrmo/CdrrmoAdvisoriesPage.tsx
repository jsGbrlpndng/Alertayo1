import React, { useState } from 'react';
import { m } from 'motion/react';
import { Check, Lock, Radio, ShieldCheck, Waves } from 'lucide-react';
import { ResponderShell } from '../../components/layout/ResponderShell';
import { SmsBlastCard } from '../../components/advisory/SmsBlastCard';
import {
  getAdvisoryBannerGradient,
  getAdvisoryLevelBadge,
} from '../../components/advisory/LiveBannerCarousel';
import { useAlertayoStore } from '../../store/useAlertayoStore';
import type { AlertLevel } from '../../types/domain';

interface CityDirectivePreset {
  id: string;
  code: string;
  title: string;
  scope: string;
  level: AlertLevel;
  rainfallTag: string;
  messageEn: string;
  messageFil: string;
}

const CITY_DIRECTIVES: CityDirectivePreset[] = [
  {
    id: 'city-orange',
    code: 'Bulletin #4',
    title: 'Orange Lakeshore Warning',
    scope: 'Rivers & Laguna de Bay Lakeshore',
    level: 'orange',
    rainfallTag: '24mm • ORANGE CITY WARNING',
    messageEn:
      'San Pedro CDRRMO Bulletin #4: Orange Rainfall Warning (15–30mm/hr) along riverbank (Tunasan, San Pedro, San Isidro) & Laguna de Bay lakeshore barangays. Pre-emptive evacuation advised for seniors, PWDs, and riverbank households.',
    messageFil:
      'San Pedro CDRRMO Abiso #4: Orange Rainfall Warning (15–30mm/hr) sa mga barangay sa tabing-ilog at tabi ng lawa. Pinapayuhan ang maagang paglikas ng mga senior, PWD, at nasa tabing-ilog.',
  },
  {
    id: 'city-red',
    code: 'Bulletin #5',
    title: 'Red Surge Evacuation',
    scope: 'Mandatory • Low-Lying Zones',
    level: 'red',
    rainfallTag: '38mm • RED CITY WARNING',
    messageEn:
      'RED WARNING (>30mm/hr): Severe flooding across riverbank & lakeshore zones. All low-lying residents in Cuyab, Landayan, San Roque, Santo Niño, Poblacion and riverbank barangays must evacuate immediately to designated city shelters.',
    messageFil:
      'RED WARNING (>30mm/hr): Malubhang pagbaha sa mga tabing-ilog at tabing-lawa. Lahat ng nasa mababang lugar sa Cuyab, Landayan, San Roque, Santo Niño, Poblacion at tabing-ilog ay lumikas na agad sa evacuation center.',
  },
  {
    id: 'city-yellow',
    code: 'Bulletin #3',
    title: 'Yellow Rainfall Watch',
    scope: 'All 27 Barangays • Standby',
    level: 'yellow',
    rainfallTag: '12mm • YELLOW CITY WATCH',
    messageEn:
      'Yellow Rainfall Watch (7.5–15mm/hr) across San Pedro City. Residents in flood-prone corridors should prepare Go-Bags, charge powerbanks, and monitor official CDRRMO advisories.',
    messageFil:
      'Yellow Rainfall Watch (7.5–15mm/hr) sa buong Lungsod ng San Pedro. Ihanda ang Go-Bag, i-charge ang powerbank, at makinig sa opisyal na abiso ng CDRRMO.',
  },
  {
    id: 'city-clear',
    code: 'All-Clear',
    title: 'City Safe Return Notice',
    scope: 'All 27 Barangays • Receding',
    level: 'normal',
    rainfallTag: 'ALL-CLEAR • SAN PEDRO CITY',
    messageEn:
      'San Pedro CDRRMO All-Clear: Rainfall has subsided and river levels are receding steadily. Returning families must inspect home electrical panels before restoring power.',
    messageFil:
      'San Pedro CDRRMO All-Clear: Tumila na ang malakas na ulan at bumababa na ang tubig. Suriin muna ang linya ng kuryente bago buksan ang main switch.',
  },
];

/**
 * Dedicated San Pedro CDRRMO City Broadcast Command Center (/cdrrmo/advisories).
 * Visually and structurally distinct from BDRRMC Admin's Purok form:
 * - Hero Live City Broadcast Banner up front (with EN/FIL live toggle)
 * - 2x2 Visual City Directive Preset Cards (no dropdown form clone)
 * - Streamlined Citywide Dispatch Console & PAGASA Immutable Timeline
 */
export const CdrrmoAdvisoriesPage: React.FC = () => {
  const { lang, advisory, advisoryFeed, publishCityAdvisory } = useAlertayoStore();
  const isFil = lang === 'fil';

  const [selectedId, setSelectedId] = useState(CITY_DIRECTIVES[0].id);
  const [level, setLevel] = useState<AlertLevel>(CITY_DIRECTIVES[0].level);
  const [previewLang, setPreviewLang] = useState<'en' | 'fil'>(lang);
  const [messageEn, setMessageEn] = useState(CITY_DIRECTIVES[0].messageEn);
  const [messageFil, setMessageFil] = useState(CITY_DIRECTIVES[0].messageFil);

  const selectedPreset =
    CITY_DIRECTIVES.find((d) => d.id === selectedId) ?? CITY_DIRECTIVES[0];

  const handleSelectDirective = (preset: CityDirectivePreset) => {
    setSelectedId(preset.id);
    setLevel(preset.level);
    setMessageEn(preset.messageEn);
    setMessageFil(preset.messageFil);
  };

  const handleBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    publishCityAdvisory(messageEn, level);
  };

  const bannerGradient = getAdvisoryBannerGradient(level);

  const baseCityHistory = [
    {
      id: 'city-hist-1',
      title: 'CDRRMO Bulletin #3 • Lakeshore Watch',
      level: 'yellow' as AlertLevel,
      sourceOrg: 'San Pedro CDRRMO',
      timestamp: '12:30 PM PHT',
      tag: 'Superseded',
      locked: false,
      summary:
        'Yellow Rainfall Watch across San Pedro lakeshore barangays (superseded by Orange Bulletin #4).',
    },
    {
      id: 'city-hist-2',
      title: 'PAGASA Heavy Rainfall Outlook (Laguna)',
      level: 'orange' as AlertLevel,
      sourceOrg: 'PAGASA Regional',
      timestamp: '10:00 AM',
      tag: 'Read-Only',
      locked: true,
      summary:
        'Official PAGASA weather advisory: 15–30 mm/hr rainfall forecast over Laguna & the San Pedro river basins.',
    },
  ];

  const cityBulletins = [
    ...advisoryFeed
      .filter((item) => item.readOnly || item.sourceOrg.toLowerCase().includes('cdrrmo'))
      .map((item) => ({
        id: item.id,
        title: item.title,
        level: (item.level === 'info' ? 'yellow' : item.level) as AlertLevel,
        sourceOrg: item.sourceOrg,
        timestamp: item.timestamp,
        tag: item.readOnly ? 'Locked' : 'Active',
        locked: item.readOnly,
        summary: isFil ? item.messageFil : item.messageEn,
      })),
    ...baseCityHistory,
  ];

  const getDotColor = (lvl: AlertLevel) => {
    if (lvl === 'red') return 'bg-[#dc2626]';
    if (lvl === 'orange') return 'bg-[#d97706]';
    if (lvl === 'yellow') return 'bg-[#ca8a04]';
    return 'bg-[#15803d]';
  };

  return (
    <ResponderShell
      title={isFil ? 'Abiso sa Buong Lungsod' : 'City-Wide Broadcast Center'}
      mobileSubline={isFil ? 'Abiso sa 27 Barangay' : 'City EOC • 27-Brgy Broadcast'}
    >
      <div className="mt-4 grid grid-cols-1 gap-5 lg:mt-0 lg:grid-cols-[1fr_420px] lg:gap-6">
        {/* PRIMARY COLUMN: Hero Live City Banner + 2x2 Directive Cards + Quick Dispatch */}
        <div className="space-y-5">
          {/* 1. Live City-Wide Broadcast Preview Hero (Immediately distinguishes CDRRMO from BDRRMC!) */}
          <section className="liquid-glass-card rounded-[28px] p-5 lg:rounded-[32px] lg:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-info-soft)] px-3 py-1 text-[10.5px] font-bold text-[#1d4ed8] dark:text-[#60a5fa]">
                  <Waves className="h-3.5 w-3.5" />
                  CITYWIDE EOC FEED • 27 BRGYS
                </span>
              </div>

              <div className="flex items-center gap-1 rounded-full bg-[var(--color-surface-subtle)] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setPreviewLang('en')}
                  className={`rounded-full px-2.5 py-1 font-semibold transition-colors ${
                    previewLang === 'en'
                      ? 'bg-[#0f2d4a] text-white dark:bg-white dark:text-[#0f172a]'
                      : 'text-[var(--color-text-muted)]'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewLang('fil')}
                  className={`rounded-full px-2.5 py-1 font-semibold transition-colors ${
                    previewLang === 'fil'
                      ? 'bg-[#0f2d4a] text-white dark:bg-white dark:text-[#0f172a]'
                      : 'text-[var(--color-text-muted)]'
                  }`}
                >
                  FIL
                </button>
              </div>
            </div>

            <div
              className="relative mt-4 overflow-hidden rounded-[22px] p-5 text-white shadow-lg transition-all duration-500 lg:p-6"
              style={{ background: bannerGradient }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-[#fbbf24]/30 blur-2xl"
              />
              <div className="relative z-10">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-[17px] font-bold tracking-tight lg:text-[21px]">
                    {selectedPreset.rainfallTag}
                  </span>
                  <span className="hidden items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[10.5px] font-semibold backdrop-blur-sm sm:inline-flex">
                    <ShieldCheck className="h-3 w-3" />
                    Official Seal
                  </span>
                </div>
                <div className="mt-1 text-[11.5px] font-medium text-[#fef3c7]">
                  San Pedro CDRRMO • {selectedPreset.scope}
                </div>
                <p className="mt-3 text-[12.5px] leading-relaxed text-white/95 lg:text-[13.5px]">
                  {previewLang === 'en' ? messageEn : messageFil}
                </p>
                <div className="mt-3.5 text-[10.5px] font-semibold text-[#fde68a] tabular-nums">
                  {advisory.issuedDate} • {advisory.issuedTime} PHT • Locked • Applies to all 27 barangays
                </div>
              </div>
            </div>

            <div className="mt-4">
              <SmsBlastCard
                scope="city"
                level={level}
                areaTag="27 Brgys"
                messageEn={messageEn}
                messageFil={messageFil}
                lang={previewLang}
              />
            </div>
          </section>

          {/* 2. City Directive Preset Grid + Single-Box Bilingual Dispatch */}
          <form
            onSubmit={handleBroadcast}
            className="liquid-glass-card rounded-[28px] p-5 lg:rounded-[32px] lg:p-7"
          >
            <h2 className="font-display text-[16px] font-semibold text-[var(--color-text-primary)] lg:text-[18px]">
              Select Official City Directive
            </h2>
            <p className="mt-0.5 text-[11.5px] text-[var(--color-text-muted)]">
              1-tap PAGASA-aligned city bulletins with read-only Barangay lock
            </p>

            {/* 2x2 Visual Directive Cards (Completely distinct from BDRRMC's dropdown form) */}
            <div className="mt-3.5 grid grid-cols-2 gap-2.5">
              {CITY_DIRECTIVES.map((preset) => {
                const active = preset.id === selectedId;
                return (
                  <m.button
                    key={preset.id}
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleSelectDirective(preset)}
                    className={`rounded-[18px] border p-3.5 text-left transition-all ${
                      active
                        ? 'border-[#1d4ed8] bg-[var(--color-info-soft)]/70 shadow-xs'
                        : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] hover:border-[#1d4ed8]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-wide text-[var(--color-text-muted)] uppercase">
                        <span className={`h-2 w-2 rounded-full ${getDotColor(preset.level)}`} />
                        {preset.code}
                      </span>
                      {active && (
                        <Check className="h-3.5 w-3.5 text-[#1d4ed8] dark:text-[#60a5fa]" />
                      )}
                    </div>
                    <div className="mt-1.5 font-display text-[13px] font-semibold leading-snug text-[var(--color-text-primary)]">
                      {preset.title}
                    </div>
                    <div className="mt-0.5 truncate text-[10.5px] text-[var(--color-text-muted)]">
                      {preset.scope}
                    </div>
                  </m.button>
                );
              })}
            </div>

            {/* Editable Dispatch Textbox (switches cleanly with EN/FIL pill) */}
            <div className="mt-4">
              <div className="flex items-center justify-between">
                <label className="text-[11.5px] font-semibold text-[var(--color-text-muted)]">
                  Official Bulletin Copy ({previewLang === 'en' ? 'English' : 'Filipino'})
                </label>
                <span className="text-[10.5px] font-medium text-[#1d4ed8] dark:text-[#60a5fa]">
                  Shows on residents' home page in all 27 barangays
                </span>
              </div>
              <textarea
                rows={3}
                value={previewLang === 'en' ? messageEn : messageFil}
                onChange={(e) =>
                  previewLang === 'en'
                    ? setMessageEn(e.target.value)
                    : setMessageFil(e.target.value)
                }
                aria-label="Official City Bulletin Message"
                className="mt-2 w-full resize-none rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] p-3.5 text-[12.5px] leading-relaxed text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
              />
            </div>

            <button
              type="submit"
              className="btn-tactile mt-4 flex h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[#0f2d4a] text-[14px] font-semibold text-white hover:bg-[#163a5f] dark:bg-white dark:text-[#0f172a] dark:hover:bg-white/90"
            >
              <Radio className="h-4 w-4" />
              <span>
                {isFil ? 'Ipadala ang Abiso sa 27 Barangay' : 'Broadcast to All 27 Barangays'}
              </span>
            </button>
          </form>
        </div>

        {/* SECONDARY COLUMN: PAGASA Sync & Immutable City Bulletin Timeline */}
        <section className="liquid-glass-card flex flex-col justify-between rounded-[28px] p-5 lg:rounded-[32px] lg:p-7">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-[16px] font-semibold text-[var(--color-text-primary)] lg:text-[18px]">
                PAGASA &amp; City Timeline
              </h2>
              <span className="rounded-full bg-[var(--color-success-soft)] px-2.5 py-1 text-[10.5px] font-semibold text-[var(--color-success)]">
                Live
              </span>
            </div>
            <p className="mt-1 text-[11.5px] text-[var(--color-text-muted)]">
              Protected read-only notices enforced across all San Pedro barangay portals.
            </p>

            <div className="mt-4 space-y-3.5">
              {cityBulletins.slice(0, 5).map((item) => (
                <article
                  key={item.id}
                  className="relative overflow-hidden rounded-[20px] p-4 text-white shadow-md"
                  style={{ background: getAdvisoryBannerGradient(item.level) }}
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full bg-white/15 blur-xl"
                  />
                  <div className="relative z-10">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/18 px-2.5 py-0.5 text-[10px] font-bold tracking-wide backdrop-blur-sm">
                        <ShieldCheck className="h-3 w-3 shrink-0" />
                        <span>{getAdvisoryLevelBadge(item.level, isFil)}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-0.5 text-[10px] font-semibold text-white/95">
                        {item.locked && <Lock className="h-2.5 w-2.5" />}
                        <span>{item.tag}</span>
                      </span>
                    </div>

                    <h3 className="mt-2 font-display text-[14px] font-bold leading-snug">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-[11.5px] leading-relaxed text-white/90">
                      {item.summary}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between border-t border-white/15 pt-2 text-[10.5px] font-semibold text-white/85 tabular-nums">
                      <span>{item.sourceOrg}</span>
                      <span>{item.timestamp}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <div className="mt-5 rounded-[18px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-4 text-[11.5px] leading-relaxed text-[var(--color-text-muted)]">
            <strong className="text-[var(--color-text-primary)]">
              Barangay Isolation Guarantee:
            </strong>{' '}
            Barangay Admins cannot edit or supersede San Pedro CDRRMO or PAGASA bulletins — they appear read-only on all 27 barangay portals.
          </div>
        </section>
      </div>
    </ResponderShell>
  );
};
