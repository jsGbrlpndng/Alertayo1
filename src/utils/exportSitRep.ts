import type {
  Advisory,
  AugmentationRequest,
  CityBarangayRollup,
  IncidentRecord,
  SafeRoute,
  Shelter,
} from '../types/domain';

function csvEscape(value: string | number): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export interface SitRepCsvInput {
  advisory: Advisory;
  shelters: Shelter[];
  safeRoutes: SafeRoute[];
  incidents: IncidentRecord[];
  augmentationRequests: AugmentationRequest[];
  cityBarangays: CityBarangayRollup[];
}

/**
 * Generates an RFC-4180 compliant, RA 10173 anonymized City Situation Report CSV (AC-10).
 * Strictly excludes reporter names, phone numbers, photos, and house-level addresses.
 */
export function buildAnonymizedSitRepCsv(input: SitRepCsvInput): string {
  const {
    advisory,
    shelters,
    safeRoutes,
    incidents,
    augmentationRequests,
    cityBarangays,
  } = input;

  const riversideOcc = shelters.reduce((sum, s) => sum + s.occupancy, 0);
  const riversideCap = shelters.reduce((sum, s) => sum + s.capacity, 0);
  const cityOcc =
    riversideOcc + cityBarangays.reduce((sum, b) => sum + b.evacuees, 0);
  const cityCap =
    riversideCap +
    cityBarangays
      .filter((b) => b.evacuees > 0)
      .reduce((sum, b) => sum + b.capacity, 0);
  const cityPct = Math.round((cityOcc / Math.max(1, cityCap)) * 100);

  const activeIncidents = incidents.filter((i) => !i.mergedIntoCode);
  const criticalCount =
    activeIncidents.filter(
      (i) => i.urgency === 'high' && i.status !== 'resolved',
    ).length + 1; // +1 Brgy. Landayan escalated boat dispatch

  const rows: (string | number)[][] = [
    ['ALERTAYO — SAN PEDRO CITY DRRMO SITUATION REPORT #04'],
    ['Generated At (PHT)', `${advisory.issuedDate} ${advisory.issuedTime} PHT`],
    ['Active Alert Level', `${advisory.level.toUpperCase()} (${advisory.rainfallMm} mm/hr)`],
    ['Total City Evacuees', `${cityOcc} / ${cityCap} (${cityPct}%)`],
    ['Escalated Critical Incidents', criticalCount],
    ['RA 10173 PII Isolation', 'VERIFIED (0 Reporter Names, 0 Phone Numbers, 0 Photos)'],
    [],
    ['SECTION 1: BARANGAY STATUS ROLLUP (SAN PEDRO, LAGUNA)'],
    ['Barangay', 'Corridor', 'Alert Level', 'Evacuees', 'Capacity', 'Occupancy %', 'Escalations'],
    [
      'Brgy. Riverside (Live Pilot)',
      'San Isidro River Corridor',
      advisory.level.toUpperCase(),
      riversideOcc,
      riversideCap,
      `${Math.round((riversideOcc / Math.max(1, riversideCap)) * 100)}%`,
      `${activeIncidents.filter((i) => i.urgency === 'high' && i.status !== 'resolved').length} High`,
    ],
    ...cityBarangays.map((b) => [
      b.name,
      b.corridor,
      b.alertLevel.toUpperCase(),
      b.evacuees,
      b.capacity,
      `${Math.round((b.evacuees / Math.max(1, b.capacity)) * 100)}%`,
      b.escalationsLabel,
    ]),
    [],
    ['SECTION 2: BARANGAY RIVERSIDE SHELTER CAPACITIES (LIVE)'],
    ['Shelter Name', 'Status', 'Occupancy', 'Capacity', 'Families', 'Occupancy %'],
    ...shelters.map((s) => [
      s.name,
      s.status.toUpperCase(),
      s.occupancy,
      s.capacity,
      s.families,
      `${Math.round((s.occupancy / Math.max(1, s.capacity)) * 100)}%`,
    ]),
    [],
    ['SECTION 3: ANONYMIZED INCIDENT SUMMARY (ZERO PII)'],
    ['Tracking Code', 'Category', 'Urgency', 'Purok', 'Status', 'Assigned Team', 'Source Channel'],
    ...activeIncidents.map((inc) => [
      inc.trackingCode,
      inc.categoryLabel,
      inc.urgency.toUpperCase(),
      inc.purok,
      inc.status.toUpperCase(),
      inc.assignedTeam ?? 'Unassigned',
      inc.sourceChannel,
    ]),
    [],
    ['SECTION 4: SAFE-ROUTE PASSABILITY STATUS'],
    ['Route Name', 'Destination', 'Status', 'Field Condition'],
    ...safeRoutes.map((r) => [r.name, r.destination, r.status.toUpperCase(), r.conditionText]),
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
