import type { BarangayProfile } from '../../types/domain';
import {
  RIVERSIDE_ADVISORY_TEMPLATES,
  RIVERSIDE_INITIAL_ADVISORY,
  RIVERSIDE_INITIAL_ADVISORY_FEED,
  RIVERSIDE_INITIAL_INCIDENTS,
  RIVERSIDE_INITIAL_OFFLINE_QUEUE,
  RIVERSIDE_INITIAL_RELIEF_DISTRIBUTIONS,
  RIVERSIDE_INITIAL_RELIEF_STOCK,
  RIVERSIDE_INITIAL_RELIEF_STOCK_BY_SHELTER,
  RIVERSIDE_INITIAL_ROAD_AUDIT_LOGS,
  RIVERSIDE_INITIAL_SAFE_ROUTES,
  RIVERSIDE_INITIAL_SHELTERS,
} from './riversideSeed';

/**
 * Barangay Riverside, San Pedro, Laguna — the original ALERTAYO pilot.
 * Geometry and sites below are carried over unchanged from the original
 * pilot build (Penpot canvas reference 14.3321° N, 121.0281° E).
 */
export const RIVERSIDE_PROFILE: BarangayProfile = {
  id: 'brgy-riverside',
  psgc: '043425013',
  name: 'Riverside',
  shortLabel: 'Brgy. Riverside',
  fullLabel: 'Brgy. Riverside, San Pedro',
  officialName: 'Barangay Riverside',
  coverage: 'live',
  corridor: 'San Isidro River Corridor',
  bdrrmcName: 'Brgy. Riverside BDRRMC',
  deskName: 'Barangay Riverside Operations Desk',
  smsSender: 'BRGY RIVERSIDE',
  emailDomain: 'riverside.sanpedro.gov.ph',
  map: {
    center: [14.3335, 121.0298],
    bounds: [
      [14.3296, 121.0254],
      [14.3366, 121.0346],
    ],
    /* Administrative boundary — OpenStreetMap relation 11176639 (verified). */
    boundary: [
      [14.33269, 121.02566], [14.33257, 121.02597], [14.33166, 121.02676], [14.33152, 121.02684],
      [14.33108, 121.02727], [14.33116, 121.02741], [14.3313, 121.02786], [14.33146, 121.02811],
      [14.33153, 121.02827], [14.33156, 121.02855], [14.33159, 121.02875], [14.33174, 121.02907],
      [14.33267, 121.02934], [14.33347, 121.02961], [14.33339, 121.02915], [14.33335, 121.02866],
      [14.33372, 121.02646], [14.33324, 121.02619], [14.33313, 121.02594], [14.33291, 121.02577],
      [14.33269, 121.02566],
    ],
    defaultPin: [14.3316, 121.0268],
    attribution: '&copy; OpenStreetMap contributors',
  },
  waterway: {
    nameEn: 'San Isidro River',
    nameFil: 'Ilog San Isidro',
    gaugeLabel: 'River Level Gauge',
    paths: [
      [
        [14.3272, 121.0235],
        [14.3296, 121.0262],
        [14.3318, 121.0282],
        [14.3342, 121.0308],
        [14.3368, 121.0332],
        [14.3392, 121.0365],
      ],
    ],
  },
  hazardZones: [
    {
      id: 'fz-purok-1-2',
      name: 'Purok 1 & 2 — San Isidro Riverbank (High Flood Risk)',
      risk: 'high',
      coordinates: [
        [14.3302, 121.0252],
        [14.3334, 121.0276],
        [14.3324, 121.0302],
        [14.3292, 121.0278],
      ],
    },
    {
      id: 'fz-purok-3',
      name: 'Purok 3 — Main Access Lowland (Moderate Runoff)',
      risk: 'moderate',
      coordinates: [
        [14.3334, 121.0288],
        [14.3362, 121.0314],
        [14.3346, 121.0338],
        [14.332, 121.031],
      ],
    },
  ],
  puroks: [
    { code: 'P1', label: 'Purok 1 — San Isidro Riverbank', smsSubscribers: 912, smsPriority: 168 },
    { code: 'P2', label: 'Purok 2 — Riverside Lower', smsSubscribers: 788, smsPriority: 121 },
    { code: 'P3', label: 'Purok 3 — Main Access Rd', smsSubscribers: 664, smsPriority: 97 },
    { code: 'P4', label: 'Purok 4 — San Isidro Annex', smsSubscribers: 702, smsPriority: 110 },
    { code: 'P5', label: 'Purok 5 — Upper High Road', smsSubscribers: 540, smsPriority: 84 },
    { code: 'P6', label: 'Purok 6 — Covered Court Area', smsSubscribers: 596, smsPriority: 92 },
  ],
  defaultPuroks: ['P1', 'P2'],
  primaryRouteName: 'San Isidro High Rd',
  hotline: {
    id: 'hl-brgy',
    shortNameEn: 'Brgy. Riverside Desk',
    nameEn: 'Barangay Riverside Emergency Desk',
    nameFil: 'Barangay Riverside Emergency Desk',
    number: '(02) 8868-1204',
    displaySub: '(02) 8868-1204 • 0917-555-0192',
    telHref: 'tel:+63288681204',
  },
  staff: {
    tanodName: 'Kenneth Delicano',
    tanodBadge: 'TANOD-01',
    adminName: 'Stephanie Maniquiz',
    adminBadge: 'BDRRMC-01',
  },
  sampleReportDescription:
    'Water entered ground floor. Need assistance moving 1 senior citizen and 1 infant to Riverside Covered Court.',
  advisoryTemplates: RIVERSIDE_ADVISORY_TEMPLATES,
  seed: {
    advisory: RIVERSIDE_INITIAL_ADVISORY,
    advisoryFeed: RIVERSIDE_INITIAL_ADVISORY_FEED,
    roadAuditLogs: RIVERSIDE_INITIAL_ROAD_AUDIT_LOGS,
    shelters: structuredClone(RIVERSIDE_INITIAL_SHELTERS),
    safeRoutes: RIVERSIDE_INITIAL_SAFE_ROUTES,
    incidents: RIVERSIDE_INITIAL_INCIDENTS,
    reliefStock: RIVERSIDE_INITIAL_RELIEF_STOCK,
    reliefStockByShelter: RIVERSIDE_INITIAL_RELIEF_STOCK_BY_SHELTER,
    reliefDistributions: RIVERSIDE_INITIAL_RELIEF_DISTRIBUTIONS,
  },
  offlineQueueSeed: RIVERSIDE_INITIAL_OFFLINE_QUEUE.map((q) => ({
    ...q,
    barangayId: 'brgy-riverside',
  })),
  dataNotes: {
    verified: ['Barangay boundary from OpenStreetMap relation 11176639 (PSGC 043425013).'],
    simulated: [
      'Shelters, routes, flood zones, incidents and relief stock carried over from the original ALERTAYO build.',
    ],
    sources: [
      { label: 'OpenStreetMap relation 11176639', url: 'https://www.openstreetmap.org/relation/11176639' },
    ],
  },
};
