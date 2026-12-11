import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, m } from 'motion/react';
import {
  AlertTriangle,
  BookOpen,
  CloudSun,
  HelpCircle,
  Home,
  MapPin,
  Moon,
  Radio,
  RotateCcw,
  SearchCheck,
  Shield,
  Sun,
  WifiOff,
  X,
} from 'lucide-react';
import { AppMark } from '../brand/AppMark';
import { AtmosphericBackdrop } from '../atmosphere/AtmosphericBackdrop';
import { QuickGuideSheet } from '../accessibility/QuickGuideSheet';
import { BarangaySwitcher } from '../barangay/BarangaySwitcher';
import { getCopy } from '../../data/i18n';
import { useActiveBarangay } from '../../hooks/useActiveBarangay';
import { useAlertayoStore } from '../../store/useAlertayoStore';

interface ResidentShellProps {
  backdropVariant: 'storm' | 'calm';
  hideChrome?: boolean;
  children: React.ReactNode;
}

const SPRING_PILL = { type: 'spring' as const, bounce: 0, duration: 0.36 };

export const ResidentShell: React.FC<ResidentShellProps> = ({
  backdropVariant,
  hideChrome = false,
  children,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [guideOpen, setGuideOpen] = useState(false);
  const {
    theme,
    lang,
    textScale,
    batterySaver,
    isOffline,
    calmMode,
    advisory,
    toasts,
    toggleTheme,
    toggleLang,
    toggleTextScale,
    dismissToast,
  } = useAlertayoStore();

  const barangay = useActiveBarangay();
  const t = getCopy(lang, barangay);
  const activeAlertLevel = calmMode ? 'normal' : advisory.level;
  const isHomeOrReport = location.pathname === '/' || location.pathname === '/report';

  const desktopNavItems = [
    { to: '/', label: t.nav.home },
    { to: '/map', label: t.nav.map },
    { to: '/report', label: t.nav.report },
    { to: '/track', label: t.nav.track },
    { to: '/preparedness', label: t.nav.preparedness },
  ];

  const mobileDockItems = [
    { to: '/', label: t.nav.home, icon: Home },
    { to: '/map', label: t.nav.map, icon: MapPin },
    { to: '/track', label: t.nav.track, icon: SearchCheck },
    { to: '/preparedness', label: t.nav.preparedness, icon: BookOpen },
  ];

  if (hideChrome) {
    return (
      <div className="min-h-screen w-full bg-[#f8fafc] text-[#0f172a]">
        {children}
      </div>
    );
  }

  return (
    <div className="relative min-h-screen w-full overflow-x-clip">
      <AtmosphericBackdrop
        variant={backdropVariant}
        alertLevel={activeAlertLevel}
        theme={theme}
        batterySaver={batterySaver}
      />

      {/* ================================================================
          DESKTOP TOP LIQUID GLASS HEADER (Exact Penpot 1440px Spec)
          ================================================================ */}
      <header className="relative z-30 mx-auto hidden w-full max-w-[1440px] items-center justify-between px-12 pt-[26px] pb-2 lg:flex">
        {/* Left Brand Lockup + Barangay Switcher */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            aria-label="ALERTAYO Home"
            className="btn-tactile focus:outline-none"
          >
            <AppMark size={40} />
          </button>
          <div>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="btn-tactile block font-display text-[19px] font-bold leading-tight tracking-[-0.02em] text-white focus:outline-none"
            >
              ALERTAYO
            </button>
            <BarangaySwitcher
              tone="header"
              full
              className="mt-0.5 text-[11px] font-normal text-[#e0f2fe]"
            />
          </div>
        </div>

        {/* Center Floating Glass Navigation Pill Bar (Penpot 616x48px) */}
        <nav
          aria-label="Primary resident navigation"
          className="liquid-glass-header-pill flex h-[48px] items-center gap-1.5 rounded-full p-1.5"
        >
          {desktopNavItems.map((item) => {
            const active =
              item.to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.to);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={`btn-tactile relative flex h-[36px] items-center justify-center rounded-full px-4 text-[12.5px] whitespace-nowrap transition-colors ${
                  active
                    ? 'font-semibold text-[#0f2d4a]'
                    : 'font-medium text-white/95 hover:text-white'
                }`}
              >
                {active && (
                  <m.span
                    layoutId="desktop-nav-pill"
                    transition={SPRING_PILL}
                    className="absolute inset-0 rounded-full bg-white/95 shadow-sm"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Right Utility Glass Pills (EN/FIL, A+, Theme, Staff) */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleLang}
            aria-label="Toggle language English or Filipino"
            className={`btn-tactile flex h-[40px] min-w-[54px] items-center justify-center rounded-full px-3 text-[12px] font-semibold ${
              lang === 'fil'
                ? 'bg-white text-[#0f2d4a] shadow-sm'
                : 'liquid-glass-header-pill text-white hover:bg-white/30'
            }`}
          >
            {lang === 'en' ? 'EN' : 'FIL'}
          </button>

          <button
            type="button"
            onClick={toggleTextScale}
            aria-label="Toggle A+ Easy-Read Big Text"
            aria-pressed={textScale === 'large'}
            title={lang === 'fil' ? 'Palakihin ang letra (A+)' : 'Toggle large text (A+)'}
            className={`btn-tactile flex h-[40px] w-[44px] items-center justify-center rounded-full text-[12px] font-bold ${
              textScale === 'large'
                ? 'bg-[#1d4ed8] text-white shadow-sm ring-2 ring-white/50'
                : 'liquid-glass-header-pill text-white hover:bg-white/30'
            }`}
          >
            A+
          </button>

          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            aria-label={lang === 'fil' ? 'Buksan ang mabilis na gabay' : 'Open quick how-to guide'}
            title={lang === 'fil' ? 'Gabay sa paggamit' : 'How to use this screen'}
            className="liquid-glass-header-pill btn-tactile flex h-[40px] w-[42px] items-center justify-center rounded-full text-white hover:bg-white/30"
          >
            <HelpCircle className="h-4 w-4" strokeWidth={1.7} />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Neutral Dark Mode'}
            className="liquid-glass-header-pill btn-tactile flex h-[40px] w-[42px] items-center justify-center rounded-full text-white hover:bg-white/30"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" strokeWidth={1.6} />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.6} />
            )}
          </button>

          <button
            type="button"
            onClick={() => navigate('/login')}
            className="liquid-glass-header-pill btn-tactile flex h-[40px] items-center justify-center rounded-full px-5 text-[12px] font-semibold text-white hover:bg-white/30"
          >
            {t.nav.staff}
          </button>
        </div>
      </header>

      {/* ================================================================
          MOBILE TOP HEADER (Exact Penpot 390px Spec)
          ================================================================ */}
      <header className="relative z-30 mx-auto flex w-full max-w-[430px] items-center justify-between px-[20px] pt-[20px] pb-1 lg:hidden">
        {/* Left: Compact App Mark + Offline Indicator */}
        <button
          type="button"
          onClick={() => navigate('/')}
          aria-label="ALERTAYO Home"
          className="btn-tactile flex items-center gap-2"
        >
          <AppMark size={30} />
          {isOffline && (
            <span className="flex items-center gap-1 rounded-full bg-[#fef3c7]/95 px-2 py-0.5 text-[10px] font-semibold text-[#b45309]">
              <WifiOff className="h-3 w-3" strokeWidth={1.8} />
              Offline
            </span>
          )}
        </button>

        {/* Center: Barangay Switcher Pill */}
        <BarangaySwitcher
          tone="header"
          className="text-[13px] font-medium text-white drop-shadow-xs"
        />

        {/* Right: EN/FIL, A+, Dark Mode Pills (Matching Penpot 36x34px pill rhythm) */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleLang}
            aria-label="Toggle EN or FIL"
            className={`btn-tactile flex h-[34px] min-w-[36px] items-center justify-center rounded-full px-2 text-[11px] font-semibold ${
              lang === 'fil'
                ? 'bg-white text-[#0f2d4a] shadow-xs'
                : 'liquid-glass-header-pill text-white'
            }`}
          >
            {lang === 'en' ? 'EN' : 'FIL'}
          </button>

          <button
            type="button"
            onClick={toggleTextScale}
            aria-label="Toggle A+ Large Text"
            className={`btn-tactile flex h-[34px] min-w-[34px] items-center justify-center rounded-full px-2 text-[11px] font-bold ${
              textScale === 'large'
                ? 'bg-[#1d4ed8] text-white shadow-xs'
                : 'liquid-glass-header-pill text-white'
            }`}
          >
            A+
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle Theme"
            className="liquid-glass-header-pill btn-tactile flex h-[34px] w-[34px] items-center justify-center rounded-full text-white"
          >
            {theme === 'dark' ? (
              <Sun className="h-3.5 w-3.5" strokeWidth={1.6} />
            ) : (
              <Moon className="h-3.5 w-3.5" strokeWidth={1.6} />
            )}
          </button>

          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            aria-label={lang === 'fil' ? 'Gabay' : 'Quick Guide'}
            title={lang === 'fil' ? 'Gabay sa paggamit' : 'How to use'}
            className="liquid-glass-header-pill btn-tactile flex h-[34px] w-[34px] items-center justify-center rounded-full text-white"
          >
            <HelpCircle className="h-3.5 w-3.5" strokeWidth={1.7} />
          </button>

          <button
            type="button"
            onClick={() => navigate('/login')}
            aria-label="Official Staff Sign-In"
            title="Official Staff Sign-In"
            className="liquid-glass-header-pill btn-tactile flex h-[34px] w-[34px] items-center justify-center rounded-full text-white"
          >
            <Shield className="h-3.5 w-3.5" strokeWidth={1.7} />
          </button>
        </div>
      </header>

      {/* Main Page Content */}
      <main className="easy-read-scope relative z-10 mx-auto w-full max-w-[430px] px-[20px] pb-[118px] lg:max-w-[1440px] lg:px-12 lg:pb-12">
        {children}
      </main>

      {/* ================================================================
          MOBILE FLOATING PILL DOCK + EMERGENCY SOS BUTTON (Exact Penpot 01A)
          ================================================================ */}
      <nav
        aria-label="Mobile resident navigation"
        className="fixed inset-x-0 bottom-[18px] z-40 mx-auto flex w-full max-w-[390px] items-center justify-between gap-3 px-[20px] lg:hidden"
      >
        {/* 270x68px Frosted Floating Pill Dock */}
        <div className="liquid-glass-dock flex h-[64px] flex-1 items-center justify-around rounded-full px-2.5">
          {mobileDockItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.to);

            return (
              <NavLink
                key={item.to}
                to={item.to}
                aria-label={item.label}
                className="btn-tactile relative flex h-[44px] w-[44px] items-center justify-center rounded-full"
              >
                {active && (
                  <m.span
                    layoutId="mobile-dock-pill"
                    transition={SPRING_PILL}
                    className="absolute inset-0 rounded-full bg-[#0f2d4a]/10 dark:bg-white/14"
                  />
                )}
                <Icon
                  className={`relative z-10 h-[20px] w-[20px] transition-colors ${
                    active
                      ? 'text-[#0f2d4a] dark:text-white'
                      : 'text-[#64748b] dark:text-[#939fae]'
                  }`}
                  strokeWidth={active ? 2 : 1.5}
                />
              </NavLink>
            );
          })}
        </div>

        {/* 64x64px Detached Circular Report / SOS FAB */}
        <button
          type="button"
          onClick={() => navigate('/report')}
          aria-label={t.nav.report}
          className={`btn-tactile flex h-[64px] w-[64px] shrink-0 items-center justify-center rounded-full transition-all ${
            isHomeOrReport
              ? 'btn-emergency-cta border border-white/35'
              : 'liquid-glass-dock text-[#dc2626] dark:text-[#f87171]'
          }`}
        >
          {isHomeOrReport ? (
            <AlertTriangle className="h-[24px] w-[24px] text-white" strokeWidth={1.9} />
          ) : (
            <Radio className="h-[23px] w-[23px]" strokeWidth={1.8} />
          )}
        </button>
      </nav>

      {/* ================================================================
          FLOATING GLASS TOAST NOTIFICATIONS (Apple/Sonner Motion)
          ================================================================ */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-[14px] z-50 mx-auto flex max-w-[360px] flex-col gap-2 px-4 lg:left-auto lg:right-8 lg:top-[88px] lg:mx-0 lg:max-w-[380px]"
      >
        <AnimatePresence>
          {toasts.map((toast) => (
            <m.div
              key={toast.id}
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
              className="liquid-glass-card-strong pointer-events-auto flex items-start gap-3 rounded-[20px] px-4 py-3"
            >
              <div
                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                  toast.tone === 'success'
                    ? 'bg-[var(--color-success-soft)] text-[var(--color-success)]'
                    : toast.tone === 'warning'
                      ? 'bg-[var(--color-warning-soft)] text-[var(--color-warning-ink)]'
                      : toast.tone === 'danger'
                        ? 'bg-[var(--color-danger-soft)] text-[var(--color-danger-ink)]'
                        : 'bg-[var(--color-info-soft)] text-[var(--color-info)]'
                }`}
              >
                <CloudSun className="h-4 w-4" strokeWidth={1.8} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-[13px] font-semibold text-[var(--color-text-primary)]">
                  {toast.title}
                </p>
                {toast.subtitle && (
                  <p className="mt-0.5 text-[11.5px] leading-snug text-[var(--color-text-muted)]">
                    {toast.subtitle}
                  </p>
                )}
                {toast.onUndo && (
                  <button
                    type="button"
                    onClick={() => {
                      toast.onUndo?.();
                      dismissToast(toast.id);
                    }}
                    className="btn-tactile mt-2 inline-flex h-[28px] items-center gap-1 rounded-full bg-[#0f2d4a] px-3 text-[11px] font-semibold text-white dark:bg-white dark:text-[#0f172a]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>{toast.undoLabel ?? 'Undo'}</span>
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="btn-tactile rounded-full p-1 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </m.div>
          ))}
        </AnimatePresence>
      </div>

      <QuickGuideSheet open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
};
