/**
 * Barangay Cuyab, City of San Pedro, Laguna — PRIMARY focus barangay.
 *
 * WHAT IS VERIFIED (researched 2026-12-11):
 *  - Administrative boundary: OpenStreetMap relation 6236952 (PSGC 043425002),
 *    simplified to 57 vertices (≈7.6 m max deviation). The OSM relation has a
 *    ~200 m gap at the lakeshore, closed with the shared Laguna de Bay shoreline
 *    way 109504818.
 *  - Roads and waterways: OSM ways (Tunasan River, San Pedro River, Laguna de Bay
 *    shoreline, the main tertiary road, Camella Homes Ave, Vergara St).
 *  - Shelter buildings: real, mapped OSM buildings inside the Cuyab boundary.
 *    For this prototype they are presented as evacuation centers; no opened
 *    public source names them as such, so confirm before any real deployment.
 *  - Population: 21,422 (2020 census, PSA via citypopulation.de / PhilAtlas).
 *  - Hazard context: Cuyab is a low-lying lakeshore barangay with repeated
 *    reported flooding from Laguna de Bay and the Tunasan River (Inquirer 2012,
 *    Manila Bulletin 2022, OpinYon 2024).
 *
 * WHAT IS SIMULATED (demo scenario):
 *  - Occupancy / capacity, incidents, relief stock, advisories, route status.
 *  - Hazard-zone polygons (approximate, drawn along the documented waterways).
 *  - Zones 1–6 are ALERTAYO planning zones based on OSM neighbourhood names —
 *    the official purok list could not be found and should replace them.
 *  - Staff and resident names are fictional personas, not real people.
 */
import type {
  AdvisoryTemplate,
  BarangayProfile,
  IncidentMilestone,
  IncidentRecord,
  IncidentStatus,
  ReliefStockItem,
} from '../../types/domain';

const BRGY = 'Brgy. Cuyab';
const BDRRMC = 'Brgy. Cuyab BDRRMC';

/* ---------------------------------------------------------------------------
   Geometry (OpenStreetMap contributors, ODbL) — [lat, lng]
   --------------------------------------------------------------------------- */

const CUYAB_BOUNDARY: [number, number][] = [
  [14.37125, 121.07078], [14.37149, 121.07059], [14.37161, 121.06995], [14.37237, 121.06824],
  [14.37228, 121.06776], [14.37103, 121.06519], [14.37133, 121.06409], [14.37188, 121.06338],
  [14.37203, 121.06218], [14.37244, 121.06184], [14.37353, 121.06145], [14.37455, 121.06054],
  [14.37586, 121.05977], [14.37675, 121.05902], [14.3769, 121.05833], [14.37769, 121.05784],
  [14.37832, 121.05762], [14.37886, 121.05761], [14.38047, 121.05835], [14.38003, 121.05733],
  [14.37952, 121.05689], [14.3792, 121.0564], [14.37887, 121.05634], [14.37801, 121.05649],
  [14.37762, 121.05584], [14.37707, 121.0556], [14.37536, 121.05413], [14.37413, 121.05389],
  [14.37401, 121.05357], [14.37493, 121.05366], [14.37504, 121.05345], [14.37507, 121.05301],
  [14.37496, 121.05273], [14.3745, 121.05244], [14.37425, 121.0525], [14.37411, 121.05284],
  [14.37396, 121.05286], [14.3734, 121.05257], [14.37306, 121.05268], [14.37255, 121.05246],
  [14.3713, 121.05572], [14.36907, 121.05764], [14.36887, 121.05814], [14.36888, 121.05841],
  [14.36909, 121.05868], [14.36949, 121.05893], [14.3691, 121.06017], [14.36928, 121.06167],
  [14.36923, 121.06366], [14.36982, 121.06678], [14.37059, 121.06961], [14.37066, 121.07267],
  [14.37121, 121.07312], [14.37157, 121.07202], [14.37141, 121.07181], [14.37149, 121.07125],
  [14.3712, 121.07098], [14.37125, 121.07078],
];

/** Tunasan River — north / north-west boundary with Tunasan, Muntinlupa (OSM ways 361730105, 408345473). */
const TUNASAN_RIVER: [number, number][] = [
  [14.36731, 121.04549], [14.36737, 121.04854], [14.37005, 121.05178], [14.37487, 121.0526],
  [14.37413, 121.05389], [14.3792, 121.0564], [14.38047, 121.05835],
];

/** San Pedro River — south boundary (OSM ways 434880429, 434880430, 879058273). */
const SAN_PEDRO_RIVER: [number, number][] = [
  [14.36623, 121.05627], [14.36688, 121.05666], [14.36705, 121.05739], [14.36873, 121.05728],
  [14.36907, 121.05754], [14.36888, 121.05841], [14.36949, 121.05893], [14.3691, 121.06017],
  [14.36923, 121.06366], [14.37059, 121.06961], [14.37066, 121.07267],
];

/** Laguna de Bay shoreline segment at Cuyab's eastern tip (OSM way 109504818). */
const LAGUNA_SHORELINE: [number, number][] = [
  [14.37066, 121.07267], [14.37121, 121.07312], [14.37157, 121.07202], [14.37146, 121.07189],
  [14.37148, 121.07143], [14.37142, 121.07113], [14.3712, 121.07098], [14.37125, 121.07078],
];

/* Real road polylines (OSM). The main tertiary road is unnamed in OSM. */
const MAIN_ROAD_NORTH: [number, number][] = [
  [14.37635, 121.05514], [14.37616, 121.05548], [14.3759, 121.05579], [14.37517, 121.0564],
  [14.37429, 121.0573], [14.37417, 121.05747], [14.37415, 121.05759], [14.37432, 121.05783],
  [14.37419, 121.05813], [14.374, 121.05872], [14.37369, 121.05904],
];
const MAIN_ROAD_SOUTH: [number, number][] = [
  [14.36908, 121.06078], [14.37183, 121.06009], [14.37225, 121.0599],
];
const CAMELLA_HOMES_AVE: [number, number][] = [
  [14.37187, 121.05469], [14.37274, 121.05504], [14.37294, 121.05514], [14.37349, 121.0555],
  [14.37374, 121.05565],
];
const VERGARA_ST: [number, number][] = [
  [14.36956, 121.06067], [14.36963, 121.06187], [14.36966, 121.0622], [14.36958, 121.06274],
  [14.36964, 121.06302], [14.36967, 121.06314],
];

/* ---------------------------------------------------------------------------
   Zones (planning zones — official purok list not yet available)
   --------------------------------------------------------------------------- */

const ZONES = [
  { code: 'P1', label: 'Zone 1 — Tunasan Riverbank (North)', smsSubscribers: 1184, smsPriority: 212 },
  { code: 'P2', label: 'Zone 2 — Camella Homes South & Milan', smsSubscribers: 1326, smsPriority: 178 },
  { code: 'P3', label: 'Zone 3 — Main Road & School Area', smsSubscribers: 962, smsPriority: 131 },
  { code: 'P4', label: 'Zone 4 — Quezon St & Vergara Compound', smsSubscribers: 1048, smsPriority: 164 },
  { code: 'P5', label: 'Zone 5 — Elvinda 7', smsSubscribers: 874, smsPriority: 119 },
  { code: 'P6', label: 'Zone 6 — Lakeshore (Laguna de Bay)', smsSubscribers: 1092, smsPriority: 226 },
];

/* ---------------------------------------------------------------------------
   Scenario helpers
   --------------------------------------------------------------------------- */

const STEP_TITLES: Record<IncidentStatus, [string, string]> = {
  received: ['Received / Logged', 'Natanggap / Naitala'],
  verified: ['Verified by Responder', 'Bineripika ng Responder'],
  dispatched: ['Responder Dispatched', 'Ipinadala ang Responder'],
  resolved: ['Resolved & Closed', 'Nalutas at Isinara'],
};
const STEPS: IncidentStatus[] = ['received', 'verified', 'dispatched', 'resolved'];

function milestones(
  current: IncidentStatus,
  times: Partial<Record<IncidentStatus, string>>,
  details: Partial<Record<IncidentStatus, [string, string]>>,
): IncidentMilestone[] {
  const idx = STEPS.indexOf(current);
  return STEPS.map((step, i) => ({
    step,
    title: STEP_TITLES[step][0],
    titleFil: STEP_TITLES[step][1],
    timestamp: i <= idx ? (times[step] ?? '—') : 'Pending',
    detail: details[step]?.[0] ?? (i <= idx ? 'Completed.' : 'Pending.'),
    detailFil: details[step]?.[1] ?? (i <= idx ? 'Tapos na.' : 'Hinihintay.'),
    completed: i <= idx,
    active: i === idx,
  }));
}

function stock(
  food: [string, number, ReliefStockItem['status']],
  water: [string, number, ReliefStockItem['status']],
  hygiene: [string, number, ReliefStockItem['status']],
  bedding: [string, number, ReliefStockItem['status']],
  meds: [string, number, ReliefStockItem['status']],
  infant: [string, number, ReliefStockItem['status']],
): ReliefStockItem[] {
  const row = (
    id: string,
    name: string,
    shortName: string,
    unit: string,
    [quantityLabel, distributedCount, status]: [string, number, ReliefStockItem['status']],
  ): ReliefStockItem => ({ id, name, shortName, quantityLabel, unit, distributedCount, status });
  return [
    row('rs-food', 'Food Packs', 'Food', 'packs', food),
    row('rs-water', 'Drinking Water', 'Water', 'gallons', water),
    row('rs-hygiene', 'Hygiene Kits', 'Hygiene', 'kits', hygiene),
    row('rs-bedding', 'Blankets & Sleeping Mats', 'Bedding', 'sets', bedding),
    row('rs-meds', 'Basic Medicine & First Aid', 'Medicine', 'kits', meds),
    row('rs-infant', 'Infant & Senior Supplies', 'Infant', 'packs', infant),
  ];
}

const ES_STOCK = stock(
  ['140 packs', 88, 'adequate'],
  ['12 gallons', 74, 'critical'],
  ['36 kits', 30, 'low'],
  ['120 sets', 52, 'adequate'],
  ['26 kits', 11, 'adequate'],
  ['16 packs', 20, 'low'],
);

const TEMPLATES: AdvisoryTemplate[] = [
  {
    id: 'tpl-preemptive',
    labelShort: 'Pre-Emptive Evacuation (Riverbank & Lakeshore)',
    labelDesktop: 'Pre-Emptive Evacuation — Tunasan Riverbank & Lakeshore Zones',
    level: 'orange',
    puroks: ['P1', 'P6'],
    title: 'Orange Pre-Emptive • Zone 1 & 6',
    messageEn:
      'Tunasan River and Laguna de Bay rising. Zone 1 (Tunasan riverbank) and Zone 6 (lakeshore) households with seniors (60+), PWDs, and infants: move to Cuyab Elementary School via the Main Road before 4:00 PM.',
    messageFil:
      'Tumataas ang Ilog Tunasan at Laguna de Bay. Ang mga pamilyang may senior, PWD, at sanggol sa Zone 1 at Zone 6 ay lumikas sa Cuyab Elementary School gamit ang Main Road bago mag-4:00 PM.',
  },
  {
    id: 'tpl-red-evac',
    labelShort: 'Red Warning — Immediate Evacuation',
    labelDesktop: 'Red Rainfall Surge — Mandatory Immediate Evacuation',
    level: 'red',
    puroks: ['P1', 'P4', 'P6'],
    title: 'Red Mandatory Evac • Zones 1, 4 & 6',
    messageEn:
      'RED WARNING (>30mm/hr): River and lake overflowing. All Zone 1, 4 & 6 residents must evacuate immediately to Cuyab Elementary School or the Cuyab High School Annex via the Main Road.',
    messageFil:
      'RED WARNING (>30mm/hr): Umaapaw ang ilog at lawa. Lahat ng residente sa Zone 1, 4 at 6 ay lumikas na agad sa Cuyab Elementary School o Cuyab High School Annex gamit ang Main Road.',
  },
  {
    id: 'tpl-yellow-monitor',
    labelShort: 'Yellow Advisory — Riverbank Monitor',
    labelDesktop: 'Yellow Rainfall — Monitor Riverbank & Lakeshore Zones',
    level: 'yellow',
    puroks: ['P1', 'P4', 'P5', 'P6'],
    title: 'Yellow Monitor • Low-Lying Zones',
    messageEn:
      'Heavy rain expected (7.5–15mm/hr). Prepare household Go-Bags, charge powerbanks, and monitor Tunasan River and Laguna de Bay updates from Brgy. Cuyab BDRRMC.',
    messageFil:
      'Inaasahan ang malakas na ulan (7.5–15mm/hr). Ihanda ang Go-Bag, i-charge ang powerbank, at mag-antabay sa abiso ng Brgy. Cuyab BDRRMC tungkol sa Ilog Tunasan at Laguna de Bay.',
  },
  {
    id: 'tpl-all-clear',
    labelShort: 'All-Clear — Safe Return Protocol',
    labelDesktop: 'All-Clear Notice — Floodwaters Receding Safely',
    level: 'normal',
    puroks: ZONES.map((z) => z.code),
    title: 'All-Clear Notice • All Zones',
    messageEn:
      'All-Clear issued by Brgy. Cuyab BDRRMC. Floodwaters have receded. Inspect electrical outlets before turning on main breakers.',
    messageFil:
      'All-Clear mula sa Brgy. Cuyab BDRRMC. Humupa na ang baha. Suriin ang mga saksakan bago buksan ang kuryente.',
  },
];

const INCIDENTS: IncidentRecord[] = [
  {
    id: 'inc-0201',
    trackingCode: 'ALR-2026-0201',
    category: 'rescue',
    categoryLabel: 'Trapped / Rescue Needed',
    urgency: 'high',
    purok: 'Zone 1',
    landmark: 'Tunasan Riverbank, near Tunasa–Cuyab Bridge',
    lat: 14.3758,
    lng: 121.0552,
    description:
      'Rising river water entered ground floor; elderly couple and infant unable to wade out.',
    priorityFlags: ['senior', 'infant'],
    householdMembers: 4,
    ageMinutes: 16,
    sourceChannel: 'Web Resident',
    status: 'received',
    officialRemark:
      'Critical rescue alert logged — awaiting immediate Tanod verification & boat dispatch.',
    officialRemarkFil: 'Kritikal na ulat ng rescue — naghihintay ng agarang beripikasyon ng Tanod.',
    createdAt: '2026-12-07T14:11:00+08:00',
    reporterName: 'Irish May N. Arabaca',
    reporterPhone: '0917-604-3381',
    photoSizeKb: 172,
    milestones: milestones('received', { received: '2:11 PM' }, {
      received: ['Critical rescue submitted via Resident Portal.', 'Kritikal na ulat sa Resident Portal.'],
      verified: ['Awaiting Tanod verification.', 'Hinihintay ang beripikasyon ng Tanod.'],
    }),
  },
  {
    id: 'inc-0202',
    trackingCode: 'ALR-2026-0202',
    duplicateCandidateCode: 'ALR-2026-0203',
    duplicateDistanceM: 40,
    category: 'flooding',
    categoryLabel: 'Flooding (Waist-Deep)',
    urgency: 'high',
    purok: 'Zone 6',
    landmark: 'Lakeshore end of Vergara Street',
    lat: 14.3697,
    lng: 121.0629,
    description: 'Lake water waist-deep along the lakeshore end of Vergara Street; 2 seniors inside.',
    priorityFlags: ['senior'],
    householdMembers: 5,
    ageMinutes: 14,
    sourceChannel: 'Web Resident',
    status: 'received',
    assignedTeam: 'Tanod Rescue Team Alpha (Boat Ready)',
    officialRemark: 'Possible duplicate of ALR-2026-0203 (40m). Review before dispatch.',
    officialRemarkFil: 'Posibleng kapareho ng ALR-2026-0203 (40m). Suriin bago ipadala.',
    createdAt: '2026-12-07T14:13:00+08:00',
    reporterName: 'Jay Coballes',
    reporterPhone: '0918-227-5146',
    milestones: milestones('received', { received: '2:13 PM' }, {
      received: ['Submitted via Web Resident Portal.', 'Isinumite sa Web Portal.'],
    }),
  },
  {
    id: 'inc-0203',
    trackingCode: 'ALR-2026-0203',
    category: 'flooding',
    categoryLabel: 'Flooding (Waist-Deep)',
    urgency: 'high',
    purok: 'Zone 6',
    landmark: 'Vergara Street (40m from lakeshore end)',
    lat: 14.36962,
    lng: 121.06255,
    description: 'Neighbour reporting waist-deep floodwater on Vergara Street.',
    priorityFlags: ['senior'],
    householdMembers: 3,
    ageMinutes: 10,
    sourceChannel: 'Web Resident',
    status: 'received',
    officialRemark:
      'Spatial duplicate detected 40m from ALR-2026-0202. Queued for Barangay Tanod merge.',
    officialRemarkFil: 'May malapit na ulat (40m) sa ALR-2026-0202. Naka-queue sa Barangay Tanod.',
    createdAt: '2026-12-07T14:17:00+08:00',
    reporterName: 'David Kristian Vallejera',
    reporterPhone: '0927-310-8854',
    milestones: milestones('received', { received: '2:17 PM' }, {
      received: ['Submitted via Web (40m from ALR-2026-0202).', 'Isinumite sa Web (40m mula sa ALR-2026-0202).'],
    }),
  },
  {
    id: 'inc-0204',
    trackingCode: 'ALR-2026-0204',
    category: 'blocked_road',
    categoryLabel: 'Blocked Road (Debris)',
    urgency: 'moderate',
    purok: 'Zone 2',
    landmark: 'Camella Homes Avenue',
    lat: 14.3729,
    lng: 121.0551,
    description: 'Debris and a fallen branch partially blocking Camella Homes Avenue.',
    priorityFlags: [],
    householdMembers: 1,
    ageMinutes: 42,
    sourceChannel: 'Phone Call',
    status: 'dispatched',
    assignedTeam: 'Tanod Rescue Team Bravo',
    officialRemark: 'Team Bravo en route with chainsaw to clear the avenue.',
    officialRemarkFil: 'Papunta na ang Team Bravo para linisin ang daan.',
    createdAt: '2026-12-07T13:45:00+08:00',
    reporterName: 'Sebastien Bercasio',
    reporterPhone: '0917-552-0697',
    milestones: milestones('dispatched', {
      received: '1:45 PM',
      verified: '1:52 PM',
      dispatched: '2:01 PM',
    }, {
      dispatched: ['Team Bravo dispatched (clearing crew).', 'Ipinadala ang Team Bravo.'],
    }),
  },
  {
    id: 'inc-0205',
    trackingCode: 'ALR-2026-0205',
    category: 'medical_relief',
    categoryLabel: 'Medical / Relief Need',
    urgency: 'moderate',
    purok: 'Zone 3',
    landmark: 'Main Road near Cuyab Elementary School',
    lat: 14.3736,
    lng: 121.0592,
    description: 'Senior evacuee needs maintenance medicine (hypertension).',
    priorityFlags: ['senior'],
    householdMembers: 2,
    ageMinutes: 30,
    sourceChannel: 'Walk-In (Assisted)',
    status: 'verified',
    assignedTeam: 'BHW Medical Desk',
    officialRemark: 'Verified by BHW desk. Medicine release scheduled.',
    officialRemarkFil: 'Bineripika ng BHW desk. Nakatakdang ibigay ang gamot.',
    createdAt: '2026-12-07T13:58:00+08:00',
    reporterName: 'Alvin C. Copino',
    reporterPhone: '0919-448-2203',
    milestones: milestones('verified', { received: '1:58 PM', verified: '2:06 PM' }, {
      received: ['Logged at Barangay Cuyab desk (assisted intake).', 'Naitala sa Barangay Cuyab desk.'],
    }),
  },
  {
    id: 'inc-0206',
    trackingCode: 'ALR-2026-0206',
    category: 'damaged_infra',
    categoryLabel: 'Clogged Drainage',
    urgency: 'low',
    purok: 'Zone 4',
    landmark: 'Quezon Street drainage',
    lat: 14.36975,
    lng: 121.05874,
    description: 'Clogged drainage on Quezon Street causing street ponding.',
    priorityFlags: [],
    householdMembers: 1,
    ageMinutes: 95,
    sourceChannel: 'SMS',
    status: 'resolved',
    assignedTeam: 'Tanod Patrol 2',
    officialRemark: 'Drainage cleared by Tanod Patrol 2.',
    officialRemarkFil: 'Nalinis na ng Tanod Patrol 2 ang kanal.',
    createdAt: '2026-12-07T12:40:00+08:00',
    reporterName: 'Stephanie Maniquiz',
    reporterPhone: '0916-735-1180',
    milestones: milestones('resolved', {
      received: '12:40 PM',
      verified: '12:52 PM',
      dispatched: '1:05 PM',
      resolved: '1:31 PM',
    }, {}),
  },
];

const OSM = (kind: 'way' | 'relation', id: number) => ({
  label: `OpenStreetMap ${kind} ${id}`,
  url: `https://www.openstreetmap.org/${kind}/${id}`,
});

export const CUYAB_PROFILE: BarangayProfile = {
  id: 'brgy-cuyab',
  psgc: '043425002',
  name: 'Cuyab',
  shortLabel: BRGY,
  fullLabel: 'Brgy. Cuyab, San Pedro',
  officialName: 'Barangay Cuyab',
  coverage: 'primary',
  corridor: 'Tunasan River & Laguna de Bay Lakeshore',
  bdrrmcName: BDRRMC,
  deskName: 'Barangay Cuyab Operations Desk',
  smsSender: 'BRGY CUYAB',
  emailDomain: 'cuyab.sanpedro.gov.ph',
  population: {
    count: 21422,
    year: 2020,
    source: {
      label: 'PSA 2020 Census via PhilAtlas',
      url: 'https://www.philatlas.com/luzon/r04a/laguna/san-pedro/cuyab.html',
    },
  },
  map: {
    center: [14.37281, 121.05977],
    bounds: [
      [14.36887, 121.05244],
      [14.38047, 121.07312],
    ],
    boundary: CUYAB_BOUNDARY,
    defaultPin: [14.3741, 121.0578],
    attribution: '&copy; OpenStreetMap contributors',
  },
  waterway: {
    nameEn: 'Tunasan River',
    nameFil: 'Ilog Tunasan',
    gaugeLabel: 'River Level Gauge',
    paths: [TUNASAN_RIVER, SAN_PEDRO_RIVER, LAGUNA_SHORELINE],
  },
  hazardZones: [
    {
      id: 'fz-cuyab-tunasan',
      name: 'Zone 1 — Tunasan Riverbank (approx. flood-prone strip)',
      risk: 'high',
      coordinates: [
        [14.37255, 121.05246], [14.3745, 121.05244], [14.37507, 121.05301], [14.37413, 121.05389],
        [14.37536, 121.05413], [14.37707, 121.0556], [14.37887, 121.05634], [14.3792, 121.0564],
        [14.38047, 121.05835], [14.37886, 121.05761], [14.37762, 121.05664], [14.37600, 121.05540],
        [14.37440, 121.05470], [14.37300, 121.05420],
      ],
    },
    {
      id: 'fz-cuyab-lakeshore',
      name: 'Zone 6 — Laguna de Bay Lakeshore Lowland (approx.)',
      risk: 'high',
      coordinates: [
        [14.37103, 121.06519], [14.37228, 121.06776], [14.37237, 121.06824], [14.37161, 121.06995],
        [14.37149, 121.07059], [14.3712, 121.07098], [14.37149, 121.07125], [14.37141, 121.07181],
        [14.37157, 121.07202], [14.37121, 121.07312], [14.37066, 121.07267], [14.37059, 121.06961],
        [14.36982, 121.06678], [14.36955, 121.06520],
      ],
    },
    {
      id: 'fz-cuyab-sanpedro-river',
      name: 'Zone 4 — San Pedro Riverbank / Vergara St (approx. runoff)',
      risk: 'moderate',
      coordinates: [
        [14.3691, 121.06017], [14.36928, 121.06167], [14.36923, 121.06366], [14.36975, 121.06366],
        [14.36990, 121.06167], [14.36975, 121.06017],
      ],
    },
  ],
  puroks: ZONES,
  defaultPuroks: ['P1', 'P6'],
  primaryRouteName: 'Cuyab Main Road',
  // Barangay desk number not verified from an official source — intentionally omitted.
  staff: {
    tanodName: 'Kenshin Gerard Romulo',
    tanodBadge: 'TANOD-CUY-01',
    adminName: 'Ma. Regine Javier',
    adminBadge: 'BDRRMC-CUY-01',
  },
  sampleReportDescription:
    'Water entered ground floor. Need assistance moving 1 senior citizen and 1 infant to Cuyab Elementary School.',
  advisoryTemplates: TEMPLATES,
  seed: {
    advisory: {
      id: 'adv-cuyab-001',
      level: 'orange',
      rainfallMm: 24,
      riverLevelM: 2.1,
      riverTrend: 'Rising',
      sourceOrg: 'PAGASA • San Pedro CDRRMO',
      issuedTime: '2:15 PM',
      issuedDate: 'Dec 07, 2026',
      affectedPuroks: ['P1', 'P6'],
      titleEn: 'Zone 1 & 6 Advisory',
      titleFil: 'Zone 1 at 6 Babala',
      guidanceEn: [
        'Move seniors (60+), PWDs, and infants from the Tunasan riverbank and lakeshore to Cuyab Elementary School via the Main Road before 4:00 PM.',
        'Avoid the lakeshore end of Vergara Street — waist-deep floodwater marked Impassable.',
        'Always heed physical sirens, barangay megaphones, and patrolling tanods.',
      ],
      guidanceFil: [
        'Lumikas na ang mga senior (60+), PWD, at sanggol mula sa tabing-ilog at tabing-lawa papuntang Cuyab Elementary School gamit ang Main Road bago mag-4:00 PM.',
        'Iwasan ang dulong bahagi ng Vergara Street sa tabing-lawa — lagpas-baywang ang baha.',
        'Laging makinig sa pisikal na sirena, megaphones, at mga nagpapatrolyang tanod.',
      ],
      dangerNoteEn: 'Avoid lakeshore end of Vergara Street — waist-deep floodwater reported.',
      dangerNoteFil: 'Iwasan ang dulo ng Vergara Street sa tabing-lawa — lagpas-baywang ang baha.',
    },
    advisoryFeed: [
      {
        id: 'adv-cuyab-feed-1',
        title: 'Orange Pre-Emptive • Zone 1 & 6',
        level: 'orange',
        sourceOrg: BDRRMC,
        timestamp: '2:15 PM PHT',
        status: 'active',
        readOnly: false,
        puroks: ['P1', 'P6'],
        messageEn:
          'Move seniors, PWDs & infants from the Tunasan riverbank and lakeshore to Cuyab Elementary School via the Main Road before 4:00 PM.',
        messageFil:
          'Zone 1 at 6: lumikas ang mga senior at sanggol sa Cuyab Elementary School bago mag-4 PM.',
      },
      {
        id: 'adv-cuyab-feed-2',
        title: 'Orange Rainfall (15–30 mm/hr)',
        level: 'orange',
        sourceOrg: 'PAGASA / CDRRMO',
        timestamp: '2:00 PM',
        status: 'read_only',
        readOnly: true,
        puroks: ZONES.map((z) => z.code),
        messageEn: 'Official PAGASA / San Pedro CDRRMO regional weather bulletin (locked from editing).',
        messageFil: 'Opisyal na abiso mula sa PAGASA / San Pedro CDRRMO (read-only).',
      },
      {
        id: 'adv-cuyab-feed-3',
        title: 'Yellow Rainfall Advisory',
        level: 'yellow',
        sourceOrg: BDRRMC,
        timestamp: '11:30 AM',
        status: 'superseded',
        readOnly: false,
        puroks: ['P1', 'P6'],
        messageEn: 'Earlier Yellow advisory superseded by 2:15 PM Orange Pre-Emptive notice.',
        messageFil: 'Pinalitan ng 2:15 PM Orange Pre-Emptive advisory.',
      },
    ],
    roadAuditLogs: [
      { id: 'ra-c1', timestamp: '2:08 PM', summary: 'Vergara St (lakeshore end) set to Impassable' },
      { id: 'ra-c2', timestamp: '1:40 PM', summary: 'Camella Homes Ave set to Caution (debris)' },
      { id: 'ra-c3', timestamp: '12:00 PM', summary: 'Main Road verified Passable' },
    ],
    shelters: [
      {
        id: 'shelter-cuyab-es',
        name: 'Cuyab Elementary School',
        shortName: 'Cuyab ES',
        occupancy: 186,
        capacity: 300,
        families: 41,
        status: 'open',
        facilities: ['Public school (DepEd ID 108420)'],
        recommendedRouteId: 'route-cuyab-main-north',
        walkDistanceText: 'Cuyab Main Road (north) • Passable',
        lat: 14.37277,
        lng: 121.05853,
        note: 'Main Shelter',
        address: 'Quezon St (OSM address tag), Brgy. Cuyab, San Pedro, Laguna',
        source: OSM('way', 461179314),
      },
      {
        id: 'shelter-cuyab-hs-annex',
        name: 'San Pedro Relocation Comprehensive HS – Cuyab Annex',
        shortName: 'Cuyab HS Annex',
        occupancy: 212,
        capacity: 240,
        families: 47,
        status: 'nearly_full',
        facilities: ['Public school (DepEd ID 307908)'],
        recommendedRouteId: 'route-cuyab-main-south',
        walkDistanceText: 'Cuyab Main Road (south) • Passable',
        lat: 14.37117,
        lng: 121.05878,
        note: 'Overflow Shelter',
        address: 'Quezon St (OSM address tag), Brgy. Cuyab, San Pedro, Laguna',
        source: OSM('way', 552031010),
      },
      {
        id: 'shelter-cuyab-tanghalang',
        name: 'Tanghalang Barangay Cuyab',
        shortName: 'Tanghalang',
        occupancy: 60,
        capacity: 60,
        families: 14,
        status: 'full',
        facilities: ['Barangay facility'],
        recommendedRouteId: 'route-cuyab-main-south',
        walkDistanceText: 'Cuyab Main Road (south) • Passable',
        lat: 14.37191,
        lng: 121.05998,
        note: 'Senior & PWD Priority',
        address: 'Quezon St (OSM address tag), Brgy. Cuyab, San Pedro, Laguna',
        source: OSM('way', 1075981171),
      },
    ],
    safeRoutes: [
      {
        id: 'route-cuyab-main-north',
        name: 'Cuyab Main Road (north, from Tunasa–Cuyab Bridge)',
        shortName: 'Main Road North',
        status: 'passable',
        conditionText: 'Dry surface • Cuyab ES',
        conditionTextFil: 'Tuyo ang daan • Patungong Cuyab ES',
        destination: 'Cuyab Elementary School',
        coordinates: MAIN_ROAD_NORTH,
      },
      {
        id: 'route-cuyab-main-south',
        name: 'Cuyab Main Road (south)',
        shortName: 'Main Road South',
        status: 'passable',
        conditionText: 'Passable • HS Annex & Tanghalang',
        conditionTextFil: 'Madaraanan • Patungong HS Annex at Tanghalang',
        destination: 'Cuyab HS Annex',
        coordinates: MAIN_ROAD_SOUTH,
      },
      {
        id: 'route-cuyab-camella',
        name: 'Camella Homes Avenue',
        shortName: 'Camella Homes Ave',
        status: 'caution',
        conditionText: 'Debris on road • Caution',
        conditionTextFil: 'May kalat sa daan • Mag-ingat',
        destination: 'Cuyab Main Road',
        coordinates: CAMELLA_HOMES_AVE,
      },
      {
        id: 'route-cuyab-vergara',
        name: 'Vergara Street (lakeshore end)',
        shortName: 'Vergara St',
        status: 'impassable',
        conditionText: 'Waist-deep flood • Do not enter',
        conditionTextFil: 'Lagpas-baywang ang baha • Huwag pumasok',
        destination: 'Lakeshore (Zone 6)',
        coordinates: VERGARA_ST,
      },
    ],
    incidents: INCIDENTS,
    reliefStock: ES_STOCK,
    reliefStockByShelter: {
      'shelter-cuyab-es': ES_STOCK,
      'shelter-cuyab-hs-annex': stock(
        ['96 packs', 130, 'low'],
        ['38 gallons', 96, 'adequate'],
        ['18 kits', 52, 'critical'],
        ['84 sets', 110, 'low'],
        ['20 kits', 17, 'adequate'],
        ['10 packs', 28, 'critical'],
      ),
      'shelter-cuyab-tanghalang': stock(
        ['70 packs', 40, 'adequate'],
        ['28 gallons', 30, 'adequate'],
        ['30 kits', 16, 'adequate'],
        ['60 sets', 30, 'adequate'],
        ['12 kits', 20, 'low'],
        ['20 packs', 14, 'adequate'],
      ),
    },
    reliefDistributions: [
      {
        id: 'dist-c01',
        shelterId: 'shelter-cuyab-es',
        shelterName: 'Cuyab Elementary School',
        itemId: 'rs-food',
        itemName: 'Food Packs',
        quantity: 41,
        unit: 'packs',
        distributedBy: 'Tanod Kenshin Gerard Romulo',
        timestamp: '1:45 PM',
        recipientNote: '41 Zone 1 & 6 families (lunch batch)',
      },
      {
        id: 'dist-c02',
        shelterId: 'shelter-cuyab-es',
        shelterName: 'Cuyab Elementary School',
        itemId: 'rs-water',
        itemName: 'Drinking Water',
        quantity: 30,
        unit: 'gallons',
        distributedBy: 'Tanod Kenshin Gerard Romulo',
        timestamp: '2:05 PM',
        recipientNote: 'Refill stations (seniors priority)',
      },
      {
        id: 'dist-c03',
        shelterId: 'shelter-cuyab-hs-annex',
        shelterName: 'San Pedro Relocation Comprehensive HS – Cuyab Annex',
        itemId: 'rs-food',
        itemName: 'Food Packs',
        quantity: 47,
        unit: 'packs',
        distributedBy: 'BHW Desk',
        timestamp: '1:30 PM',
        recipientNote: '47 families in classrooms',
      },
    ],
  },
  offlineQueueSeed: [
    {
      localCode: 'ALR-LOCAL-01',
      barangayId: 'brgy-cuyab',
      createdAt: '2026-12-07T14:12:00+08:00',
      category: 'flooding',
      categoryLabel: 'Flooding (Zone 6)',
      urgency: 'high',
      purok: 'Zone 6',
      landmark: 'Lakeshore footpath, east end',
      lat: 14.3709,
      lng: 121.0688,
      reporterName: 'Resident Offline Queue',
      reporterPhone: '0917-286-4410',
      priorityFlags: [],
      description: 'Rising ankle-deep lake water near the footpath.',
    },
  ],
  dataNotes: {
    verified: [
      'Barangay boundary, roads and waterways from OpenStreetMap (boundary relation 6236952, PSGC 043425002).',
      'Shelter buildings are real OSM-mapped buildings inside Cuyab: Cuyab Elementary School (DepEd 108420), Cuyab HS Annex (DepEd 307908), Tanghalang Barangay Cuyab.',
      'Cuyab is a low-lying lakeshore barangay with repeated reported flooding from Laguna de Bay and the Tunasan River.',
      'Population 21,422 (2020 census).',
    ],
    simulated: [
      'Evacuation designation of the three buildings is NOT confirmed — confirm with Brgy. Cuyab / San Pedro CDRRMO.',
      'A "Cuyab Covered Court" was reported (DSWD/Rappler listing) as an evacuation site, but its location could not be verified, so it is not on the map.',
      'Zones 1–6 are planning zones from OSM neighbourhood names; the official purok list was not found.',
      'Occupancy, capacity, incidents, relief stock, advisories and route status are demo data. Hazard polygons are approximate.',
      'Barangay desk hotline not shown until verified.',
    ],
    sources: [
      OSM('relation', 6236952),
      OSM('way', 461179314),
      OSM('way', 552031010),
      OSM('way', 1075981171),
      {
        label: 'PhilAtlas — Cuyab (population, location)',
        url: 'https://www.philatlas.com/luzon/r04a/laguna/san-pedro/cuyab.html',
      },
      {
        label: 'Inquirer (2012) — Cuyab lakeshore flooding',
        url: 'https://newsinfo.inquirer.net/305578/flood-hit-laguna-community-starts-cleanup-of-clogged-river',
      },
      {
        label: 'Manila Bulletin (2022) — Paeng clearing operations in Cuyab',
        url: 'https://mb.com.ph/2022/11/03/1256-san-pedro-residents-remain-in-evacuation-centers-clearing-operations-continue',
      },
    ],
  },
};
