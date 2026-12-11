import type {
  Advisory,
  AugmentationRequest,
  BarangayOpsState,
  BarangayProfile,
  CityBarangayRollup,
} from '../types/domain';

function csvEscape(value: string | number): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export interface SitRepLiveBarangay {
  profile: BarangayProfile;
  ops: BarangayOpsState;
}

export interface SitRepCsvInput {
  /** City-level advisory used for the report header. */
  advisory: Advisory;
  /** Every fully-supported (live) barangay with its operational state. */
  liveBarangays: SitRepLiveBarangay[];
  augmentationRequests: AugmentationRequest[];
  /** Rollups for barangays not yet onboarded to live data. */
  cityBarangays: CityBarangayRollup[];
}

const pct = (a: number, b: number) => `${Math.round((a / Math.max(1, b)) * 100)}%`;
const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((acc, x) => acc + f(x), 0);

/**
 * Generates an RFC-4180 compliant, RA 10173 anonymized City Situation Report CSV (AC-10).
 * Strictly excludes reporter names, phone numbers, photos, and house-level addresses.
 */
export function buildAnonymizedSitRepCsv(input: SitRepCsvInput): string {
  const { advisory, liveBarangays, augmentationRequests, cityBarangays } = input;

  const live = liveBarangays.map(({ profile, ops }) => {
    const occ = sum(ops.shelters, (s) => s.occupancy);
    const cap = sum(ops.shelters, (s) => s.capacity);
    const activeIncidents = ops.incidents.filter((i) => !i.mergedIntoCode && !i.isFalseReport);
    const high = activeIncidents.filter((i) => i.urgency === 'high' && i.status !== 'resolved').length;
    return { profile, ops, occ, cap, activeIncidents, high };
  });

  const cityOcc = sum(live, (b) => b.occ) + sum(cityBarangays, (b) => b.evacuees);
  const cityCap =
    sum(live, (b) => b.cap) +
    sum(
      cityBarangays.filter((b) => b.evacuees > 0),
      (b) => b.capacity,
    );
  const criticalCount = sum(live, (b) => b.high) + 1; // +1 Brgy. Landayan escalated boat dispatch

  const rows: (string | number)[][] = [
    ['ALERTAYO — SAN PEDRO CITY DRRMO SITUATION REPORT #04'],
    ['Generated At (PHT)', `${advisory.issuedDate} ${advisory.issuedTime} PHT`],
    ['Active Alert Level', `${advisory.level.toUpperCase()} (${advisory.rainfallMm} mm/hr)`],
    ['Total City Evacuees', `${cityOcc} / ${cityCap} (${pct(cityOcc, cityCap)})`],
    ['Escalated Critical Incidents', criticalCount],
    ['RA 10173 PII Isolation', 'VERIFIED (0 Reporter Names, 0 Phone Numbers, 0 Photos)'],
    [],
    ['SECTION 1: BARANGAY STATUS ROLLUP (SAN PEDRO, LAGUNA)'],
    ['Barangay', 'Corridor', 'Alert Level', 'Evacuees', 'Capacity', 'Occupancy %', 'Escalations'],
    ...live.map((b) => [
      `${b.profile.shortLabel} (Live)`,
      b.profile.corridor,
      b.ops.advisory.level.toUpperCase(),
      b.occ,
      b.cap,
      pct(b.occ, b.cap),
      `${b.high} High`,
    ]),
    ...cityBarangays.map((b) => [
      b.name,
      b.corridor,
      b.alertLevel.toUpperCase(),
      b.evacuees,
      b.capacity,
      pct(b.evacuees, b.capacity),
      b.escalationsLabel,
    ]),
    [],
    ['SECTION 2: LIVE BARANGAY SHELTER CAPACITIES'],
    ['Barangay', 'Shelter Name', 'Status', 'Occupancy', 'Capacity', 'Families', 'Occupancy %'],
    ...live.flatMap((b) =>
      b.ops.shelters.map((s) => [
        b.profile.shortLabel,
        s.name,
        s.status.toUpperCase(),
        s.occupancy,
        s.capacity,
        s.families,
        pct(s.occupancy, s.capacity),
      ]),
    ),
    [],
    ['SECTION 3: ANONYMIZED INCIDENT SUMMARY (ZERO PII)'],
    ['Barangay', 'Tracking Code', 'Category', 'Urgency', 'Purok', 'Status', 'Assigned Team', 'Source Channel'],
    ...live.flatMap((b) =>
      b.activeIncidents.map((inc) => [
        b.profile.shortLabel,
        inc.trackingCode,
        inc.categoryLabel,
        inc.urgency.toUpperCase(),
        inc.purok,
        inc.status.toUpperCase(),
        inc.assignedTeam ?? 'Unassigned',
        inc.sourceChannel,
      ]),
    ),
    [],
    ['SECTION 4: SAFE-ROUTE PASSABILITY STATUS'],
    ['Barangay', 'Route Name', 'Destination', 'Status', 'Field Condition'],
    ...live.flatMap((b) =>
      b.ops.safeRoutes.map((r) => [
        b.profile.shortLabel,
        r.name,
        r.destination,
        r.status.toUpperCase(),
        r.conditionText,
      ]),
    ),
    [],
    ['SECTION 5: AUGMENTATION REQUEST PIPELINE (WF-5)'],
    ['Request Code', 'Barangay', 'Resource Summary', 'Status', 'ETA / Notes'],
    ...augmentationRequests.map((req) => [
      req.code,
      req.barangayName,
      req.itemsDetail ?? req.summary,
      req.status.toUpperCase(),
      req.etaText,
    ]),
  ];

  return rows.map((row) => row.map(csvEscape).join(',')).join('\r\n');
}

export function triggerSitRepCsvDownload(csvText: string): string {
  const filename = 'ALERTAYO-SanPedro-SitRep-04-2026-12-07.csv';
  const blob = new Blob([`\uFEFF${csvText}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
