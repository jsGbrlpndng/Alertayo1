import type {
  BarangayOpsState,
  BarangayProfile,
  EmergencyHotline,
  ManagedLguAccount,
  StaffRole,
  StaffUser,
} from '../../types/domain';
import { CITY_EMERGENCY_HOTLINES } from '../seedData';
import { CUYAB_PROFILE } from './cuyab';
import { RIVERSIDE_PROFILE } from './riverside';
import { buildGeneratedProfile } from './generated';
import { SAN_PEDRO_BARANGAY_SPECS } from './sanPedroCity';

/**
 * Registry of all 27 San Pedro barangays. Cuyab (primary) and Riverside have
 * hand-made profiles; the other 25 are generated from `sanPedroCity.ts`.
 * Every portal (resident, tanod, BDRRMC, CDRRMO, admin) picks them up
 * automatically. Cuyab is always listed first.
 */
export const BARANGAY_PROFILES: BarangayProfile[] = [
  CUYAB_PROFILE,
  ...[RIVERSIDE_PROFILE, ...SAN_PEDRO_BARANGAY_SPECS.map(buildGeneratedProfile)].sort((a, b) =>
    a.name.localeCompare(b.name),
  ),
];

/** The barangay the system focuses on by default. */
export const DEFAULT_BARANGAY_ID = CUYAB_PROFILE.id;

const PROFILE_BY_ID = new Map(BARANGAY_PROFILES.map((p) => [p.id, p]));

export function isSupportedBarangay(id: string | null | undefined): id is string {
  return Boolean(id && PROFILE_BY_ID.has(id));
}

export function getBarangayProfile(id: string | null | undefined): BarangayProfile {
  return (id && PROFILE_BY_ID.get(id)) || PROFILE_BY_ID.get(DEFAULT_BARANGAY_ID)!;
}

/** Fresh (deep-copied) seed state for a barangay, safe to mutate. */
export function createSeedOpsState(id: string): BarangayOpsState {
  return structuredClone(getBarangayProfile(id).seed);
}

/** "Alvin C. Copino" → "alvin.copino"; "Ma. Regine Javier" → "ma.regine.javier". */
export function emailHandle(fullName: string): string {
  return fullName
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.replace(/[^a-z]/g, ''))
    .filter((w) => w.length > 1)
    .join('.');
}

/** Sign-in persona for barangay-scoped roles. */
export function buildBarangayStaffUser(
  role: Extract<StaffRole, 'tanod' | 'barangay_admin'>,
  barangayId: string,
  email?: string,
): StaffUser {
  const p = getBarangayProfile(barangayId);
  if (role === 'tanod') {
    return {
      id: `usr-tanod-${p.id.replace(/^brgy-/, '')}`,
      name: p.staff.tanodName,
      email: email?.trim() || `${emailHandle(p.staff.tanodName)}@${p.emailDomain}`,
      role: 'tanod',
      roleLabel: 'Tanod',
      barangayId: p.id,
      barangayName: p.shortLabel,
      badgeCode: p.staff.tanodBadge,
    };
  }
  return {
    id: `usr-bdrrmc-${p.id.replace(/^brgy-/, '')}`,
    name: p.staff.adminName,
    email: email?.trim() || `${emailHandle(p.staff.adminName)}@${p.emailDomain}`,
    role: 'barangay_admin',
    roleLabel: 'BDRRMC Admin',
    barangayId: p.id,
    barangayName: p.shortLabel,
    badgeCode: p.staff.adminBadge,
  };
}

/**
 * Replace `{token}` placeholders in UI copy with values for a barangay.
 * Tokens: brgyShort, brgyFull, brgyOfficial, brgyName, waterway,
 * waterwayFil, primaryRoute, brgyHotline, bdrrmc, desk.
 */
export function barangayTokens(p: BarangayProfile): Record<string, string> {
  return {
    brgyShort: p.shortLabel,
    brgyFull: p.fullLabel,
    brgyOfficial: p.officialName,
    brgyName: p.name,
    waterway: p.waterway.nameEn,
    waterwayFil: p.waterway.nameFil,
    primaryRoute: p.primaryRouteName,
    brgyHotline: p.hotline?.number ?? CITY_EMERGENCY_HOTLINES[0].number,
    bdrrmc: p.bdrrmcName,
    desk: p.deskName,
  };
}

export function fillTokens(text: string, tokens: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (m, key: string) => tokens[key] ?? m);
}

/** Barangay desk first, then San Pedro CDRRMO and 911. */
export function getEmergencyHotlines(p: BarangayProfile): EmergencyHotline[] {
  return p.hotline ? [p.hotline, ...CITY_EMERGENCY_HOTLINES] : CITY_EMERGENCY_HOTLINES;
}

/** Purok filter chips: "All" followed by the barangay's purok codes. */
export function getPurokFilterList(p: BarangayProfile): string[] {
  return ['All', ...p.puroks.map((x) => x.code)];
}

/** "Purok 1" from a code like "P1" (label text before the " — " separator). */
export function purokShortName(p: BarangayProfile, code: string): string {
  const opt = p.puroks.find((x) => x.code === code);
  return opt ? opt.label.split(' — ')[0] : code;
}

/**
 * Tanod + BDRRMC admin accounts for every generated barangay (all except the
 * hand-made Cuyab and Riverside, whose accounts are listed in seedData).
 */
export function buildGeneratedStaffAccounts(): ManagedLguAccount[] {
  return BARANGAY_PROFILES.filter((p) => p.id !== CUYAB_PROFILE.id && p.id !== RIVERSIDE_PROFILE.id).flatMap(
    (p) => {
      const key = p.id.replace(/^brgy-/, '');
      return [
        {
          id: `acc-${key}-tanod`,
          name: p.staff.tanodName,
          email: `${emailHandle(p.staff.tanodName)}@${p.emailDomain}`,
          role: 'tanod' as const,
          roleScopeLabel: `Tanod • ${p.shortLabel}`,
          mobileRoleLabel: `Tanod • ${p.shortLabel}`,
          barangayId: p.id,
          status: 'Active' as const,
          mfaEnabled: true,
        },
        {
          id: `acc-${key}-bdrrmc`,
          name: p.staff.adminName,
          email: `${emailHandle(p.staff.adminName)}@${p.emailDomain}`,
          role: 'barangay_admin' as const,
          roleScopeLabel: 'Brgy. Admin • MFA',
          mobileRoleLabel: `Barangay Admin • ${p.name}`,
          barangayId: p.id,
          status: 'Active' as const,
          mfaEnabled: true,
        },
      ];
    },
  );
}
