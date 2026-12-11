import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, m } from 'motion/react';
import {
  CheckCircle2,
  Cpu,
  Database,
  Download,
  Globe2,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { ResponderShell } from '../../components/layout/ResponderShell';
import { useAlertayoStore } from '../../store/useAlertayoStore';
import { useActiveBarangay } from '../../hooks/useActiveBarangay';
import { BARANGAY_PROFILES } from '../../data/barangays';
import type { AuditLogEntry, ManagedLguAccount, Shelter, StaffRole } from '../../types/domain';
import { buildAuditLogCsv, triggerAuditCsvDownload } from '../../utils/exportAuditCsv';
import { AUDIT_ACTION_LABELS } from '../../utils/auditLabels';

const SPRING_PILL = { type: 'spring' as const, bounce: 0, duration: 0.34 };

export type SystemAdminSection = 'users' | 'master' | 'audit' | 'health';

interface SystemAdminPageProps {
  section?: SystemAdminSection;
}

type AuditFilter = 'all' | 'pii' | 'dispatched' | 'advisories';

function formatActionCode(action: AuditLogEntry['action']): {
  label: string;
  color: string;
  category: AuditFilter;
} {
  const label = AUDIT_ACTION_LABELS[action] ?? action;
  if (action === 'PII_ACCESSED') {
    return {
      label,
      color: 'text-[#1d4ed8] dark:text-[#60a5fa]',
      category: 'pii',
    };
  }
  if (action === 'DUPLICATE_MERGED') {
    return {
      label,
      color: 'text-[var(--color-warning-ink)]',
      category: 'dispatched',
    };
  }
  if (
    action === 'ADVISORY_PUBLISHED' ||
    action === 'ADVISORY_SUPERSEDED' ||
    action === 'CITY_ADVISORY_PUBLISHED' ||
    action === 'ROUTE_PASSABILITY_UPDATED' ||
    action === 'SMS_ALERT_SENT'
  ) {
    return {
      label,
      color: 'text-[var(--color-warning-ink)]',
      category: 'advisories',
    };
  }
  if (action === 'SITREP_EXPORTED' || action === 'AUDIT_CSV_EXPORTED') {
    return {
      label,
      color: 'text-[var(--color-success)]',
      category: 'pii',
    };
  }
  if (action === 'CDRRMO_ESCALATED' || action === 'AUGMENTATION_UPDATED') {
    return {
      label,
      color: 'text-[var(--color-danger-ink)]',
      category: 'dispatched',
    };
  }
  if (action === 'TEAM_DISPATCHED' || action === 'INCIDENT_VERIFIED' || action === 'INCIDENT_RESOLVED') {
    return {
      label,
      color: 'text-[#1d4ed8] dark:text-[#60a5fa]',
      category: 'dispatched',
    };
  }
  return {
    label,
    color: 'text-[#7c3aed] dark:text-[#c4b5fd]',
    category: 'all',
  };
}

export const SystemAdminPage: React.FC<SystemAdminPageProps> = ({
  section = 'users',
}) => {
  const navigate = useNavigate();
  const {
    lang,
    managedAccounts,
    shelters,
    safeRoutes,
    auditLogs,
    offlineQueue,
    createManagedAccount,
    updateManagedAccountRole,
    toggleManagedAccountStatus,
    updateMasterShelter,
    addMasterShelter,
    recordAuditCsvExport,
    resetDemoState,
  } = useAlertayoStore();
  const barangay = useActiveBarangay();
  const isFil = lang === 'fil';

  /* 14A Account Modal State */
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [accountQuery, setAccountQuery] = useState('');
  const [accountScope, setAccountScope] = useState<string>('all');
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<StaffRole>('tanod');
  const [newBrgy, setNewBrgy] = useState(barangay.id);
  const [newMfa, setNewMfa] = useState(true);
  const [editingAccount, setEditingAccount] = useState<ManagedLguAccount | null>(null);
  const [editRole, setEditRole] = useState<StaffRole>('tanod');
  const [editBrgy, setEditBrgy] = useState(barangay.id);

  /* 14B Shelter Master Modal State */
  const [editingShelter, setEditingShelter] = useState<Shelter | null>(null);
  const [creatingShelter, setCreatingShelter] = useState(false);
  const [shName, setShName] = useState('');
  const [shCap, setShCap] = useState('200');
  const [shNote, setShNote] = useState('PWD Ready • Generator');
  const [shLat, setShLat] = useState(String(barangay.map.center[0]));
  const [shLng, setShLng] = useState(String(barangay.map.center[1]));

  /* 14C Audit Log Filter & Search State */
  const [auditFilter, setAuditFilter] = useState<AuditFilter>('all');
  const [auditQuery, setAuditQuery] = useState('');

  const filteredLogs = useMemo(() => {
    const reversed = [...auditLogs].reverse();
    return reversed.filter((entry) => {
      const meta = formatActionCode(entry.action);
      if (auditFilter !== 'all' && meta.category !== auditFilter) return false;
      if (!auditQuery.trim()) return true;
      const q = auditQuery.trim().toLowerCase();
      return (
        entry.actor.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q) ||
        entry.targetCode.toLowerCase().includes(q) ||
        meta.label.toLowerCase().includes(q)
      );
    });
  }, [auditLogs, auditFilter, auditQuery]);

  const activeUsersCount = managedAccounts.filter((a) => a.status === 'Active').length;
  const filteredAccounts = managedAccounts.filter((a) => {
    if (accountScope === 'city' && a.barangayId.startsWith('brgy-')) return false;
    if (accountScope !== 'all' && accountScope !== 'city' && a.barangayId !== accountScope) return false;
    const q = accountQuery.trim().toLowerCase();
    return !q || `${a.name} ${a.email} ${a.roleScopeLabel} ${a.mobileRoleLabel}`.toLowerCase().includes(q);
  });
  const mfaUsersCount = managedAccounts.filter((a) => a.status === 'Active' && a.mfaEnabled).length;

  const openEditAccount = (acc: ManagedLguAccount) => {
    setEditingAccount(acc);
    setEditRole(acc.role);
    setEditBrgy(acc.barangayId);
  };

  const handleSaveCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) return;
    createManagedAccount({
      name: newName,
      email: newEmail,
      role: newRole,
      barangayId: newBrgy,
      mfaEnabled: newMfa,
    });
    setNewName('');
    setNewEmail('');
    setShowCreateModal(false);
  };

  const handleSaveEditAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount) return;
    updateManagedAccountRole(editingAccount.id, editRole, editBrgy);
    setEditingAccount(null);
  };

  const openEditShelter = (sh: Shelter) => {
    setCreatingShelter(false);
    setEditingShelter(sh);
    setShName(sh.name);
    setShCap(String(sh.capacity));
    setShNote(sh.note || sh.facilities.join(' • '));
    setShLat(sh.lat.toFixed(4));
    setShLng(sh.lng.toFixed(4));
  };

  const openAddShelter = () => {
    setEditingShelter(null);
    setCreatingShelter(true);
    setShName('');
    setShCap('150');
    setShNote('PWD Ready • Potable Water');
    setShLat(String(barangay.map.center[0]));
    setShLng(String(barangay.map.center[1]));
  };

  const handleSaveShelter = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedCap = Math.max(20, Number.parseInt(shCap, 10) || 150);
    const parsedLat = Number.parseFloat(shLat) || barangay.map.center[0];
    const parsedLng = Number.parseFloat(shLng) || barangay.map.center[1];
    if (creatingShelter) {
      if (!shName.trim()) return;
      addMasterShelter({
        name: shName,
        capacity: parsedCap,
        note: shNote,
        lat: parsedLat,
        lng: parsedLng,
      });
      setCreatingShelter(false);
    } else if (editingShelter) {
      updateMasterShelter(editingShelter.id, {
        name: shName,
        capacity: parsedCap,
        note: shNote,
        lat: parsedLat,
        lng: parsedLng,
      });
      setEditingShelter(null);
    }
  };

  const handleExportAuditCsv = () => {
    const csv = buildAuditLogCsv(filteredLogs);
    triggerAuditCsvDownload(csv);
    recordAuditCsvExport();
  };

  const pageTitle =
    section === 'health'
      ? isFil
        ? 'Katayuan ng System'
        : 'System Status'
      : isFil
        ? 'Pamamahala ng System'
        : 'System Governance';

  return (
    <ResponderShell
      title={pageTitle}
      mobileSubline={isFil ? 'Pamamahala at Privacy' : 'Accounts, Maps & Privacy'}
    >
      {/* Mobile 3-Tab Segmented Switcher (Exact Penpot 05A 346x44 r=999) */}
      {section !== 'health' && (
        <div className="liquid-glass-card-strong mt-4 flex h-[44px] items-center rounded-full p-1 lg:hidden">
          {(
            [
              { id: 'users', label: 'Users & Roles', to: '/admin/system' },
              { id: 'master', label: 'Master Data', to: '/admin/master' },
              { id: 'audit', label: 'Activity Log', to: '/admin/audit' },
            ] as const
          ).map((tab) => {
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigate(tab.to)}
                className={`btn-tactile relative flex h-full flex-1 items-center justify-center rounded-full text-[11px] transition-colors ${
                  active
                    ? 'font-semibold text-white dark:text-[#0f172a]'
                    : 'font-medium text-[var(--color-text-primary)]'
                }`}
              >
                {active && (
                  <m.span
                    layoutId="sysadmin-mobile-tab"
                    transition={SPRING_PILL}
                    className="absolute inset-0 rounded-full bg-[#0f2d4a] dark:bg-white"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* ====================================================================
          SECTION 14A: OFFICIAL USER & ROLE DIRECTORY (/admin/system)
          ==================================================================== */}
      {section === 'users' && (
        <div className="mt-4 grid grid-cols-1 gap-6 lg:mt-0 lg:grid-cols-[1fr_380px]">
          {/* Left Card: Official User & Role Directory */}
          <section className="liquid-glass-card rounded-[28px] p-5 lg:rounded-[32px] lg:p-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="font-display text-[16px] font-semibold text-[var(--color-text-primary)] lg:text-[20px]">
                Official User &amp; Role Directory
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="btn-tactile flex h-[44px] w-full items-center justify-center gap-1.5 rounded-full bg-[#0f2d4a] px-5 text-[12.5px] font-semibold text-white hover:bg-[#163a5f] sm:h-[40px] sm:w-auto dark:bg-white dark:text-[#0f172a]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="sm:hidden">Add Official LGU Account</span>
                <span className="hidden sm:inline">Create Official Account</span>
              </button>
            </div>

            {/* Search + barangay filter (58 accounts across 27 barangays) */}
            <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
              <input
                type="search"
                value={accountQuery}
                onChange={(e) => setAccountQuery(e.target.value)}
                placeholder={isFil ? 'Hanapin ang pangalan o email…' : 'Search name or email…'}
                aria-label="Search accounts"
                className="h-[42px] flex-1 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-4 text-[12.5px] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
              />
              <select
                value={accountScope}
                onChange={(e) => setAccountScope(e.target.value)}
                aria-label="Filter by barangay"
                className="h-[42px] rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-4 text-[12.5px] font-medium text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30 sm:w-[230px]"
              >
                <option value="all">{isFil ? 'Lahat ng account' : `All accounts (${managedAccounts.length})`}</option>
                <option value="city">{isFil ? 'City (CDRRMO / Admin)' : 'City staff (CDRRMO / Admin)'}</option>
                {BARANGAY_PROFILES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.shortLabel}
                    {p.coverage === 'primary' ? ' (Primary)' : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Desktop Table Column Header */}
            <div className="mt-5 hidden grid-cols-[1.55fr_1.15fr_0.75fr_0.65fr] items-center rounded-[10px] bg-[var(--color-surface-subtle)] px-5 py-2.5 text-[10px] font-bold tracking-wider text-[var(--color-text-muted)] uppercase lg:grid">
              <span>OFFICER NAME &amp; EMAIL</span>
              <span>ROLE &amp; SCOPE</span>
              <span>STATUS</span>
              <span className="text-right">ACTION</span>
            </div>

            {/* Account Rows (Responsive Mobile Cards -> Desktop Table Rows) */}
            <div className="mt-4 max-h-[720px] space-y-3.5 overflow-y-auto pr-1">
              {filteredAccounts.length === 0 && (
                <p className="py-6 text-center text-[12.5px] text-[var(--color-text-muted)]">
                  {isFil ? 'Walang tugmang account.' : 'No matching accounts.'}
                </p>
              )}
              {filteredAccounts.map((acc) => {
                const isActive = acc.status === 'Active';
                const statusColor = !isActive
                  ? 'text-[var(--color-danger-ink)]'
                  : acc.role === 'cdrrmo'
                    ? 'text-[#1d4ed8] dark:text-[#60a5fa]'
                    : 'text-[var(--color-success)]';

                return (
                  <div
                    key={acc.id}
                    className="rounded-[20px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-4 lg:grid lg:grid-cols-[1.55fr_1.15fr_0.75fr_0.65fr] lg:items-center lg:rounded-[18px] lg:px-5 lg:py-5"
                  >
                    {/* Officer Identity */}
                    <div className="flex items-baseline justify-between gap-2 lg:block">
                      <div className="min-w-0">
                        <div className="truncate font-display text-[14px] font-semibold text-[var(--color-text-primary)]">
                          {acc.name}
                        </div>
                        <div className="mt-0.5 truncate text-[11.5px] text-[var(--color-text-muted)]">
                          <span className="lg:hidden">{acc.mobileRoleLabel}</span>
                          <span className="hidden lg:inline">{acc.email}</span>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 text-[11px] font-semibold lg:hidden ${statusColor}`}
                      >
                        {isActive ? 'Active • MFA' : 'Suspended'}
                      </span>
                    </div>

                    {/* Desktop Role & Scope */}
                    <div className="hidden text-[12.5px] font-medium text-[var(--color-text-primary)] lg:block">
                      {acc.roleScopeLabel}
                    </div>

                    {/* Desktop Status */}
                    <div className={`hidden text-[12px] font-bold lg:block ${statusColor}`}>
                      {acc.status}
                    </div>

                    {/* Actions (Mobile: Rain-safe 38px Edit Role + Suspend/Reactivate; Desktop: Edit pill) */}
                    <div className="mt-3 flex items-center gap-2 lg:mt-0 lg:justify-end">
                      <button
                        type="button"
                        onClick={() => openEditAccount(acc)}
                        className="btn-tactile flex h-[38px] flex-1 items-center justify-center rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] px-4 text-[11.5px] font-bold text-[#1d4ed8] hover:border-[#1d4ed8]/40 lg:h-[36px] lg:flex-none dark:text-[#60a5fa]"
                      >
                        <span className="lg:hidden">{isFil ? 'Palitan Papel' : 'Edit Role'}</span>
                        <span className="hidden lg:inline">{isFil ? 'Ayusin' : 'Edit'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleManagedAccountStatus(acc.id)}
                        className={`btn-tactile flex h-[38px] flex-1 items-center justify-center rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] px-3 text-[11.5px] font-bold lg:hidden ${
                          isActive
                            ? 'text-[var(--color-text-muted)]'
                            : 'text-[var(--color-success)]'
                        }`}
                      >
                        {isActive
                          ? isFil
                            ? 'Isuspinde'
                            : 'Suspend'
                          : isFil
                            ? 'Ibalik'
                            : 'Reactivate'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Right Card: Access & Privacy Rules (Desktop + Below on Mobile) */}
          <section className="liquid-glass-card flex flex-col justify-between rounded-[28px] p-5 lg:rounded-[32px] lg:p-7">
            <div>
              <h2 className="font-display text-[17px] font-semibold text-[var(--color-text-primary)] lg:text-[18px]">
                Access &amp; Privacy Rules
              </h2>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--color-text-muted)]">
                Every account change is saved in the Activity Log.
              </p>

              <div className="mt-5 space-y-3.5">
                {[
                  {
                    title: 'Own Barangay Only',
                    body: "Tanods and barangay admins can only see residents' details from their own barangay.",
                  },
                  {
                    title: 'No Sign-Up for Residents',
                    body: 'Residents can view alerts and send reports without creating an account.',
                  },
                  {
                    title: "Report Times Can't Be Changed",
                    body: 'No one, including the System Admin, can edit the time a report was received.',
                  },
                ].map((rule) => (
                  <div
                    key={rule.title}
                    className="rounded-[18px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-4"
                  >
                    <div className="font-display text-[14px] font-semibold text-[var(--color-text-primary)]">
                      {rule.title}
                    </div>
                    <p className="mt-1 text-[12px] leading-relaxed text-[var(--color-text-muted)]">
                      {rule.body}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 rounded-[18px] border border-[#7c3aed]/30 bg-[#f5f3ff]/70 p-4 dark:bg-[#7c3aed]/12">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-semibold text-[var(--color-text-primary)]">
                  Active LGU Accounts
                </span>
                <span className="font-bold text-[#6d28d9] tabular-nums dark:text-[#c4b5fd]">
                  {activeUsersCount} / {managedAccounts.length}
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11.5px] text-[var(--color-text-muted)]">
                <span>MFA Enforced</span>
                <span className="font-semibold text-[var(--color-success)] tabular-nums">
                  {mfaUsersCount} Active Verified
                </span>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ====================================================================
          SECTION 14B: SHELTER & ROUTE MASTER (/admin/master)
          ==================================================================== */}
      {section === 'master' && (
        <div className="mt-4 grid grid-cols-1 gap-6 lg:mt-0 lg:grid-cols-[560px_1fr]">
          {/* Left Card: Evacuation Center Master Registry */}
          <section className="liquid-glass-card rounded-[28px] p-5 lg:rounded-[32px] lg:p-8">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-[16px] font-semibold text-[var(--color-text-primary)] lg:text-[19px]">
                <span className="lg:hidden">Evacuation Center Master</span>
                <span className="hidden lg:inline">Evacuation Center Master Registry</span>
              </h2>
              <button
                type="button"
                onClick={openAddShelter}
                className="btn-tactile flex h-[34px] shrink-0 items-center gap-1 rounded-full bg-[#0f2d4a] px-3.5 text-[11.5px] font-semibold text-white lg:h-[38px] lg:px-4 dark:bg-white dark:text-[#0f172a]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Center</span>
              </button>
            </div>

            <div className="mt-4 space-y-3.5 lg:mt-5 lg:space-y-4">
              {shelters.map((sh) => (
                <div
                  key={sh.id}
                  className="flex items-center justify-between gap-3 rounded-[18px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-4 lg:rounded-[20px] lg:p-5"
                >
                  <div className="min-w-0">
                    <div className="truncate font-display text-[13.5px] font-semibold text-[var(--color-text-primary)] lg:text-[15px]">
                      {sh.name}
                    </div>
                    <div className="mt-1 text-[11.5px] text-[var(--color-text-muted)] lg:text-[12px]">
                      Max Capacity: {sh.capacity} • {sh.note || sh.facilities.join(' • ')}
                    </div>
                    <div className="mt-1 text-[10.5px] font-medium text-[#1d4ed8] tabular-nums lg:text-[11.5px] dark:text-[#60a5fa]">
                      {sh.lat.toFixed(4)}° N, {sh.lng.toFixed(4)}° E
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEditShelter(sh)}
                    className="btn-tactile flex h-[32px] shrink-0 items-center justify-center rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] px-4 text-[11px] font-bold text-[var(--color-text-primary)] hover:border-[#1d4ed8]/40 lg:h-[34px] lg:px-5"
                  >
                    Edit
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Right Card: Barangay Boundary & Evacuation Routes */}
          <section className="liquid-glass-card rounded-[28px] p-5 lg:rounded-[32px] lg:p-8">
            <h2 className="font-display text-[16px] font-semibold text-[var(--color-text-primary)] lg:text-[19px]">
              Barangay Boundary &amp; Evacuation Routes
            </h2>
            <p className="mt-1 text-[11.5px] text-[var(--color-text-muted)] lg:text-[12.5px]">
              The boundary and routes residents see on the Safe Map. Each barangay keeps its own set, so more of San Pedro&rsquo;s 27 barangays can be added.
            </p>

            <div className="mt-4 space-y-3.5 lg:mt-6 lg:space-y-4">
              {/* Boundary Card */}
              <div className="rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-4 lg:rounded-[20px] lg:p-5">
                <div className="font-display text-[13.5px] font-semibold text-[var(--color-text-primary)] lg:text-[14.5px]">
                  {barangay.shortLabel} Boundary ({barangay.puroks.length}{' '}
                  {barangay.puroks[0]?.label.startsWith('Zone') ? 'Zones' : 'Puroks'})
                </div>
                <div className="mt-1 text-[11.5px] font-medium text-[var(--color-success)] lg:text-[12px]">
                  {barangay.map.boundary
                    ? 'Official boundary'
                    : 'Boundary not yet drawn'}
                  {barangay.psgc ? ` • PSGC ${barangay.psgc}` : ''}
                  {barangay.population
                    ? ` • ${barangay.population.count.toLocaleString()} residents (${barangay.population.year})`
                    : ''}
                </div>
              </div>

              {/* Evacuation Routes */}
              {safeRoutes.map((route) => {
                const statusColor =
                  route.status === 'passable'
                    ? 'text-[var(--color-success)]'
                    : route.status === 'caution'
                      ? 'text-[var(--color-warning-ink)]'
                      : 'text-[var(--color-danger-ink)]';
                const styleTag =
                  route.status === 'passable'
                    ? 'Safe Route'
                    : route.status === 'caution'
                      ? 'Use with Caution'
                      : 'Avoid';

                return (
                  <div
                    key={route.id}
                    className="rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-4 lg:rounded-[20px] lg:p-5"
                  >
                    <div className="font-display text-[13.5px] font-semibold text-[var(--color-text-primary)] lg:text-[14.5px]">
                      {route.name}
                    </div>
                    <div className={`mt-1 text-[11.5px] font-medium lg:text-[12px] ${statusColor}`}>
                      Goes to: {route.destination} • {styleTag}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ====================================================================
          SECTION 14C: ACTIVITY LOG / AUDIT TRAIL (/admin/audit)
          ==================================================================== */}
      {section === 'audit' && (
        <section className="liquid-glass-card mt-4 rounded-[28px] p-5 lg:mt-0 lg:rounded-[32px] lg:p-8">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h2 className="font-display text-[16px] font-semibold text-[var(--color-text-primary)] lg:text-[20px]">
                Activity Log (Audit Trail)
              </h2>
              <p className="mt-1 text-[11.5px] text-[var(--color-text-muted)] lg:text-[12.5px]">
                Every staff action is recorded here with who did it and when. Supports Data Privacy Act (RA 10173) compliance.
              </p>
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--color-success)] lg:text-[12px]">
                <Lock className="h-3 w-3" />
                Entries are locked and can&rsquo;t be edited or deleted.
              </p>
            </div>

            <button
              type="button"
              onClick={handleExportAuditCsv}
              className="btn-tactile flex h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-[var(--color-success-soft)] px-4 text-[12px] font-semibold text-[var(--color-success)]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download Activity Log</span>
            </button>
          </div>

          {/* Filter Pills + Live Search Bar */}
          <div className="mt-4 flex flex-col gap-3 lg:mt-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: 'All Actions' },
                  { id: 'pii', label: 'Personal Info & Downloads' },
                  { id: 'dispatched', label: 'Dispatched' },
                  { id: 'advisories', label: 'Advisories' },
                ] as const
              ).map((pill) => {
                const active = auditFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setAuditFilter(pill.id)}
                    className={`btn-tactile flex h-[34px] items-center justify-center rounded-full border px-4 text-[11.5px] transition-colors lg:h-[36px] lg:text-[12px] ${
                      active
                        ? 'border-transparent bg-[#0f2d4a] font-semibold text-white dark:bg-white dark:text-[#0f172a]'
                        : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] font-semibold text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-[280px]">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-text-muted)]" />
              <input
                type="search"
                value={auditQuery}
                onChange={(e) => setAuditQuery(e.target.value)}
                placeholder="Search name, report code, action…"
                aria-label="Search activity log"
                className="h-[36px] w-full rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] pl-9 pr-4 text-[12px] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
              />
            </div>
          </div>

          {/* Desktop 5-Column Header */}
          <div className="mt-5 hidden grid-cols-[0.95fr_1.15fr_1.2fr_2.2fr] items-center rounded-[10px] bg-[var(--color-surface-subtle)] px-5 py-2.5 text-[10px] font-bold tracking-wider text-[var(--color-text-muted)] uppercase lg:grid">
            <span>DATE &amp; TIME</span>
            <span>STAFF &amp; ROLE</span>
            <span>ACTION</span>
            <span>DETAILS</span>
          </div>

          {/* Activity Log Rows */}
          <div className="mt-3.5 space-y-3">
            {filteredLogs.slice(0, 14).map((entry) => {
              const meta = formatActionCode(entry.action);
              return (
                <div
                  key={entry.id}
                  className="rounded-[18px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-4 lg:grid lg:grid-cols-[0.95fr_1.15fr_1.2fr_2.2fr] lg:items-center lg:gap-3 lg:rounded-[16px] lg:px-5 lg:py-4"
                >
                  {/* Mobile Top Row */}
                  <div className="flex items-center justify-between gap-2 lg:hidden">
                    <span className={`text-[11.5px] font-bold ${meta.color}`}>
                      {meta.label}
                    </span>
                  </div>

                  {/* Desktop Timestamp */}
                  <div className="hidden text-[12px] font-medium text-[var(--color-text-muted)] tabular-nums lg:block">
                    Dec 07 • {entry.timestamp}
                  </div>

                  {/* Actor & Role */}
                  <div className="mt-1.5 text-[12.5px] font-semibold text-[var(--color-text-primary)] lg:mt-0">
                    {entry.actor}{' '}
                    <span className="font-normal text-[var(--color-text-muted)]">
                      ({entry.role})
                    </span>
                  </div>

                  {/* Desktop Action Type */}
                  <div className={`hidden text-[11.5px] font-bold lg:block ${meta.color}`}>
                    {meta.label}
                  </div>

                  {/* Target & Summary */}
                  <div className="mt-1 text-[11.5px] text-[var(--color-text-muted)] lg:mt-0 lg:text-[12px] lg:text-[var(--color-text-primary)]">
                    {entry.summary}
                    <span className="mt-0.5 block text-[10.5px] text-[var(--color-text-muted)] tabular-nums lg:hidden">
                      Dec 07 • {entry.timestamp} • {entry.targetCode}
                    </span>
                  </div>

                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ====================================================================
          SECTION 4: SYSTEM STATUS (/admin/health)
          ==================================================================== */}
      {section === 'health' && (
        <div className="mt-4 space-y-5 lg:mt-0 lg:space-y-6">
          {/* 4-Tile Status Strip */}
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4 lg:gap-5">
            <div className="liquid-glass-card rounded-[24px] p-4 lg:p-6">
              <div className="text-[11.5px] font-medium text-[var(--color-text-muted)]">
                Active Accounts
              </div>
              <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-1.5 gap-y-0.5">
                <span className="whitespace-nowrap font-display text-[22px] font-bold text-[var(--color-text-primary)] tabular-nums lg:text-[28px]">
                  {managedAccounts.filter((a) => a.status === 'Active').length}
                </span>
                <span className="whitespace-nowrap text-[10px] font-semibold text-[var(--color-success)]">
                  of {managedAccounts.length} staff
                </span>
              </div>
            </div>

            <div className="liquid-glass-card rounded-[24px] p-4 lg:p-6">
              <div className="text-[11.5px] font-medium text-[var(--color-text-muted)]">
                Live Barangays
              </div>
              <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-1.5 gap-y-0.5">
                <span className="whitespace-nowrap font-display text-[22px] font-bold text-[var(--color-text-primary)] tabular-nums lg:text-[28px]">
                  {BARANGAY_PROFILES.length}
                </span>
                <span className="whitespace-nowrap text-[10px] font-semibold text-[#1d4ed8] dark:text-[#60a5fa]">
                  of 27 in San Pedro
                </span>
              </div>
            </div>

            <div className="liquid-glass-card rounded-[24px] p-4 lg:p-6">
              <div className="text-[11.5px] font-medium text-[var(--color-text-muted)]">
                Activity Log Entries
              </div>
              <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-1.5 gap-y-0.5">
                <span className="whitespace-nowrap font-display text-[22px] font-bold text-[var(--color-text-primary)] tabular-nums lg:text-[28px]">
                  {auditLogs.length}
                </span>
                <span className="whitespace-nowrap text-[10px] font-semibold text-[#7c3aed] dark:text-[#c4b5fd]">
                  Recorded
                </span>
              </div>
            </div>

            <div className="liquid-glass-card rounded-[24px] p-4 lg:p-6">
              <div className="text-[11.5px] font-medium text-[var(--color-text-muted)]">
                Reports Waiting to Send
              </div>
              <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-1.5 gap-y-0.5">
                <span className="whitespace-nowrap font-display text-[22px] font-bold text-[var(--color-text-primary)] tabular-nums lg:text-[28px]">
                  {offlineQueue.length}
                </span>
                <span className="whitespace-nowrap text-[10px] font-semibold text-[var(--color-success)]">
                  {offlineQueue.length ? 'Sends when online' : 'All sent'}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Security & Privacy Protections */}
            <section className="liquid-glass-card rounded-[28px] p-5 lg:rounded-[32px] lg:p-7">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f5f3ff] text-[#6d28d9] dark:bg-[#7c3aed]/20 dark:text-[#c4b5fd]">
                  <Cpu className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="font-display text-[17px] font-semibold text-[var(--color-text-primary)]">
                    Security &amp; Privacy Protections
                  </h2>
                  <p className="text-[11.5px] text-[var(--color-text-muted)]">
                    How the system protects residents&rsquo; information
                  </p>
                </div>
              </div>

              <ul className="mt-4 space-y-2.5 text-[12.5px]">
                {[
                  'Each role only opens its own pages (Tanod, BDRRMC, CDRRMO, System Admin)',
                  'Only staff accounts created by the System Admin can sign in',
                  "Public pages, the Safe Map, report tracking and city reports never show residents' names or phone numbers",
                  "The Activity Log can't be edited or deleted",
                ].map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3.5 text-[var(--color-text-primary)]"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-success)]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Barangays in ALERTAYO */}
            <section className="liquid-glass-card rounded-[28px] p-5 lg:rounded-[32px] lg:p-7">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-info-soft)] text-[#1d4ed8] dark:text-[#60a5fa]">
                  <Globe2 className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="font-display text-[17px] font-semibold text-[var(--color-text-primary)]">
                    Barangays in ALERTAYO
                  </h2>
                  <p className="text-[11.5px] text-[var(--color-text-muted)]">
                    All 27 barangays of San Pedro, Laguna &bull; each barangay&rsquo;s data is kept separate
                  </p>
                </div>
              </div>

              <div className="mt-4 max-h-[460px] space-y-2.5 overflow-y-auto pr-1">
                {[
                  ...BARANGAY_PROFILES.map((p) => ({
                    name: `${p.shortLabel}${p.coverage === 'primary' ? ' (Primary)' : ''}`,
                    meta: `${(p.id === barangay.id ? shelters : p.seed.shelters).length} Shelters • ${
                      (p.id === barangay.id ? safeRoutes : p.seed.safeRoutes).length
                    } Safe Routes • ${p.puroks.length} ${p.puroks[0]?.label.startsWith('Zone') ? 'Zones' : 'Puroks'}`,
                    badge: p.coverage === 'primary' ? 'PRIMARY' : 'LIVE',
                    tone:
                      p.coverage === 'primary'
                        ? 'bg-[var(--color-info-soft)] text-[#1d4ed8] dark:text-[#60a5fa]'
                        : 'bg-[var(--color-success-soft)] text-[var(--color-success)]',
                  })),
                ].map((row) => (
                  <div
                    key={row.name}
                    className="flex items-center justify-between gap-3 rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3.5"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-display text-[13px] font-semibold text-[var(--color-text-primary)]">
                        {row.name}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[var(--color-text-muted)]">
                        {row.meta}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${row.tone}`}
                    >
                      {row.badge}
                    </span>
                  </div>
                ))}
              </div>
              <div>
                <button
                  type="button"
                  onClick={resetDemoState}
                  className="btn-tactile mt-4 flex h-[40px] w-full items-center justify-center rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-[12px] font-semibold text-[var(--color-text-primary)] hover:border-[#7c3aed]/50"
                >
                  {isFil
                    ? 'I-reset ang Operational Data'
                    : 'Reset Operational Data to Baseline'}
                </button>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL: CREATE OFFICIAL LGU ACCOUNT (14A)
          ==================================================================== */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
            <m.form
              onSubmit={handleSaveCreateAccount}
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
              className="liquid-glass-card-strong w-full max-w-[420px] rounded-[28px] p-6"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-display text-[17px] font-semibold text-[var(--color-text-primary)]">
                  <UserPlus className="h-4.5 w-4.5 text-[#1d4ed8] dark:text-[#60a5fa]" />
                  <span>Create Official LGU Account</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  aria-label="Close"
                  className="rounded-full p-1 text-[var(--color-text-muted)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 space-y-3.5">
                <div>
                  <label className="text-[11.5px] font-semibold text-[var(--color-text-muted)]">
                    Officer Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Jay Coballes"
                    className="mt-1 h-[44px] w-full rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-3.5 text-[13px] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
                  />
                </div>
                <div>
                  <label className="text-[11.5px] font-semibold text-[var(--color-text-muted)]">
                    Official LGU Email
                  </label>
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder={`name@${barangay.emailDomain}`}
                    className="mt-1 h-[44px] w-full rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-3.5 text-[13px] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11.5px] font-semibold text-[var(--color-text-muted)]">
                      Role
                    </label>
                    <select
                      value={newRole}
                      onChange={(e) => setNewRole(e.target.value as StaffRole)}
                      className="mt-1 h-[42px] w-full rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-3 text-[12.5px] text-[var(--color-text-primary)]"
                    >
                      <option value="tanod">Barangay Tanod</option>
                      <option value="barangay_admin">BDRRMC Admin</option>
                      <option value="cdrrmo">San Pedro CDRRMO</option>
                      <option value="system_admin">System Admin</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11.5px] font-semibold text-[var(--color-text-muted)]">
                      Barangay Scope
                    </label>
                    <select
                      value={newBrgy}
                      onChange={(e) => setNewBrgy(e.target.value)}
                      className="mt-1 h-[42px] w-full rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-3 text-[12.5px] text-[var(--color-text-primary)]"
                    >
                      {BARANGAY_PROFILES.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.shortLabel}
                        </option>
                      ))}
                      <option value="city-san-pedro">San Pedro Citywide</option>
                    </select>
                  </div>
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[var(--color-text-muted)]">
                  <input
                    type="checkbox"
                    checked={newMfa}
                    onChange={(e) => setNewMfa(e.target.checked)}
                    className="h-4 w-4 accent-[#0f2d4a]"
                  />
                  <span>Enforce Hardware / Authenticator MFA</span>
                </label>
              </div>

              <div className="mt-5 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn-tactile h-[44px] flex-1 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-[13px] font-semibold text-[var(--color-text-primary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-tactile h-[44px] flex-1 rounded-full bg-[#0f2d4a] text-[13px] font-semibold text-white dark:bg-white dark:text-[#0f172a]"
                >
                  Create &amp; Log Audit
                </button>
              </div>
            </m.form>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL: EDIT USER ROLE & STATUS (14A)
          ==================================================================== */}
      <AnimatePresence>
        {editingAccount && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
            <m.form
              onSubmit={handleSaveEditAccount}
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
              className="liquid-glass-card-strong w-full max-w-[420px] rounded-[28px] p-6"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-display text-[17px] font-semibold text-[var(--color-text-primary)]">
                  <ShieldCheck className="h-4.5 w-4.5 text-[#1d4ed8] dark:text-[#60a5fa]" />
                  <span>Manage {editingAccount.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingAccount(null)}
                  aria-label="Close"
                  className="rounded-full p-1 text-[var(--color-text-muted)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-1 text-[12px] text-[var(--color-text-muted)]">
                {editingAccount.email}
              </p>

              <div className="mt-4 space-y-3.5">
                <div>
                  <label className="text-[11.5px] font-semibold text-[var(--color-text-muted)]">
                    Assigned Role
                  </label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as StaffRole)}
                    className="mt-1 h-[42px] w-full rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-3 text-[12.5px] text-[var(--color-text-primary)]"
                  >
                    <option value="tanod">Barangay Tanod</option>
                    <option value="barangay_admin">BDRRMC Admin</option>
                    <option value="cdrrmo">San Pedro CDRRMO</option>
                    <option value="system_admin">System Admin</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11.5px] font-semibold text-[var(--color-text-muted)]">
                    Assigned Barangay
                  </label>
                  <select
                    value={editBrgy}
                    onChange={(e) => setEditBrgy(e.target.value)}
                    className="mt-1 h-[42px] w-full rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-3 text-[12.5px] text-[var(--color-text-primary)]"
                  >
                    {BARANGAY_PROFILES.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.shortLabel}
                      </option>
                    ))}
                    <option value="city-san-pedro">San Pedro Citywide</option>
                  </select>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="submit"
                  className="btn-tactile h-[44px] w-full rounded-full bg-[#0f2d4a] text-[13px] font-semibold text-white dark:bg-white dark:text-[#0f172a]"
                >
                  Save Role Update
                </button>
                <button
                  type="button"
                  onClick={() => {
                    toggleManagedAccountStatus(editingAccount.id);
                    setEditingAccount(null);
                  }}
                  className={`btn-tactile h-[42px] w-full rounded-full text-[12.5px] font-semibold ${
                    editingAccount.status === 'Active'
                      ? 'bg-[var(--color-danger-soft)] text-[var(--color-danger-ink)]'
                      : 'bg-[var(--color-success-soft)] text-[var(--color-success)]'
                  }`}
                >
                  {editingAccount.status === 'Active'
                    ? 'Suspend Account Access'
                    : 'Reactivate Account'}
                </button>
              </div>
            </m.form>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL: ADD / EDIT SHELTER MASTER (14B)
          ==================================================================== */}
      <AnimatePresence>
        {(editingShelter || creatingShelter) && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
            <m.form
              onSubmit={handleSaveShelter}
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
              className="liquid-glass-card-strong w-full max-w-[420px] rounded-[28px] p-6"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-display text-[17px] font-semibold text-[var(--color-text-primary)]">
                  <Database className="h-4.5 w-4.5 text-[#1d4ed8] dark:text-[#60a5fa]" />
                  <span>
                    {creatingShelter
                      ? 'Add Evacuation Center'
                      : 'Edit Shelter Master'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingShelter(null);
                    setCreatingShelter(false);
                  }}
                  aria-label="Close"
                  className="rounded-full p-1 text-[var(--color-text-muted)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 space-y-3.5">
                <div>
                  <label className="text-[11.5px] font-semibold text-[var(--color-text-muted)]">
                    Official Shelter Name
                  </label>
                  <input
                    type="text"
                    required
                    value={shName}
                    onChange={(e) => setShName(e.target.value)}
                    placeholder="e.g. Barangay Covered Court"
                    className="mt-1 h-[44px] w-full rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-3.5 text-[13px] text-[var(--color-text-primary)]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11.5px] font-semibold text-[var(--color-text-muted)]">
                      Max Capacity
                    </label>
                    <input
                      type="number"
                      min={20}
                      max={2000}
                      required
                      value={shCap}
                      onChange={(e) => setShCap(e.target.value)}
                      className="mt-1 h-[42px] w-full rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-3.5 text-[13px] text-[var(--color-text-primary)] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="text-[11.5px] font-semibold text-[var(--color-text-muted)]">
                      Facilities Tag
                    </label>
                    <input
                      type="text"
                      value={shNote}
                      onChange={(e) => setShNote(e.target.value)}
                      className="mt-1 h-[42px] w-full rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-3 text-[12.5px] text-[var(--color-text-primary)]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11.5px] font-semibold text-[var(--color-text-muted)]">
                      Latitude (°N)
                    </label>
                    <input
                      type="text"
                      value={shLat}
                      onChange={(e) => setShLat(e.target.value)}
                      className="mt-1 h-[40px] w-full rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-3 text-[12.5px] text-[var(--color-text-primary)] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="text-[11.5px] font-semibold text-[var(--color-text-muted)]">
                      Longitude (°E)
                    </label>
                    <input
                      type="text"
                      value={shLng}
                      onChange={(e) => setShLng(e.target.value)}
                      className="mt-1 h-[40px] w-full rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-input)] px-3 text-[12.5px] text-[var(--color-text-primary)] tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditingShelter(null);
                    setCreatingShelter(false);
                  }}
                  className="btn-tactile h-[44px] flex-1 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-[13px] font-semibold text-[var(--color-text-primary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-tactile h-[44px] flex-1 rounded-full bg-[#0f2d4a] text-[13px] font-semibold text-white dark:bg-white dark:text-[#0f172a]"
                >
                  Save Master Data
                </button>
              </div>
            </m.form>
          </div>
        )}
      </AnimatePresence>
    </ResponderShell>
  );
};
