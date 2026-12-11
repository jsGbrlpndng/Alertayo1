import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, m } from 'motion/react';
import {
  CloudSun,
  HelpCircle,
  LogOut,
  MapPin,
  Moon,
  RotateCcw,
  Sun,
  X,
} from 'lucide-react';
import { AppMark } from '../brand/AppMark';
import { BarangaySwitcher } from '../barangay/BarangaySwitcher';
import { useActiveBarangay } from '../../hooks/useActiveBarangay';
import { getIncidentSpotlight } from '../../utils/incidentSpotlight';
import { AtmosphericBackdrop } from '../atmosphere/AtmosphericBackdrop';
import { QuickGuideSheet } from '../accessibility/QuickGuideSheet';
import {
  DEFAULT_CDRRMO_USER,
  DEFAULT_SYSADMIN_USER,
  DEFAULT_TANOD_USER,
} from '../../data/seedData';
import { useAlertayoStore } from '../../store/useAlertayoStore';

interface ResponderShellProps {
  title: string;
  mobileSubline?: string;
  headerCenter?: React.ReactNode;
  children: React.ReactNode;
}

const SPRING_PILL = { type: 'spring' as const, bounce: 0, duration: 0.34 };

export const ResponderShell: React.FC<ResponderShellProps> = ({
  title,
  mobileSubline,
  headerCenter,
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
    advisory,
    staffUser,
    toasts,
    toggleTheme,
    toggleLang,
    toggleTextScale,
    signOutStaff,
    dismissToast,
  } = useAlertayoStore();

  const barangay = useActiveBarangay();
  const shellIncidents = useAlertayoStore((st) => st.incidents);
  const focusCode = getIncidentSpotlight(shellIncidents).focus?.trackingCode ?? '';
  const isSysAdminRoute = location.pathname.startsWith('/admin');
  const isCdrrmoRoute = location.pathname.startsWith('/cdrrmo');
  const isBdrrmcRoute = location.pathname.startsWith('/bdrrmc');
  const user =
    staffUser ??
    (isSysAdminRoute
      ? DEFAULT_SYSADMIN_USER
      : isCdrrmoRoute
        ? DEFAULT_CDRRMO_USER
        : DEFAULT_TANOD_USER);
  const isSysAdmin = isSysAdminRoute || user.role === 'system_admin';
  const isCdrrmo = !isSysAdmin && (isCdrrmoRoute || user.role === 'cdrrmo');
  const isAdmin = !isSysAdmin && !isCdrrmo && (isBdrrmcRoute || user.role === 'barangay_admin');
  const homePath = isSysAdmin
    ? '/admin/system'
    : isCdrrmo
      ? '/cdrrmo/dashboard'
      : isAdmin
        ? '/bdrrmc/advisories'
        : '/barangay/dashboard';

  const effectiveMobileSubline =
    mobileSubline ??
    (isSysAdmin
      ? 'RA 10173 & Master Governance'
      : isCdrrmo
        ? 'City Operations Hub • 27 Brgys'
        : isAdmin
          ? `${barangay.shortLabel} • Advisories`
          : `Tanod • ${barangay.shortLabel}`);

  const isFil = lang === 'fil';

  const desktopSidebarItems = isSysAdmin
    ? [
        {
          to: '/admin/system',
          label: isFil ? 'Mga Account at Papel' : 'Users & Roles',
          isActive: location.pathname === '/admin/system',
        },
        {
          to: '/admin/master',
          label: isFil ? 'Mga Shelter at Mapa' : 'Shelters & Maps',
          isActive: location.pathname === '/admin/master',
        },
        {
          to: '/admin/audit',
          label: isFil ? 'Rekord ng Privacy' : 'RA 10173 Audit Log',
          isActive: location.pathname === '/admin/audit',
        },
        {
          to: '/admin/health',
          label: isFil ? 'Kalusugan ng System' : 'System Health',
          isActive: location.pathname === '/admin/health',
        },
      ]
    : isCdrrmo
      ? [
          {
            to: '/cdrrmo/dashboard',
            label: isFil ? 'Kalagayan ng Lungsod' : 'City Situation Hub',
            isActive: location.pathname === '/cdrrmo/dashboard',
          },
          {
            to: '/cdrrmo/requests',
            label: isFil ? 'Hiling na Tulong' : 'Barangay Requests',
            isActive: location.pathname === '/cdrrmo/requests',
          },
          {
            to: '/cdrrmo/advisories',
            label: isFil ? 'Abiso sa Lungsod' : 'City Advisories',
            isActive: location.pathname === '/cdrrmo/advisories',
          },
          {
            to: '/cdrrmo/sitrep',
            label: isFil ? 'Opisyal na Ulat' : 'SitRep Export',
            isActive: location.pathname === '/cdrrmo/sitrep',
          },
          {
            to: '/cdrrmo/map',
            label: isFil ? 'Mapa ng Lungsod' : 'City Safe Map',
            isActive: location.pathname === '/cdrrmo/map',
          },
        ]
      : isAdmin
        ? [
            {
              to: '/bdrrmc/dashboard',
              label: isFil ? 'Mga Ulat (Queue)' : 'Incident Queue',
              isActive: location.pathname === '/bdrrmc/dashboard',
            },
            {
              to: `/bdrrmc/incidents/${focusCode}`,
              label: isFil ? 'Suriin at Magpadala' : 'Verify & Dispatch',
              isActive: location.pathname.startsWith('/bdrrmc/incidents'),
            },
            {
              to: '/bdrrmc/assisted-intake',
              label: isFil ? 'Walk-In / Radyo' : 'Walk-In / Radio',
              isActive: location.pathname === '/bdrrmc/assisted-intake',
            },
            {
              to: '/bdrrmc/shelters',
              label: isFil ? 'Shelters at Supply' : 'Shelters & Relief',
              isActive: location.pathname === '/bdrrmc/shelters',
            },
            {
              to: '/bdrrmc/advisories',
              label: isFil ? 'Abiso at Daan' : 'Advisories & Roads',
              isActive: location.pathname === '/bdrrmc/advisories',
            },
            {
              to: '/bdrrmc/map',
              label: isFil ? 'Mapa ng Barangay' : 'Barangay Safe Map',
              isActive: location.pathname === '/bdrrmc/map',
            },
          ]
        : [
            {
              to: '/barangay/dashboard',
              label: isFil ? 'Mga Ulat (Queue)' : 'Incident Queue',
              isActive: location.pathname === '/barangay/dashboard',
            },
            {
              to: `/barangay/incidents/${focusCode}`,
              label: isFil ? 'Suriin at Magpadala' : 'Verify & Dispatch',
              isActive: location.pathname.startsWith('/barangay/incidents'),
            },
            {
              to: '/barangay/assisted-intake',
              label: isFil ? 'Walk-In / Radyo' : 'Walk-In / Radio',
              isActive: location.pathname === '/barangay/assisted-intake',
            },
            {
              to: '/barangay/shelters',
              label: isFil ? 'Shelters at Supply' : 'Shelters & Relief',
              isActive: location.pathname === '/barangay/shelters',
            },
            {
              to: '/barangay/map',
              label: isFil ? 'Mapa ng Tanod' : 'Tactical Safe Map',
              isActive: location.pathname === '/barangay/map',
            },
          ];

  const mobileDockItems = isSysAdmin
    ? [
        {
          to: '/admin/system',
          label: isFil ? 'Users' : 'Users',
          isActive: location.pathname === '/admin/system',
        },
        {
          to: '/admin/master',
          label: isFil ? 'Shelters' : 'Master',
          isActive: location.pathname === '/admin/master',
        },
        {
          to: '/admin/audit',
          label: isFil ? 'Rekord' : 'Audit',
          isActive: location.pathname === '/admin/audit',
        },
        {
          to: '/admin/health',
          label: isFil ? 'System' : 'Health',
          isActive: location.pathname === '/admin/health',
        },
      ]
    : isCdrrmo
      ? [
          {
            to: '/cdrrmo/dashboard',
            label: isFil ? 'Lungsod' : 'City Hub',
            isActive: location.pathname === '/cdrrmo/dashboard',
          },
          {
            to: '/cdrrmo/requests',
            label: isFil ? 'Tulong' : 'Requests',
            isActive:
              location.pathname === '/cdrrmo/requests' ||
              location.pathname === '/cdrrmo/sitrep',
          },
          {
            to: '/cdrrmo/advisories',
            label: isFil ? 'Abiso' : 'Advisories',
            isActive: location.pathname === '/cdrrmo/advisories',
          },
          {
            to: '/cdrrmo/map',
            label: isFil ? 'Mapa' : 'Map',
            isActive: location.pathname === '/cdrrmo/map',
          },
        ]
      : isAdmin
        ? [
            {
              to: '/bdrrmc/dashboard',
              label: isFil ? 'Ulat' : 'Queue',
              isActive: location.pathname === '/bdrrmc/dashboard',
            },
            {
              to: '/bdrrmc/shelters',
              label: isFil ? 'Shelters' : 'Shelters',
              isActive: location.pathname === '/bdrrmc/shelters',
            },
            {
              to: '/bdrrmc/advisories',
              label: isFil ? 'Abiso' : 'Advisories',
              isActive: location.pathname === '/bdrrmc/advisories',
            },
            {
              to: '/bdrrmc/map',
              label: isFil ? 'Mapa' : 'Map',
              isActive: location.pathname === '/bdrrmc/map',
            },
          ]
        : [
            {
              to: '/barangay/dashboard',
              label: isFil ? 'Ulat' : 'Queue',
              isActive: location.pathname === '/barangay/dashboard',
            },
            {
              to: `/barangay/incidents/${focusCode}`,
              label: isFil ? 'Suriin' : 'Verify',
              isActive: location.pathname.startsWith('/barangay/incidents'),
            },
            {
              to: '/barangay/assisted-intake',
              label: isFil ? 'Desk' : 'Walk-In',
              isActive: location.pathname === '/barangay/assisted-intake',
            },
            {
              to: '/barangay/shelters',
              label: isFil ? 'Shelters' : 'Shelters',
              isActive: location.pathname === '/barangay/shelters',
            },
            {
              to: '/barangay/map',
              label: isFil ? 'Mapa' : 'Map',
              isActive: location.pathname === '/barangay/map',
            },
          ];

  const handleSignOut = () => {
    signOutStaff();
    navigate('/login');
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-clip">
      <AtmosphericBackdrop
        variant="storm"
        alertLevel={advisory.level}
        theme={theme}
        batterySaver={batterySaver}
      />

      {/* ================================================================
          MOBILE HEADER (Exact Penpot 02A 390px Spec)
          ================================================================ */}
      <header className="relative z-30 mx-auto flex w-full max-w-[430px] items-center justify-between px-[20px] pt-[18px] pb-1 lg:hidden">
        <button
          type="button"
          onClick={() => navigate(homePath)}
          className="btn-tactile flex min-w-0 items-center gap-2.5 text-left"
        >
          <AppMark size={34} />
          <div className="min-w-0">
            <div className="truncate font-display text-[14px] font-semibold leading-tight text-white">
              {isSysAdmin
                ? 'System Admin'
                : isCdrrmo
                  ? 'San Pedro CDRRMO'
                  : isAdmin
                    ? 'BDRRMC Admin'
                    : user.name}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5">
              <span
                className={`shrink-0 whitespace-nowrap rounded-full px-1.5 py-[1px] text-[8.5px] font-bold tracking-wide uppercase ${
                  isSysAdmin
                    ? 'bg-[#a78bfa]/25 text-[#ede9fe] ring-1 ring-[#a78bfa]/55'
                    : isCdrrmo
                      ? 'bg-[#38bdf8]/25 text-[#e0f2fe] ring-1 ring-[#38bdf8]/50'
                      : isAdmin
                        ? 'bg-[#fbbf24]/25 text-[#fef3c7] ring-1 ring-[#fbbf24]/50'
                        : 'bg-[#34d399]/25 text-[#d1fae5] ring-1 ring-[#34d399]/50'
                }`}
              >
                {isSysAdmin
                  ? 'Sys Admin'
                  : isCdrrmo
                    ? 'City EOC'
                    : isAdmin
                      ? 'Brgy'
                      : 'Tanod'}
              </span>
              <span className="truncate text-[10.5px] font-normal text-[#e0f2fe]">
                {effectiveMobileSubline
                  .replace(/^City EOC • /, '')
                  .replace(`${barangay.shortLabel} • `, '')}
              </span>
            </div>
          </div>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleLang}
            aria-label="Toggle language"
            className={`btn-tactile flex h-[34px] min-w-[36px] items-center justify-center rounded-full px-2 text-[11px] font-semibold ${
              lang === 'fil'
                ? 'bg-white text-[#0f2d4a]'
                : 'liquid-glass-header-pill text-white'
            }`}
          >
            {lang === 'en' ? 'EN' : 'FIL'}
          </button>

          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            aria-label={isFil ? 'Buksan ang Gabay' : 'Open Quick Guide'}
            title={isFil ? 'Gabay at Malaking Letra' : 'How-to Guide & Big Text'}
            className="liquid-glass-header-pill btn-tactile flex h-[34px] w-[34px] items-center justify-center rounded-full text-white"
          >
            <HelpCircle className="h-3.5 w-3.5" strokeWidth={1.7} />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="liquid-glass-header-pill btn-tactile flex h-[34px] w-[34px] items-center justify-center rounded-full text-white"
          >
            {theme === 'dark' ? (
              <Sun className="h-3.5 w-3.5" strokeWidth={1.7} />
            ) : (
              <Moon className="h-3.5 w-3.5" strokeWidth={1.7} />
            )}
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            aria-label="Sign Out"
            title={isFil ? 'Mag-logout' : 'Sign Out to Staff Login'}
            className="liquid-glass-header-pill btn-tactile flex h-[34px] w-[34px] items-center justify-center rounded-full text-white"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.7} />
          </button>
        </div>
      </header>

      {/* ================================================================
          DESKTOP COMMAND PORTAL LAYOUT (Exact Penpot 02B 1440x960 Spec)
          ================================================================ */}
      <div className="relative z-10 mx-auto w-full max-w-[430px] px-[20px] pb-[128px] lg:flex lg:max-w-[1440px] lg:gap-7 lg:px-8 lg:py-6">
        {/* Floating Left Liquid Glass Sidebar (Fits cleanly above fold on all desktop viewports) */}
        <aside className="liquid-glass-card-strong hidden w-[224px] shrink-0 flex-col justify-between self-start rounded-[32px] p-4 lg:sticky lg:top-6 lg:flex lg:h-[calc(100vh-48px)] lg:max-h-[880px] lg:min-h-[600px]">
          <div>
            {/* Brand Lockup */}
            <button
              type="button"
              onClick={() => navigate(homePath)}
              className="btn-tactile flex w-full items-center gap-3 px-2 py-2 text-left"
            >
              <AppMark size={38} />
              <div>
                <div className="font-display text-[17px] font-extrabold leading-tight tracking-[0.04em]">
                  <span className="text-[#9b0f18] dark:text-[#f87171]">ALERT</span>
                  <span className="text-[var(--color-text-primary)]">AY</span>
                  <span className="text-[#9b0f18] dark:text-[#f87171]">O</span>
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] font-semibold">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isSysAdmin
                        ? 'bg-[#7c3aed] dark:bg-[#a78bfa]'
                        : isCdrrmo
                          ? 'bg-[#0284c7] dark:bg-[#38bdf8]'
                          : isAdmin
                            ? 'bg-[#d97706] dark:bg-[#fbbf24]'
                            : 'bg-[#15803d] dark:bg-[#34d399]'
                    }`}
                  />
                  <span className="text-[var(--color-text-muted)]">
                    {isSysAdmin
                      ? 'System Admin'
                      : isCdrrmo
                        ? 'City EOC • CDRRMO'
                        : isAdmin
                          ? 'Brgy. BDRRMC Admin'
                          : 'Frontline Tanod'}
                  </span>
                </div>
              </div>
            </button>

            {/* Barangay scope: city roles can switch, barangay staff are locked */}
            <div className="mt-1 px-2 text-[11px] font-semibold text-[var(--color-text-secondary)]">
              <BarangaySwitcher tone="surface" full locked={!(isSysAdmin || isCdrrmo)} />
            </div>

            {/* Navigation Pills (Exact Penpot 192x42 r=16) */}
            <nav aria-label="Responder navigation" className="mt-7 space-y-2">
              {desktopSidebarItems.map((item) => {
                const active = item.isActive;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={`btn-tactile relative flex h-[42px] items-center rounded-[16px] px-4 text-[13px] transition-colors ${
                      active
                        ? 'font-semibold text-white dark:text-[#0f172a]'
                        : 'font-medium text-[var(--color-text-muted)] hover:bg-black/[0.03] hover:text-[var(--color-text-primary)] dark:hover:bg-white/[0.05]'
                    }`}
                  >
                    {active && (
                      <m.span
                        layoutId="tanod-sidebar-pill"
                        transition={SPRING_PILL}
                        className="absolute inset-0 rounded-[16px] bg-[#0f2d4a] dark:bg-white"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>

          {/* Bottom User Profile Card (Exact Penpot 192x96 r=22) */}
          <div className="rounded-[22px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-4">
            <div className="font-display text-[14px] font-semibold text-[var(--color-text-primary)]">
              {user.name}
            </div>
            <div className="mt-0.5 text-[11px] text-[var(--color-text-muted)]">
              {isSysAdmin
                ? 'San Pedro LGU • 2-Step Verified'
                : isCdrrmo
                  ? 'San Pedro City • 2-Step Verified'
                  : isAdmin
                    ? `${barangay.shortLabel} • 2-Step Verified`
                    : `${user.roleLabel} • ${user.barangayName}`}
            </div>
            <div className="mt-3 flex items-center justify-between">
              <button
                type="button"
                onClick={handleSignOut}
                className="btn-tactile text-[11px] font-semibold text-[var(--color-danger-ink)] hover:underline"
              >
                {isFil ? 'Mag-logout' : 'Sign Out'}
              </button>
              <span className="text-[10px] font-medium text-[var(--color-text-muted)]">
                {isFil ? 'Ligtas na Session' : 'Scoped Session'}
              </span>
            </div>
          </div>
        </aside>

        {/* Right Main Content Column */}
        <div className="min-w-0 flex-1">
          {/* Desktop Top Header Row */}
          <header className="mb-6 hidden items-center justify-between gap-4 pl-1 pt-2 lg:flex">
            <h1 className="font-display text-[25px] font-semibold tracking-[-0.02em] text-white drop-shadow-[0_1px_3px_rgba(15,45,74,0.3)]">
              {title}
            </h1>

            {headerCenter && <div className="shrink-0">{headerCenter}</div>}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleLang}
                aria-label="Toggle EN or FIL"
                className={`btn-tactile flex h-[40px] min-w-[54px] items-center justify-center rounded-full px-3 text-[12px] font-semibold ${
                  lang === 'fil'
                    ? 'bg-white text-[#0f2d4a]'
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
                title={isFil ? 'Palakihin ang letra (A+)' : 'Toggle large text (A+)'}
                className={`btn-tactile flex h-[40px] w-[44px] items-center justify-center rounded-full text-[12px] font-bold ${
                  textScale === 'large'
                    ? 'bg-[#1d4ed8] text-white ring-2 ring-white/50'
                    : 'liquid-glass-header-pill text-white hover:bg-white/30'
                }`}
              >
                A+
              </button>

              <button
                type="button"
                onClick={() => setGuideOpen(true)}
                aria-label={isFil ? 'Buksan ang Gabay' : 'Open Quick Guide'}
                title={isFil ? 'Paano gamitin' : 'How to use this screen'}
                className="liquid-glass-header-pill btn-tactile flex h-[40px] w-[42px] items-center justify-center rounded-full text-white hover:bg-white/30"
              >
                <HelpCircle className="h-4 w-4" strokeWidth={1.7} />
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle Dark or Light Mode"
                className="liquid-glass-header-pill btn-tactile flex h-[40px] w-[42px] items-center justify-center rounded-full text-white hover:bg-white/30"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4" strokeWidth={1.6} />
                ) : (
                  <Moon className="h-4 w-4" strokeWidth={1.6} />
                )}
              </button>

              <div className="liquid-glass-header-pill flex h-[40px] items-center gap-1.5 rounded-full px-4 text-[11px] font-semibold text-white">
                <MapPin className="h-3.5 w-3.5" strokeWidth={1.8} />
                <span>{isSysAdmin || isCdrrmo ? 'San Pedro' : user.barangayName}</span>
              </div>
            </div>
          </header>

          <main className="easy-read-scope">{children}</main>
        </div>
      </div>

      {/* ================================================================
          MOBILE FLOATING TEXT-PILL DOCK (Exact Penpot 02A 346x66px r=999)
          ================================================================ */}
      <nav
        aria-label="Mobile responder navigation"
        className="fixed inset-x-0 bottom-[16px] z-40 mx-auto w-full max-w-[390px] px-[18px] lg:hidden"
      >
        <div className="liquid-glass-dock flex h-[64px] w-full items-center justify-between gap-1 rounded-full p-2">
          {mobileDockItems.map((item) => {
            const active = item.isActive;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={`btn-tactile relative flex h-[44px] flex-1 items-center justify-center rounded-full px-1 text-[11.5px] transition-colors ${
                  active
                    ? 'font-semibold text-white dark:text-[#0f172a]'
                    : 'font-medium text-[#64748b] dark:text-[#939fae]'
                }`}
              >
                {active && (
                  <m.span
                    layoutId="tanod-mobile-dock"
                    transition={SPRING_PILL}
                    className="absolute inset-0 rounded-full bg-[#0f2d4a] dark:bg-white"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>

      {/* ================================================================
          FLOATING GLASS TOAST NOTIFICATIONS
          ================================================================ */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-[74px] z-50 mx-auto flex max-w-[360px] flex-col gap-2 px-4 lg:left-auto lg:right-8 lg:top-[84px] lg:mx-0 lg:max-w-[380px]"
      >
        <AnimatePresence>
          {toasts.map((toast) => (
            <m.div
              key={toast.id}
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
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
                aria-label="Dismiss"
                className="btn-tactile rounded-full p-1 text-[var(--color-text-muted)]"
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
