import type {
  BarangayOpsState,
  BarangayProfile,
  EmergencyHotline,
  StaffRole,
  StaffUser,
} from '../../types/domain';
import { CITY_EMERGENCY_HOTLINES } from '../seedData';
import { CUYAB_PROFILE } from './cuyab';
import { RIVERSIDE_PROFILE } from './riverside';

/**
 * Registry of every barangay ALERTAYO fully supports.
 *
 * To onboard another barangay: create `src/data/barangays/<name>.ts` that
 * exports a `BarangayProfile`, then add it to this list. Every portal
 * (resident, tanod, BDRRMC, CDRRMO, admin) picks it up automatically.
 */
export const BARANGAY_PROFILES: BarangayProfile[] = [CUYAB_PROFILE, RIVERSIDE_PROFILE];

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
      id: `usr-tanod-${p.name.toLowerCase()}`,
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
    id: `usr-bdrrmc-${p.name.toLowerCase()}`,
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
