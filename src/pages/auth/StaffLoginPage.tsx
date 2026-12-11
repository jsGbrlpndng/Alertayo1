import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { m } from 'motion/react';
import { ArrowRight, Eye, EyeOff, Lock, Moon, Radio, ShieldCheck, Sun, Users } from 'lucide-react';
import { AlertayoLogoLockup } from '../../components/brand/AppMark';
import { AtmosphericBackdrop } from '../../components/atmosphere/AtmosphericBackdrop';
import { StormOrb } from '../../components/atmosphere/StormOrb';
import { LiveBannerCarousel } from '../../components/advisory/LiveBannerCarousel';
import { DEFAULT_CDRRMO_USER, DEFAULT_SYSADMIN_USER } from '../../data/seedData';
import { BARANGAY_PROFILES, buildBarangayStaffUser } from '../../data/barangays';
import { useActiveBarangay } from '../../hooks/useActiveBarangay';
import { useAlertayoStore } from '../../store/useAlertayoStore';
import type { StaffRole } from '../../types/domain';

export const StaffLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    theme,
    lang,
    advisory,
    advisoryFeed,
    shelters,
    incidents,
    toggleTheme,
    toggleLang,
    signInStaffRole,
    signOutStaff,
  } = useAlertayoStore();
  const isFil = lang === 'fil';
  const activeBarangay = useActiveBarangay();
  const [loginBarangayId, setLoginBarangayId] = useState(activeBarangay.id);

  const [selectedRole, setSelectedRole] = useState<StaffRole | 'resident'>('tanod');
  const [email, setEmail] = useState(
    () => buildBarangayStaffUser('tanod', activeBarangay.id).email,
  );
  const [password, setPassword] = useState('AlertayoDemo2026!');
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);

  const isBarangayRole = selectedRole === 'tanod' || selectedRole === 'barangay_admin';

  const defaultEmailFor = (role: StaffRole, barangayId: string) =>
    role === 'system_admin'
      ? DEFAULT_SYSADMIN_USER.email
      : role === 'cdrrmo'
        ? DEFAULT_CDRRMO_USER.email
        : buildBarangayStaffUser(role, barangayId).email;

  const handleSelectRole = (role: StaffRole | 'resident') => {
    setSelectedRole(role);
    if (role === 'resident') return;
    setEmail(defaultEmailFor(role, loginBarangayId));
  };

  const handleSelectBarangay = (id: string) => {
    setLoginBarangayId(id);
    if (selectedRole !== 'resident') setEmail(defaultEmailFor(selectedRole, id));
  };

  const renderBarangayField = (size: 'mobile' | 'desktop') =>
    isBarangayRole ? (
      <div>
        <label
          className={`${size === 'desktop' ? 'text-[13px]' : 'text-[12px]'} font-medium text-[var(--color-text-muted)]`}
        >
          {isFil ? 'Barangay na Nakatalaga' : 'Assigned Barangay'}
        </label>
        <select
          value={loginBarangayId}
          onChange={(e) => handleSelectBarangay(e.target.value)}
          className={`${
            size === 'desktop' ? 'mt-2 h-[54px] px-4 text-[14px]' : 'mt-1.5 h-[48px] px-3.5 text-[12.5px]'
          } w-full rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] font-medium text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30`}
        >
          {BARANGAY_PROFILES.map((p) => (
            <option key={p.id} value={p.id}>
              {p.fullLabel}
              {p.coverage === 'primary' ? (isFil ? ' (Pangunahin)' : ' (Primary)') : ''}
            </option>
          ))}
        </select>
      </div>
    ) : null;

  const totalOcc = shelters.reduce((sum, s) => sum + s.occupancy, 0);
  const totalCap = shelters.reduce((sum, s) => sum + s.capacity, 0);
  const totalPct = Math.round((totalOcc / Math.max(1, totalCap)) * 100);
  const activeIncidentsCount = incidents.filter((i) => !i.mergedIntoCode).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedRole === 'resident') {
      handleOpenResidentPortal();
      return;
    }
    signInStaffRole(selectedRole, email, isBarangayRole ? loginBarangayId : undefined);
    navigate(
      selectedRole === 'system_admin'
        ? '/admin/system'
        : selectedRole === 'cdrrmo'
          ? '/cdrrmo/dashboard'
          : selectedRole === 'barangay_admin'
            ? '/bdrrmc/advisories'
            : '/barangay/dashboard',
    );
  };

  const handleOpenResidentPortal = () => {
    signOutStaff();
    navigate('/');
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-clip">
      <AtmosphericBackdrop
        variant="storm"
        alertLevel={advisory.level}
        theme={theme}
      />

      {/* Floating Language & Theme Pills Top-Right */}
      <div className="fixed right-5 top-5 z-30 flex items-center gap-2">
        <button
          type="button"
          onClick={toggleLang}
          aria-label="Toggle EN or FIL"
          className={`btn-tactile flex h-[38px] min-w-[44px] items-center justify-center rounded-full px-3 text-[11.5px] font-semibold ${
            isFil
              ? 'bg-white text-[#0f2d4a] shadow-xs'
              : 'liquid-glass-header-pill text-white'
          }`}
        >
          {isFil ? 'FIL' : 'EN'}
        </button>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle Theme"
          className="liquid-glass-header-pill btn-tactile flex h-[38px] w-[38px] items-center justify-center rounded-full text-white"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4" strokeWidth={1.7} />
          ) : (
            <Moon className="h-4 w-4" strokeWidth={1.7} />
          )}
        </button>
      </div>

      <main className="relative z-10 w-full">
      {/* ====================================================================
          MOBILE VIEW (< 1024px) — Exact Penpot 02A 06 / Staff Sign-In
          ==================================================================== */}
      <div className="mx-auto w-full max-w-[430px] px-[20px] pb-10 pt-[74px] lg:hidden">
        <m.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
          className="flex w-full flex-col items-center rounded-[28px] border border-white/85 bg-white/95 px-5 py-4 text-center shadow-[0_18px_40px_-8px_rgba(15,35,60,0.3)] backdrop-blur-xl dark:border-white/15 dark:bg-[#f8fafc]/95"
        >
          <AlertayoLogoLockup variant="mobile" bare />
          <div className="mt-2 h-px w-20 bg-[#1b2e43]/15" />
          <p className="mt-2 font-display text-[13px] font-bold text-[#1b2e43]">
            Alerto tayo. Aksyon tayo.
          </p>
          <p className="mt-0.5 text-[11.5px] font-medium text-[#475569]">
            San Pedro City Barangays &amp; CDRRMO
          </p>
        </m.div>

        {/* Official Staff Sign-In Card (Exact Penpot 346x396px r=30) */}
        <m.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
          className="liquid-glass-card mt-6 rounded-[30px] p-5"
        >
          <h2 className="font-display text-[20px] font-semibold text-[var(--color-text-primary)]">
            {isFil ? 'Pag-login ng mga Opisyal' : 'Official Staff Sign-In'}
          </h2>
          <p className="mt-1 text-[12px] text-[var(--color-text-muted)]">
            {isFil
              ? 'Piliin ang inyong tungkulin sa ibaba at pindutin ang Mag-login.'
              : 'Choose your role below, then tap Sign In.'}
          </p>

          {/* 1-Tap 5-Portal Switcher (Resident No-Login + 4 LGU Staff Roles) */}
          <div className="mt-3.5 grid grid-cols-2 gap-1.5 rounded-[18px] bg-[var(--color-surface-pill)] p-1.5">
            {(
              [
                { id: 'resident', label: isFil ? 'Residente (No Login)' : 'Resident (No Login)' },
                { id: 'tanod', label: 'Barangay Tanod' },
                { id: 'barangay_admin', label: 'BDRRMC Admin' },
                { id: 'cdrrmo', label: 'San Pedro CDRRMO' },
                { id: 'system_admin', label: 'System Admin' },
              ] as const
            ).map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectRole(item.id)}
                className={`btn-tactile h-[34px] rounded-full text-[11px] font-semibold transition-colors ${
                  idx === 0 ? 'col-span-2' : ''
                } ${
                  selectedRole === item.id
                    ? 'bg-[#0f2d4a] text-white dark:bg-white dark:text-[#0f172a]'
                    : 'text-[var(--color-text-muted)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {selectedRole === 'resident' ? (
            <div className="mt-4 space-y-3.5 rounded-[20px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-4">
              <div className="flex items-center gap-2 font-display text-[14px] font-semibold text-[var(--color-text-primary)]">
                <Users className="h-4 w-4 text-[#1d4ed8] dark:text-[#60a5fa]" />
                <span>{isFil ? 'Walang Login para sa Residente' : 'Residents Don’t Need to Sign In'}</span>
              </div>
              <p className="text-[12px] leading-relaxed text-[var(--color-text-muted)]">
                {isFil
                  ? 'Hindi kailangan ng password ng mga residente upang mabilis makakita ng babala, safe routes, at humingi ng tulong sa oras ng bagyo.'
                  : 'Residents never need a password so families can immediately view flood alerts, safe routes, and request rescue during a typhoon.'}
              </p>
              <button
                type="button"
                onClick={handleOpenResidentPortal}
                className="btn-tactile flex h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#1d4ed8] text-[13.5px] font-semibold text-white hover:bg-[#1e40af]"
              >
                <span>{isFil ? 'Buksan ang Resident Portal' : 'Enter Resident Portal'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          ) : (
          <div className="mt-4 space-y-3.5">
            {renderBarangayField('mobile')}
            <div>
              <label className="text-[12px] font-medium text-[var(--color-text-muted)]">
                Official Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 h-[48px] w-full rounded-[16px] border border-[#1d4ed8]/85 bg-[var(--color-surface-input)] px-3.5 text-[12.5px] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
              />
            </div>

            <div>
              <label className="text-[12px] font-medium text-[var(--color-text-muted)]">
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-[48px] w-full rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] pl-3.5 pr-14 text-[13.5px] font-medium text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="btn-tactile absolute right-3 top-1/2 -translate-y-1/2 text-[12px] font-medium text-[#1d4ed8] dark:text-[#60a5fa]"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 pt-0.5">
              <input
                type="checkbox"
                checked={keepSignedIn}
                onChange={(e) => setKeepSignedIn(e.target.checked)}
                className="h-4 w-4 rounded accent-[#0f2d4a]"
              />
              <span className="text-[12px] text-[var(--color-text-muted)]">
                Keep Barangay Hall terminal signed in
              </span>
            </label>

            <button
              type="submit"
              className="btn-tactile mt-1 flex h-[52px] w-full items-center justify-center rounded-full bg-[#0f2d4a] text-[14px] font-semibold text-white hover:bg-[#163a5f] dark:bg-white dark:text-[#0f172a]"
            >
              {isFil ? 'Pumasok sa Portal' : 'Sign In to Command Portal'}
            </button>

            <p className="flex items-center justify-center gap-1.5 pt-1 text-center text-[11px] text-[var(--color-text-muted)]">
              <Lock className="h-3 w-3 shrink-0" />
              <span>
                {isFil
                  ? 'Protektado ng RA 10173 (Data Privacy Law) • Ligtas ang impormasyon ng residente'
                  : 'Protected under PH Data Privacy Act (RA 10173) • Keeps resident info private'}
              </span>
            </p>
          </div>
          )}
        </m.form>

        {/* Live Public Banner Preview (Cards) Carousel replacing static Orange Rainfall */}
        <LiveBannerCarousel
          advisory={advisory}
          advisoryFeed={advisoryFeed}
          lang={lang}
          heading={isFil ? 'Live na Opisyal na Babala' : 'Latest Official Advisories'}
          compact
          className="mt-4"
        />

        {/* Quick Telemetry Snapshot (Active Queue & Evacuees) */}
        <div className="mt-3.5 grid grid-cols-2 gap-3">
          <div className="liquid-glass-card rounded-[20px] p-3.5">
            <div className="text-[11px] font-medium text-[var(--color-text-muted)]">
              Active Queue
            </div>
            <div className="mt-1 font-display text-[16px] font-semibold text-[var(--color-text-primary)] tabular-nums">
              {activeIncidentsCount} Incidents
            </div>
          </div>
          <div className="liquid-glass-card rounded-[20px] p-3.5">
            <div className="text-[11px] font-medium text-[var(--color-text-muted)]">
              Evacuees
            </div>
            <div className="mt-1 font-display text-[16px] font-semibold text-[var(--color-success)] tabular-nums">
              {totalOcc} / {totalCap}
            </div>
          </div>
        </div>

        {/* Public Resident Back Pill (Exact Penpot 346x54 r=999) */}
        <button
          type="button"
          onClick={handleOpenResidentPortal}
          className="liquid-glass-card btn-tactile mt-4 flex h-[54px] w-full items-center justify-center rounded-full text-[12px] font-semibold text-[#1d4ed8] dark:text-[#60a5fa]"
        >
          {isFil
            ? 'Residente ka ba? Tingnan ang Live na Babala (Walang Login)'
            : 'Public Resident? View Live Alerts (No Login)'}
        </button>
      </div>

      {/* ====================================================================
          DESKTOP VIEW (>= 1024px) — Exact Penpot 02B 1440x960 Staff Sign-In
          ==================================================================== */}
      <div className="mx-auto hidden min-h-screen w-full max-w-[1440px] grid-cols-[584px_600px] items-start justify-between gap-12 px-20 py-16 lg:grid">
        {/* Left Brand & Live Telemetry Column */}
        <div className="flex flex-col gap-6">
          {/* Unified Full-Width Hero Brand Card (aligned flush with cards below + ultra-readable text) */}
          <section className="relative overflow-hidden rounded-[30px] border border-white/85 bg-white/95 px-8 py-6 shadow-[0_20px_48px_-10px_rgba(15,35,60,0.3)] backdrop-blur-xl dark:border-white/20 dark:bg-[#f8fafc]/95">
            <div className="absolute right-6 top-6 opacity-90">
              <StormOrb size={44} />
            </div>
            <div className="flex flex-col items-center text-center">
              <AlertayoLogoLockup variant="desktop" bare />
              <h1 className="sr-only">ALERTAYO — Disaster Preparedness &amp; Weather Alert</h1>
              <div className="mt-1 h-px w-24 bg-[#1b2e43]/15" />
              <p className="mt-3 font-display text-[16.5px] font-bold tracking-[-0.01em] text-[#1b2e43]">
                Alerto tayo. Aksyon tayo.
              </p>
              <p className="mt-1.5 max-w-[460px] text-[13.5px] font-medium leading-relaxed text-[#334155]">
                Unified typhoon early-warning, incident triage, and evacuation coordination platform for {BARANGAY_PROFILES.map((p) => p.officialName).join(', ')} &amp; San Pedro City DRRMO.
              </p>
            </div>
          </section>

          {/* Live Public Banner Preview (Cards) Carousel replacing static Orange Rainfall */}
          <LiveBannerCarousel
            advisory={advisory}
            advisoryFeed={advisoryFeed}
            lang={lang}
            heading={isFil ? 'Live na Opisyal na Babala' : 'Latest Official Advisories'}
          />

          {/* Two 280x162 KPI Cards */}
          <div className="grid grid-cols-2 gap-6">
            <div className="liquid-glass-card rounded-[28px] p-6">
              <div className="text-[13px] font-medium text-[var(--color-text-muted)]">
                Active Shelters
              </div>
              <div className="mt-2 font-display tabular-nums text-[28px] font-semibold text-[var(--color-text-primary)]">
                {totalOcc} / {totalCap}
              </div>
              <div className="mt-2 text-[12px] font-medium text-[var(--color-success)]">
                {totalPct}% Capacity • 3 Centers Open
              </div>
            </div>

            <div className="liquid-glass-card rounded-[28px] p-6">
              <div className="text-[13px] font-medium text-[var(--color-text-muted)]">
                {isFil ? 'Batas sa Privacy (RA 10173)' : 'Resident Privacy Law'}
              </div>
              <div className="mt-2 font-display text-[26px] font-semibold text-[var(--color-text-primary)]">
                RA 10173
              </div>
              <div className="mt-2 text-[11.5px] leading-snug font-medium text-[#1d4ed8] dark:text-[#60a5fa]">
                {isFil
                  ? 'Pinoprotektahan ang pangalan, numero at address ng mga residente — staff lang ang nakakakita.'
                  : 'Keeps resident names, phone numbers & addresses strictly confidential — authorized staff only.'}
              </div>
            </div>
          </div>

          {/* Hybrid Emergency Coexistence Card (584x116 r=26) */}
          <div className="liquid-glass-card rounded-[26px] p-6">
            <div className="flex items-center gap-2 font-display text-[15px] font-semibold text-[var(--color-text-primary)]">
              <Radio className="h-4 w-4 text-[#1d4ed8] dark:text-[#60a5fa]" />
              <span>Hybrid Emergency Coexistence</span>
            </div>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--color-text-muted)]">
              Designed to operate seamlessly alongside physical sirens, barangay megaphones, two-way radios, and patrolling tanods during power blackouts.
            </p>
          </div>
        </div>

        {/* Right Sign-In Column (600px wide) */}
        <div className="flex flex-col gap-6">
          <form
            onSubmit={handleSubmit}
            className="liquid-glass-card rounded-[34px] p-11"
          >
            <h2 className="font-display text-[28px] font-bold text-[var(--color-text-primary)]">
              {isFil ? 'Pag-login ng mga Opisyal' : 'Official Staff Sign-In'}
            </h2>
            <p className="mt-1.5 text-[14px] text-[var(--color-text-muted)]">
              {isFil
                ? 'Piliin ang inyong tungkulin sa barangay o sa San Pedro CDRRMO.'
                : 'Choose your barangay or San Pedro City DRRM role below.'}
            </p>

            {/* 1-Tap 5-Portal Switcher (Resident No-Login + 4 Verified LGU Roles) */}
            <div className="mt-5 grid grid-cols-5 gap-1 rounded-full bg-[var(--color-surface-pill)] p-1">
              {(
                [
                  { id: 'resident', label: 'Resident' },
                  { id: 'tanod', label: 'Tanod' },
                  { id: 'barangay_admin', label: 'BDRRMC' },
                  { id: 'cdrrmo', label: 'CDRRMO' },
                  { id: 'system_admin', label: 'SysAdmin' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectRole(item.id)}
                  className={`btn-tactile h-[38px] rounded-full text-[11.5px] font-semibold transition-colors ${
                    selectedRole === item.id
                      ? 'bg-[#0f2d4a] text-white dark:bg-white dark:text-[#0f172a]'
                      : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {selectedRole === 'resident' ? (
              <div className="mt-7 space-y-5 rounded-[24px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-6">
                <div className="flex items-center gap-2.5 font-display text-[18px] font-semibold text-[var(--color-text-primary)]">
                  <Users className="h-5 w-5 text-[#1d4ed8] dark:text-[#60a5fa]" />
                  <span>
                    {isFil ? 'Buksan ang Resident Portal (Walang Login)' : 'Resident Portal (No Login Needed)'}
                  </span>
                </div>
                <p className="text-[13.5px] leading-relaxed text-[var(--color-text-muted)]">
                  {isFil
                    ? 'Hindi kailangan ng email o password ng mga residente. Direktang makikita ang live alerts, ligtas na ruta, mga bukas na evacuation center, at puwedeng magpadala ng emergency report agad.'
                    : 'Public residents never need an account or password so they can access flood alerts, safe evacuation routes, shelter availability, and emergency reporting in seconds.'}
                </p>
                <button
                  type="button"
                  onClick={handleOpenResidentPortal}
                  className="btn-tactile flex h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#1d4ed8] text-[15px] font-semibold text-white hover:bg-[#1e40af]"
                >
                  <span>{isFil ? 'Pumunta sa Live Alerts' : 'Enter Public Live Alerts'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            ) : (
            <div className="mt-7 space-y-5">
              {renderBarangayField('desktop')}
              <div>
                <label className="text-[13px] font-medium text-[var(--color-text-muted)]">
                  Official Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-2 h-[54px] w-full rounded-[16px] border border-[#1d4ed8]/85 bg-[var(--color-surface-input)] px-4 text-[14px] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
                />
              </div>

              <div>
                <label className="text-[13px] font-medium text-[var(--color-text-muted)]">
                  Password
                </label>
                <div className="relative mt-2">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-[54px] w-full rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] pl-4 pr-16 text-[15px] font-medium text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="btn-tactile absolute right-4 top-1/2 flex -translate-y-1/2 items-center gap-1 text-[13px] font-medium text-[#1d4ed8] dark:text-[#60a5fa]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                    <span>{showPassword ? 'Hide' : 'Show'}</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[var(--color-text-muted)]">
                  <input
                    type="checkbox"
                    checked={keepSignedIn}
                    onChange={(e) => setKeepSignedIn(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#0f2d4a]"
                  />
                  <span>Keep Barangay Hall terminal signed in</span>
                </label>
                <span className="text-[13px] font-medium text-[#1d4ed8] dark:text-[#60a5fa]">
                  Need access?
                </span>
              </div>

              <button
                type="submit"
                className="btn-tactile mt-2 flex h-[56px] w-full items-center justify-center rounded-full bg-[#0f2d4a] text-[15px] font-semibold text-white hover:bg-[#163a5f] dark:bg-white dark:text-[#0f172a]"
              >
                {isFil ? 'Pumasok sa Portal' : 'Sign In to Command Portal'}
              </button>

              <div className="border-t border-[var(--color-border-subtle)] pt-5 text-center text-[12px] text-[var(--color-text-muted)]">
                <ShieldCheck className="mr-1.5 inline h-4 w-4 text-[var(--color-success)]" />
                Authorized LGU Personnel Only • Protected under RA 10173 (PH Data Privacy Act) so resident details stay private.
              </div>
            </div>
            )}
          </form>

          {/* Resident Zero-Login Callout Card (600x198 r=32) */}
          <section className="liquid-glass-card rounded-[32px] p-9">
            <h3 className="font-display text-[18px] font-semibold text-[var(--color-text-primary)]">
              Are you a {activeBarangay.officialName} Resident?
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-[var(--color-text-muted)]">
              Residents never need an account to view typhoon alerts, find open shelters &amp; safe routes, submit emergency requests, or track live responder updates.
            </p>
            <button
              type="button"
              onClick={handleOpenResidentPortal}
              className="btn-tactile mt-5 flex h-[44px] items-center justify-center rounded-full bg-[#eff6ff] px-7 text-[13px] font-semibold text-[#1d4ed8] hover:bg-[#dbeafe] dark:bg-white/10 dark:text-[#60a5fa]"
            >
              Open Public Live Alerts (No Login)
            </button>
          </section>
        </div>
      </div>
      </main>
    </div>
  );
};
