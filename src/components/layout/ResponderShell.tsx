import React, { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, m } from 'motion/react';
import {
  Activity,
  ChevronLeft,
  CloudSun,
  FileText,
  HelpCircle,
  Inbox,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  MapPin,
  MapPinned,
  Megaphone,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Radio,
  RotateCcw,
  ScrollText,
  Sun,
  Tent,
  Truck,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { AppMark } from '../brand/AppMark';
import { BarangaySwitcher } from '../barangay/BarangaySwitcher';
import { useActiveBarangay } from '../../hooks/useActiveBarangay';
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
  /** Shows a "← label" link above the title, for drill-down screens (e.g. an incident opened from the queue). */
  backTo?: { to: string; label: string };
  children: React.ReactNode;
}

const SPRING_PILL = { type: 'spring' as const, bounce: 0, duration: 0.34 };
const SIDEBAR_COLLAPSED_KEY = 'alertayo_sidebar_collapsed_v1';

export const ResponderShell: React.FC<ResponderShellProps> = ({
  title,
  mobileSubline,
  headerCenter,
  backTo,
  children,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [guideOpen, setGuideOpen] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const toggleCollapsed = () => {
    setCollapsed((c) => {
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, c ? '0' : '1');
      } catch {
        // ignore
      }
      return !c;
    });
  };
  const {
    theme,
    lang,
    textScale,
    batterySaver,
    advisory,
    staffUser,
    toasts,
    isOffline,
    offlineQueue,
    augmentationRequests,
    toggleTheme,
    toggleLang,
    toggleTextScale,
    signOutStaff,
    dismissToast,
  } = useAlertayoStore();

  const barangay = useActiveBarangay();
  const shellIncidents = useAlertayoStore((st) => st.incidents);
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
      ? 'Accounts, Maps & Privacy'
      : isCdrrmo
        ? 'City Operations Hub • 27 Brgys'
        : isAdmin
          ? `${barangay.shortLabel} • Advisories`
          : `Tanod • ${barangay.shortLabel}`);

  const isFil = lang === 'fil';

  const newReportCount = shellIncidents.filter((i) => i.status === 'received').length;
  const openRequestCount = augmentationRequests.filter((r) => r.status !== 'Delivered').length;

  type SidebarItem = {
    to: string;
    label: string;
    icon: LucideIcon;
    isActive: boolean;
    badge?: number;
  };
  type SidebarGroup = { title: string; items: SidebarItem[] };

  const path = location.pathname;
  const sidebarGroups: SidebarGroup[] = isSysAdmin
    ? [
        {
          title: isFil ? 'Pamahalaan' : 'Manage',
          items: [
            { to: '/admin/system', label: isFil ? 'Mga Account at Papel' : 'Users & Roles', icon: Users, isActive: path === '/admin/system' },
            { to: '/admin/master', label: isFil ? 'Mga Shelter at Mapa' : 'Shelters & Maps', icon: MapPinned, isActive: path === '/admin/master' },
          ],
        },
        {
          title: isFil ? 'Bantayan' : 'Oversight',
          items: [
            { to: '/admin/audit', label: isFil ? 'Rekord ng Aktibidad' : 'Activity Log', icon: ScrollText, isActive: path === '/admin/audit' },
            { to: '/admin/health', label: isFil ? 'Katayuan ng System' : 'System Status', icon: Activity, isActive: path === '/admin/health' },
          ],
        },
      ]
    : isCdrrmo
      ? [
          {
            title: isFil ? 'Bantayan' : 'Monitor',
            items: [
              { to: '/cdrrmo/dashboard', label: isFil ? 'Kalagayan ng Lungsod' : 'City Situation Hub', icon: LayoutDashboard, isActive: path === '/cdrrmo/dashboard' },
              { to: '/cdrrmo/map', label: isFil ? 'Mapa ng Lungsod' : 'City Safe Map', icon: MapIcon, isActive: path === '/cdrrmo/map' },
            ],
          },
          {
            title: isFil ? 'Makipag-ugnayan' : 'Coordinate',
            items: [
              { to: '/cdrrmo/requests', label: isFil ? 'Hiling ng Barangay' : 'Barangay Requests', icon: Truck, isActive: path === '/cdrrmo/requests', badge: openRequestCount },
              { to: '/cdrrmo/advisories', label: isFil ? 'Abiso sa Lungsod' : 'City Advisories', icon: Megaphone, isActive: path === '/cdrrmo/advisories' },
            ],
          },
          {
            title: isFil ? 'Mga Ulat' : 'Reports',
            items: [
              { to: '/cdrrmo/sitrep', label: isFil ? 'Situation Report' : 'Situation Reports', icon: FileText, isActive: path === '/cdrrmo/sitrep' },
            ],
          },
        ]
      : isAdmin
        ? [
            {
              title: isFil ? 'Tumugon' : 'Respond',
              items: [
                { to: '/bdrrmc/dashboard', label: isFil ? 'Mga Ulat' : 'Incident Queue', icon: Inbox, isActive: path === '/bdrrmc/dashboard' || path.startsWith('/bdrrmc/incidents'), badge: newReportCount },
                { to: '/bdrrmc/assisted-intake', label: isFil ? 'Walk-In / Radyo' : 'Walk-In / Radio', icon: Radio, isActive: path === '/bdrrmc/assisted-intake' },
              ],
            },
            {
              title: isFil ? 'Maghanda' : 'Prepare',
              items: [
                { to: '/bdrrmc/advisories', label: isFil ? 'Abiso at Daan' : 'Advisories & Roads', icon: Megaphone, isActive: path === '/bdrrmc/advisories' },
                { to: '/bdrrmc/shelters', label: isFil ? 'Shelters at Supply' : 'Shelters & Relief', icon: Tent, isActive: path === '/bdrrmc/shelters' },
                { to: '/bdrrmc/map', label: isFil ? 'Mapa ng Barangay' : 'Barangay Safe Map', icon: MapIcon, isActive: path === '/bdrrmc/map' },
              ],
            },
          ]
        : [
            {
              title: isFil ? 'Tumugon' : 'Respond',
              items: [
                { to: '/barangay/dashboard', label: isFil ? 'Mga Ulat' : 'Incident Queue', icon: Inbox, isActive: path === '/barangay/dashboard' || path.startsWith('/barangay/incidents'), badge: newReportCount },
                { to: '/barangay/assisted-intake', label: isFil ? 'Walk-In / Radyo' : 'Walk-In / Radio', icon: Radio, isActive: path === '/barangay/assisted-intake' },
              ],
            },
            {
              title: isFil ? 'Sa Field' : 'Field',
              items: [
                { to: '/barangay/shelters', label: isFil ? 'Shelters at Supply' : 'Shelters & Relief', icon: Tent, isActive: path === '/barangay/shelters' },
                { to: '/barangay/map', label: isFil ? 'Mapa ng Tanod' : 'Tactical Safe Map', icon: MapIcon, isActive: path === '/barangay/map' },
              ],
            },
          ];

  const roleLine = isSysAdmin
    ? 'System Admin • San Pedro LGU'
    : isCdrrmo
      ? 'CDRRMO • San Pedro City'
      : isAdmin
        ? `BDRRMC Admin • ${barangay.shortLabel}`
        : `${user.roleLabel}${user.badgeCode ? ` ${user.badgeCode}` : ''} • ${user.barangayName}`;
  const initials = user.name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]{2,}/.test(w))
    .map((w) => w[0].toUpperCase())
    .filter((_, i, arr) => i === 0 || i === arr.length - 1)
    .join('');
  const roleTint = isSysAdmin
    ? 'bg-[#ede9fe] text-[#6d28d9] dark:bg-[#7c3aed]/25 dark:text-[#ddd6fe]'
    : isCdrrmo
      ? 'bg-[#e0f2fe] text-[#0369a1] dark:bg-[#0284c7]/25 dark:text-[#bae6fd]'
      : isAdmin
        ? 'bg-[#fef3c7] text-[#b45309] dark:bg-[#d97706]/25 dark:text-[#fde68a]'
        : 'bg-[#dcfce7] text-[#15803d] dark:bg-[#15803d]/25 dark:text-[#bbf7d0]';

  const mobileDockItems = isSysAdmin
    ? [
        {
          to: '/admin/system',
          label: isFil ? 'Users' : 'Users',
          isActive: location.pathname === '/admin/system',
        },
        {
          to: '/admin/master',
          label: isFil ? 'Shelters' : 'Maps',
          isActive: location.pathname === '/admin/master',
        },
        {
          to: '/admin/audit',
          label: isFil ? 'Rekord' : 'Log',
          isActive: location.pathname === '/admin/audit',
        },
        {
          to: '/admin/health',
          label: isFil ? 'System' : 'Status',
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
              isActive:
                location.pathname === '/bdrrmc/dashboard' ||
                location.pathname.startsWith('/bdrrmc/incidents'),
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
              isActive:
                location.pathname === '/barangay/dashboard' ||
                location.pathname.startsWith('/barangay/incidents'),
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
    setConfirmSignOut(false);
    signOutStaff();
    navigate('/login');
  };

  useEffect(() => {
    if (!confirmSignOut) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmSignOut(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmSignOut]);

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
            onClick={() => setConfirmSignOut(true)}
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
        <aside
          aria-label={isFil ? 'Pangunahing menu' : 'Main menu'}
          className={`liquid-glass-card-strong hidden shrink-0 flex-col self-start rounded-[32px] transition-[width] duration-200 lg:sticky lg:top-6 lg:flex lg:h-[calc(100vh-48px)] lg:max-h-[900px] lg:min-h-[600px] ${
            collapsed ? 'w-[84px] p-3' : 'w-[248px] p-4'
          }`}
        >
          {/* Brand + collapse toggle */}
          <div className={`flex items-center ${collapsed ? 'flex-col gap-2' : 'justify-between gap-2'}`}>
            <button
              type="button"
              onClick={() => navigate(homePath)}
              title={isFil ? 'Bumalik sa simula' : 'Go to home screen'}
              className="btn-tactile flex min-w-0 items-center gap-3 rounded-[16px] px-1.5 py-1.5 text-left"
            >
              <AppMark size={collapsed ? 40 : 38} />
              {!collapsed && (
                <div className="min-w-0">
                  <div className="font-display text-[17px] font-extrabold leading-tight tracking-[0.04em]">
                    <span className="text-[#9b0f18] dark:text-[#f87171]">ALERT</span>
                    <span className="text-[var(--color-text-primary)]">AY</span>
                    <span className="text-[#9b0f18] dark:text-[#f87171]">O</span>
                  </div>
                  <div className="mt-0.5 truncate text-[10.5px] font-semibold text-[var(--color-text-muted)]">
                    {isSysAdmin
                      ? 'System Admin'
                      : isCdrrmo
                        ? 'City EOC • CDRRMO'
                        : isAdmin
                          ? 'Brgy. BDRRMC Admin'
                          : 'Frontline Tanod'}
                  </div>
                </div>
              )}
            </button>
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={collapsed ? (isFil ? 'Palakihin ang menu' : 'Expand menu') : isFil ? 'Paliitin ang menu' : 'Collapse menu'}
              title={collapsed ? (isFil ? 'Palakihin ang menu' : 'Expand menu') : isFil ? 'Paliitin ang menu' : 'Collapse menu'}
              className="btn-tactile flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--color-text-muted)] hover:bg-black/[0.05] hover:text-[var(--color-text-primary)] dark:hover:bg-white/[0.08]"
            >
              {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>
          </div>

          {/* Barangay scope: city roles can switch, barangay staff are locked */}
          {!collapsed && (
            <div className="mt-2 rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-3 py-2 text-[11px] font-semibold text-[var(--color-text-secondary)]">
              <BarangaySwitcher tone="surface" full locked={!(isSysAdmin || isCdrrmo)} />
            </div>
          )}

          {/* Grouped navigation */}
          <nav
            aria-label={isFil ? 'Mga pahina' : 'Pages'}
            className={`mt-4 min-h-0 flex-1 overflow-y-auto ${collapsed ? 'space-y-3' : 'space-y-4'}`}
          >
            {sidebarGroups.map((group, gi) => (
              <div key={group.title}>
                {collapsed ? (
                  gi > 0 && <div className="mx-auto mb-3 h-px w-8 bg-[var(--color-border-subtle)]" />
                ) : (
                  <div className="mb-1.5 px-3 text-[10px] font-bold tracking-[0.08em] text-[var(--color-text-muted)] uppercase">
                    {group.title}
                  </div>
                )}
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = item.isActive;
                    const badge = item.badge ?? 0;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        title={collapsed ? item.label : undefined}
                        aria-label={collapsed ? item.label : undefined}
                        aria-current={active ? 'page' : undefined}
                        className={`btn-tactile group relative flex h-[42px] items-center rounded-[14px] text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8]/50 ${
                          collapsed ? 'justify-center' : 'gap-3 px-3'
                        } ${
                          active
                            ? 'font-semibold text-white dark:text-[#0f172a]'
                            : 'font-medium text-[var(--color-text-secondary)] hover:bg-black/[0.04] hover:text-[var(--color-text-primary)] dark:hover:bg-white/[0.06]'
                        }`}
                      >
                        {active && (
                          <m.span
                            layoutId="tanod-sidebar-pill"
                            transition={SPRING_PILL}
                            className="absolute inset-0 rounded-[14px] bg-[#0f2d4a] dark:bg-white"
                          />
                        )}
                        <Icon
                          className={`relative z-10 h-[18px] w-[18px] shrink-0 ${
                            active ? '' : 'text-[var(--color-text-muted)] group-hover:text-[var(--color-text-primary)]'
                          }`}
                          strokeWidth={1.8}
                        />
                        {!collapsed && <span className="relative z-10 min-w-0 flex-1 truncate">{item.label}</span>}
                        {badge > 0 &&
                          (collapsed ? (
                            <span className="absolute right-2 top-1.5 z-10 h-2 w-2 rounded-full bg-[#dc2626] ring-2 ring-[var(--color-surface-card)]" />
                          ) : (
                            <span
                              className={`relative z-10 min-w-[22px] rounded-full px-1.5 py-0.5 text-center text-[10.5px] font-bold tabular-nums ${
                                active ? 'bg-white/20 text-white dark:bg-[#0f172a]/10 dark:text-[#0f172a]' : 'bg-[#fee2e2] text-[#b91c1c] dark:bg-[#7f1d1d]/50 dark:text-[#fecaca]'
                              }`}
                            >
                              {badge}
                            </span>
                          ))}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {/* Account section */}
          <div className={`mt-3 border-t border-[var(--color-border-subtle)] pt-3 ${collapsed ? 'flex flex-col items-center gap-2.5' : ''}`}>
            {/* Connection status */}
            <div
              title={
                isOffline
                  ? isFil ? 'Offline — ipapadala kapag may internet' : 'Offline — reports send when back online'
                  : 'Online'
              }
              className={`flex items-center gap-2 text-[11px] font-semibold ${collapsed ? 'justify-center' : 'mb-3 px-1'} ${
                isOffline ? 'text-[var(--color-warning-ink)]' : 'text-[var(--color-success)]'
              }`}
            >
              {isOffline ? <WifiOff className="h-3.5 w-3.5" /> : <Wifi className="h-3.5 w-3.5" />}
              {!collapsed && (
                <span>
                  {isOffline
                    ? `Offline${offlineQueue.length ? ` • ${offlineQueue.length} ${isFil ? 'naghihintay' : 'waiting to send'}` : ''}`
                    : isFil ? 'Online • Naka-sync' : 'Online • Up to date'}
                </span>
              )}
            </div>

            {/* Profile */}
            <div className={`flex items-center gap-3 ${collapsed ? 'justify-center' : 'px-1'}`}>
              <div
                title={collapsed ? `${user.name} • ${roleLine}` : undefined}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-[13px] font-bold ${roleTint}`}
              >
                {initials}
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <div className="truncate font-display text-[13.5px] font-semibold text-[var(--color-text-primary)]">
                    {user.name}
                  </div>
                  <div className="truncate text-[11px] text-[var(--color-text-muted)]">{roleLine}</div>
                  <div className="truncate text-[10.5px] text-[var(--color-text-muted)]" title={user.email}>
                    {user.email}
                  </div>
                </div>
              )}
            </div>

            {/* Sign out */}
            <button
              type="button"
              onClick={() => setConfirmSignOut(true)}
              aria-label={isFil ? 'Mag-logout' : 'Sign Out'}
              title={collapsed ? (isFil ? 'Mag-logout' : 'Sign Out') : undefined}
              className={`btn-tactile flex items-center justify-center gap-2 rounded-[14px] border border-[var(--color-border-subtle)] text-[12px] font-semibold text-[var(--color-danger-ink)] transition-colors hover:border-[#dc2626]/40 hover:bg-[var(--color-danger-soft)] ${
                collapsed ? 'h-10 w-10' : 'mt-3 h-[40px] w-full'
              }`}
            >
              <LogOut className="h-4 w-4" strokeWidth={1.9} />
              {!collapsed && <span>{isFil ? 'Mag-logout' : 'Sign Out'}</span>}
            </button>
          </div>
        </aside>

        {/* Right Main Content Column */}
        <div className="min-w-0 flex-1">
          {/* Desktop Top Header Row */}
          <header className="mb-6 hidden items-center justify-between gap-4 pl-1 pt-2 lg:flex">
            <div className="min-w-0">
              {backTo && (
                <NavLink
                  to={backTo.to}
                  className="btn-tactile mb-1 inline-flex items-center gap-1 rounded-full text-[12.5px] font-semibold text-white/85 hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" strokeWidth={2.2} />
                  <span>{backTo.label}</span>
                </NavLink>
              )}
              <h1 className="font-display text-[25px] font-semibold tracking-[-0.02em] text-white drop-shadow-[0_1px_3px_rgba(15,45,74,0.3)]">
                {title}
              </h1>
            </div>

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

      {/* Sign-out confirmation */}
      <AnimatePresence>
        {confirmSignOut && (
          <m.div
            key="signout"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0f172a]/45 px-5 backdrop-blur-[2px]"
            onClick={() => setConfirmSignOut(false)}
          >
            <m.div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="signout-title"
              initial={{ opacity: 0, y: 10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.97 }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="liquid-glass-card-strong w-full max-w-[360px] rounded-[26px] p-6"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-danger-soft)] text-[var(--color-danger-ink)]">
                <LogOut className="h-5 w-5" />
              </div>
              <h2 id="signout-title" className="mt-3 font-display text-[17px] font-semibold text-[var(--color-text-primary)]">
                {isFil ? 'Mag-logout sa ALERTAYO?' : 'Sign out of ALERTAYO?'}
              </h2>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--color-text-muted)]">
                {isFil
                  ? `Naka-sign in ka bilang ${user.name}. Kailangan mo ulit ang email at password para makapasok.`
                  : `You're signed in as ${user.name}. You'll need your email and password to sign back in.`}
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  autoFocus
                  onClick={() => setConfirmSignOut(false)}
                  className="btn-tactile h-[40px] rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-4 text-[12.5px] font-semibold text-[var(--color-text-primary)]"
                >
                  {isFil ? 'Kanselahin' : 'Stay Signed In'}
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="btn-tactile inline-flex h-[40px] items-center gap-1.5 rounded-full bg-[#b91c1c] px-4 text-[12.5px] font-semibold text-white"
                >
                  <LogOut className="h-4 w-4" />
                  {isFil ? 'Mag-logout' : 'Sign Out'}
                </button>
              </div>
            </m.div>
          </m.div>
        )}
      </AnimatePresence>

      <QuickGuideSheet open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
};
