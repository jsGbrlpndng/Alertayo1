import type {
  AdvisoryFeedItem,
  AdvisoryTemplate,
  AlertLevel,
  BarangayProfile,
  FloodZonePolygon,
  IncidentCategory,
  IncidentMilestone,
  IncidentRecord,
  IncidentStatus,
  PriorityFlag,
  PurokOption,
  ReliefDistributionEntry,
  ReliefStatus,
  ReliefStockItem,
  RoutePassability,
  SafeRoute,
  Shelter,
  UrgencyLevel,
} from '../../types/domain';

/**
 * Compact description of a San Pedro barangay. Boundaries, centers and
 * evacuation sites come from OpenStreetMap; everything operational
 * (zones, evacuees, incidents, relief) is generated for the demo.
 */
export interface GeneratedBarangaySpec {
  key: string;
  name: string;
  osm: { type: 'relation' | 'node'; id: number };
  center: [number, number];
  bounds: [[number, number], [number, number]];
  boundary: [number, number][] | null;
  /**
   * Where the outline comes from: 'osm' when it matches an OpenStreetMap
   * boundary relation, 'reference-map' when traced from the city's barangay
   * map (approximate).
   */
  boundarySource?: 'osm' | 'reference-map';
  population: number;
  populationEstimated: boolean;
  setting: 'lakeshore' | 'river' | 'creek';
  level: AlertLevel;
  zones: number;
  sites: {
    name: string;
    shortName: string;
    kind: 'school' | 'hall' | 'court' | 'chapel' | 'gym';
    lat: number;
    lng: number;
    /** "way/123" when the site is a real OpenStreetMap feature. */
    osm?: string;
  }[];
  staff: { tanod: string; admin: string };
  reporters: string[];
  /** Used for tracking codes (ALR-2026-<index><nn>). */
  index: number;
}

/* ------------------------------------------------------------------ */
/* Small deterministic helpers                                         */
/* ------------------------------------------------------------------ */

function seeded(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const r5 = (n: number) => Math.round(n * 1e5) / 1e5;
const NOW_MIN = 14 * 60 + 27; // 2:27 PM, Dec 07, 2026 (demo clock)

function clock(minOfDay: number): string {
  const h24 = Math.floor(minOfDay / 60);
  const m = minOfDay % 60;
  const h = ((h24 + 11) % 12) + 1;
  return `${h}:${String(m).padStart(2, '0')} ${h24 >= 12 ? 'PM' : 'AM'}`;
}

function iso(minOfDay: number): string {
  const h = String(Math.floor(minOfDay / 60)).padStart(2, '0');
  const m = String(minOfDay % 60).padStart(2, '0');
  return `2026-12-07T${h}:${m}:00+08:00`;
}

/* ------------------------------------------------------------------ */
/* Text pools                                                          */
/* ------------------------------------------------------------------ */

const ZONE_NAMES: Record<GeneratedBarangaySpec['setting'], string[]> = {
  lakeshore: ['Lakeshore', 'Baybay Lawa', 'Fish Landing Area', 'Main Road', 'Chapel Area', 'School Area', 'Interior'],
  river: ['Riverbank', 'Lower Riverside', 'Main Road', 'School Area', 'Chapel Area', 'Upper Area', 'Interior'],
  creek: ['Creekside', 'Low-lying Area', 'Main Road', 'School Area', 'Chapel Area', 'Covered Court Area', 'Upper Phase'],
};

const WATERWAY: Record<
  GeneratedBarangaySpec['setting'],
  { nameEn: string; nameFil: string; gaugeLabel: string; corridor: string; levelM: number }
> = {
  lakeshore: {
    nameEn: 'Laguna de Bay',
    nameFil: 'Lawa ng Laguna',
    gaugeLabel: 'Lake Level Gauge',
    corridor: 'Laguna de Bay Lakeshore',
    levelM: 12.9,
  },
  river: {
    nameEn: 'San Isidro River',
    nameFil: 'Ilog San Isidro',
    gaugeLabel: 'River Level Gauge',
    corridor: 'San Isidro River Corridor',
    levelM: 2.2,
  },
  creek: {
    nameEn: 'Creek & Drainage Canal',
    nameFil: 'Sapa at Kanal',
    gaugeLabel: 'Canal Level Gauge',
    corridor: 'Upland Residential',
    levelM: 1.4,
  },
};

const SITE_CAPACITY: Record<GeneratedBarangaySpec['sites'][number]['kind'], [number, number]> = {
  school: [260, 420],
  gym: [180, 240],
  court: [140, 220],
  hall: [60, 110],
  chapel: [60, 90],
};

const OCCUPANCY_BY_LEVEL: Record<AlertLevel, [number, number]> = {
  red: [0.82, 1.0],
  orange: [0.55, 0.88],
  yellow: [0.12, 0.35],
  normal: [0, 0.06],
};

const INCIDENTS_BY_LEVEL: Record<AlertLevel, number> = { red: 5, orange: 4, yellow: 3, normal: 1 };

interface IncidentTemplate {
  category: IncidentCategory;
  label: string;
  urgency: UrgencyLevel;
  flags: PriorityFlag[];
  text: (zone: string, place: string) => string;
}

const INCIDENT_POOL: Record<GeneratedBarangaySpec['setting'], IncidentTemplate[]> = {
  lakeshore: [
    { category: 'rescue', label: 'Trapped / Rescue Needed', urgency: 'high', flags: ['senior', 'pwd'], text: (z) => `Lake water entered homes in ${z}. Bedridden senior and PWD need help getting to higher ground.` },
    { category: 'flooding', label: 'Flooding (Waist-Deep)', urgency: 'high', flags: ['infant'], text: (z) => `Waist-deep water along the ${z} road. Family with an infant cannot leave the house.` },
    { category: 'medical_relief', label: 'Medical / Relief Need', urgency: 'moderate', flags: ['pregnant'], text: (_z, p) => `Pregnant evacuee at ${p} feeling dizzy; needs a health worker check.` },
    { category: 'blocked_road', label: 'Blocked Road (Debris)', urgency: 'moderate', flags: [], text: (z) => `Floating debris and water lilies blocking the ${z} access road.` },
    { category: 'damaged_infra', label: 'Damaged Footbridge', urgency: 'low', flags: [], text: (z) => `Wooden footbridge in ${z} partly washed out. Residents using it anyway.` },
  ],
  river: [
    { category: 'rescue', label: 'Trapped / Rescue Needed', urgency: 'high', flags: ['senior', 'infant'], text: (z) => `River overflowing near ${z}. Elderly couple and an infant trapped on the ground floor.` },
    { category: 'flooding', label: 'Flooding (Knee-Deep)', urgency: 'moderate', flags: [], text: (z) => `Knee-deep water rising fast along the riverbank path in ${z}.` },
    { category: 'medical_relief', label: 'Medical / Relief Need', urgency: 'moderate', flags: ['senior'], text: (_z, p) => `Senior evacuee at ${p} ran out of maintenance medicine.` },
    { category: 'blocked_road', label: 'Blocked Road (Fallen Tree)', urgency: 'moderate', flags: [], text: (z) => `Fallen tree blocking the main road out of ${z}.` },
    { category: 'damaged_infra', label: 'Collapsed Riverbank Wall', urgency: 'low', flags: [], text: (z) => `Part of the riverbank wall behind ${z} houses collapsed.` },
  ],
  creek: [
    { category: 'flooding', label: 'Clogged Drainage', urgency: 'moderate', flags: [], text: (z) => `Drainage canal in ${z} clogged with garbage; water entering houses.` },
    { category: 'rescue', label: 'Trapped / Rescue Needed', urgency: 'high', flags: ['pwd'], text: (z) => `Creek overflowed in ${z}. Resident in a wheelchair needs help evacuating.` },
    { category: 'blocked_road', label: 'Blocked Road (Debris)', urgency: 'low', flags: [], text: (z) => `Mud and debris on the road near ${z}; tricycles cannot pass.` },
    { category: 'medical_relief', label: 'Medical / Relief Need', urgency: 'moderate', flags: ['infant'], text: (_z, p) => `Family at ${p} needs milk and diapers for an infant.` },
    { category: 'damaged_infra', label: 'Fallen Power Line', urgency: 'high', flags: [], text: (z) => `Power line down near the ${z} covered court. Area needs to be cordoned off.` },
  ],
};

const STATUS_FLOW: IncidentStatus[] = ['received', 'verified', 'dispatched', 'resolved'];
const STATUS_SEQUENCE: IncidentStatus[] = ['received', 'dispatched', 'verified', 'resolved', 'received'];

const TEAMS = ['Tanod Rescue Team Alpha', 'Tanod Rescue Team Bravo', 'BHW Medical Desk', 'Tanod Patrol 2'];

function milestones(status: IncidentStatus, createdMin: number, team: string): IncidentMilestone[] {
  const reached = STATUS_FLOW.indexOf(status);
  const meta: Record<IncidentStatus, [string, string, string, string]> = {
    received: ['Received / Logged', 'Natanggap / Naitala', 'Report sent through ALERTAYO.', 'Naipadala ang ulat sa ALERTAYO.'],
    verified: ['Verified by Responder', 'Bineripika ng Responder', 'Tanod confirmed the situation by phone.', 'Kinumpirma ng Tanod sa telepono.'],
    dispatched: ['Responder Dispatched', 'Ipinadala ang Responder', `${team} on the way.`, `Papunta na ang ${team}.`],
    resolved: ['Resolved & Closed', 'Nalutas at Isinara', 'Residents safe; report closed.', 'Ligtas na ang residente; isinara ang ulat.'],
  };
  return STATUS_FLOW.map((step, i) => {
    const [title, titleFil, detail, detailFil] = meta[step];
    const done = i <= reached;
    return {
      step,
      title,
      titleFil,
      timestamp: done ? clock(createdMin + i * 6) : 'Pending',
      detail: done ? detail : i === reached + 1 ? 'Waiting for the next step.' : 'Pending.',
      detailFil: done ? detailFil : i === reached + 1 ? 'Hinihintay ang susunod na hakbang.' : 'Hinihintay.',
      completed: done,
      active: i === reached,
    };
  });
}

const STOCK_BASE: Omit<ReliefStockItem, 'quantityLabel' | 'distributedCount' | 'status'>[] = [
  { id: 'rs-food', name: 'Food Packs', shortName: 'Food', unit: 'packs' },
  { id: 'rs-water', name: 'Drinking Water', shortName: 'Water', unit: 'gallons' },
  { id: 'rs-hygiene', name: 'Hygiene Kits', shortName: 'Hygiene', unit: 'kits' },
  { id: 'rs-bedding', name: 'Blankets & Sleeping Mats', shortName: 'Bedding', unit: 'sets' },
  { id: 'rs-meds', name: 'Basic Medicine & First Aid', shortName: 'Medicine', unit: 'kits' },
  { id: 'rs-infant', name: 'Infant & Senior Supplies', shortName: 'Infant', unit: 'packs' },
];

function stockFor(rand: () => number, scale: number, waterCritical: boolean, level: AlertLevel): ReliefStockItem[] {
  return STOCK_BASE.map((item) => {
    const base = Math.round((40 + rand() * 160) * scale);
    let status: ReliefStatus = 'adequate';
    if (item.id === 'rs-water' && waterCritical) status = 'critical';
    else if ((level === 'red' || level === 'orange') && rand() < 0.3) status = 'low';
    const qty = status === 'critical' ? Math.max(8, Math.round(base * 0.1)) : status === 'low' ? Math.round(base * 0.35) : base;
    return {
      ...item,
      quantityLabel: `${qty} ${item.unit}`,
      distributedCount: level === 'normal' ? 0 : Math.round(base * (0.2 + rand() * 0.6)),
      status,
    };
  });
}

/* ------------------------------------------------------------------ */
/* Profile builder                                                     */
/* ------------------------------------------------------------------ */

export function buildGeneratedProfile(spec: GeneratedBarangaySpec): BarangayProfile {
  const rand = seeded(spec.index * 7919 + spec.population);
  const id = `brgy-${spec.key}`;
  const shortLabel = `Brgy. ${spec.name}`;
  const water = WATERWAY[spec.setting];
  const [[s, w], [n, e]] = spec.bounds;
  const [clat, clng] = spec.center;
  const halfLat = Math.max(0.0012, (n - s) / 2);
  const halfLng = Math.max(0.0012, (e - w) / 2);

  /* Which side the water is on: lake to the east, river to the west, creek through the middle. */
  const side: [number, number] = spec.setting === 'lakeshore' ? [0, 1] : spec.setting === 'river' ? [-0.3, -1] : [-0.6, 0.2];
  const toward = (f: number, jitterLat = 0, jitterLng = 0): [number, number] => [
    r5(clat + side[0] * halfLat * f + jitterLat),
    r5(clng + side[1] * halfLng * f + jitterLng),
  ];
  const away = (f: number): [number, number] => [r5(clat - side[0] * halfLat * f), r5(clng - side[1] * halfLng * f)];

  /* Zones */
  const zoneWord = spec.population > 9000 ? 'Purok' : 'Purok';
  const zoneNames = ZONE_NAMES[spec.setting];
  const perZone = (spec.population * 0.3) / spec.zones;
  const puroks: PurokOption[] = Array.from({ length: spec.zones }, (_, i) => {
    const subs = Math.round(perZone * (0.75 + rand() * 0.5));
    return {
      code: `P${i + 1}`,
      label: `${zoneWord} ${i + 1} — ${zoneNames[i % zoneNames.length]}`,
      smsSubscribers: subs,
      smsPriority: Math.round(subs * (0.13 + rand() * 0.06)),
    };
  });
  const z1 = `${zoneWord} 1`;
  const z2 = `${zoneWord} 2`;

  /* Shelters + routes */
  const occRange = OCCUPANCY_BY_LEVEL[spec.level];
  const routes: SafeRoute[] = [];
  const shelters: Shelter[] = spec.sites.map((site, i) => {
    const [lo, hi] = SITE_CAPACITY[site.kind];
    const capacity = Math.round((lo + rand() * (hi - lo)) / 10) * 10;
    const fill = occRange[0] + rand() * (occRange[1] - occRange[0]);
    const occupancy = Math.min(capacity, Math.round(capacity * fill));
    const pct = occupancy / capacity;
    const routeId = `route-${spec.key}-${i + 1}`;
    const routeStatus: RoutePassability =
      i === 0 ? 'passable' : (spec.level === 'red' || spec.level === 'orange') && i === 1 ? 'caution' : 'passable';
    const start = toward(0.55, (i - 1) * halfLat * 0.3, 0);
    const mid: [number, number] = [r5((start[0] + site.lat) / 2 + halfLat * 0.08), r5((start[1] + site.lng) / 2)];
    const roadName = i === 0 ? `${spec.name} Main Road` : `${site.shortName} Access Road`;
    routes.push({
      id: routeId,
      name: roadName,
      shortName: roadName.replace(' Access Road', ' Rd').replace(' Main Road', ' Main Rd'),
      status: routeStatus,
      conditionText: routeStatus === 'passable' ? `Dry surface • ${site.shortName}` : `Ankle-deep water • Caution`,
      conditionTextFil:
        routeStatus === 'passable' ? `Tuyo ang daan • Patungong ${site.shortName}` : 'Hanggang bukung-bukong ang tubig • Mag-ingat',
      destination: site.name,
      coordinates: [start, mid, [site.lat, site.lng]],
    });
    return {
      id: `shelter-${spec.key}-${i + 1}`,
      name: site.name,
      shortName: site.shortName,
      occupancy,
      capacity,
      families: Math.round(occupancy / 4.4),
      status: pct >= 0.98 ? 'full' : pct >= 0.85 ? 'nearly_full' : 'open',
      facilities:
        site.kind === 'school'
          ? ['Classrooms', 'Comfort Rooms', 'Potable Water']
          : site.kind === 'hall'
            ? ['Senior Priority', 'Backup Radio']
            : ['Open Hall', 'Generator'],
      recommendedRouteId: routeId,
      walkDistanceText: `${roadName} • ${routeStatus === 'passable' ? 'Passable' : 'Caution'}`,
      lat: site.lat,
      lng: site.lng,
      note: i === 0 ? 'Main Shelter' : site.kind === 'hall' ? 'Senior & PWD Priority' : 'Overflow Shelter',
      ...(site.osm
        ? { source: { label: `OpenStreetMap ${site.osm}`, url: `https://www.openstreetmap.org/${site.osm}` } }
        : {}),
    };
  });
  const atRisk = spec.level === 'red' || spec.level === 'orange';
  if (atRisk) {
    routes.push({
      id: `route-${spec.key}-lowpath`,
      name: `${z1} Low-lying Path`,
      shortName: `${z1} Low Path`,
      status: 'impassable',
      conditionText: 'Waist-deep flood • Do not enter',
      conditionTextFil: 'Lagpas-baywang ang baha • Huwag pumasok',
      destination: `${z1} (${water.nameEn})`,
      coordinates: [toward(0.2), toward(0.55), toward(0.9)],
    });
  }

  /* Hazard zones */
  const box = (f0: number, f1: number, spread: number): [number, number][] => {
    const a = toward(f0);
    const b = toward(f1);
    const pLat = -side[1] * halfLat * spread;
    const pLng = side[0] * halfLng * spread;
    return [
      [r5(a[0] + pLat), r5(a[1] + pLng)],
      [r5(b[0] + pLat), r5(b[1] + pLng)],
      [r5(b[0] - pLat), r5(b[1] - pLng)],
      [r5(a[0] - pLat), r5(a[1] - pLng)],
    ];
  };
  const hazardZones: FloodZonePolygon[] = [
    {
      id: `fz-${spec.key}-high`,
      name: `${z1} & ${z2} — ${spec.setting === 'lakeshore' ? 'Lakeshore' : spec.setting === 'river' ? 'Riverbank' : 'Creekside'} (High Flood Risk)`,
      risk: 'high',
      coordinates: box(0.45, 1.0, 0.6),
    },
    {
      id: `fz-${spec.key}-moderate`,
      name: `${zoneWord} 3 — Low-lying Interior (Moderate Runoff)`,
      risk: 'moderate',
      coordinates: box(0.0, 0.42, 0.45),
    },
  ];

  /* Advisory */
  const lvl = spec.level;
  const mainShelter = shelters[0];
  const mainRoute = routes[0];
  const affected = lvl === 'red' ? ['P1', 'P2', 'P3'] : lvl === 'orange' ? ['P1', 'P2'] : lvl === 'yellow' ? ['P1'] : [];
  const areaText = lvl === 'red' ? `${z1}, 2 & 3` : lvl === 'orange' ? `${z1} & 2` : lvl === 'yellow' ? z1 : 'All puroks';
  const titleByLevel: Record<AlertLevel, string> = {
    red: `Red Mandatory Evac • ${areaText}`,
    orange: `Orange Pre-Emptive • ${areaText}`,
    yellow: `Yellow Watch • ${areaText}`,
    normal: 'All Clear • Normal Monitoring',
  };
  const titleFilByLevel: Record<AlertLevel, string> = {
    red: `Red Sapilitang Paglikas • ${areaText}`,
    orange: `Orange Paunang Paglikas • ${areaText}`,
    yellow: `Yellow Pagbabantay • ${areaText}`,
    normal: 'Ligtas • Normal na Pagbabantay',
  };
  const guidanceEn: Record<AlertLevel, string[]> = {
    red: [
      `Everyone in ${areaText} must leave now for ${mainShelter.name} via ${mainRoute.name}.`,
      `Do not use the ${z1} low-lying path — water is waist-deep.`,
      'Bring your go-bag, IDs and medicines. Follow tanods and barangay sirens.',
    ],
    orange: [
      `Seniors, PWDs, pregnant women and infants in ${areaText}: go to ${mainShelter.name} via ${mainRoute.name} before 4:00 PM.`,
      `Others in ${areaText}: prepare go-bags and be ready to evacuate.`,
      'Always heed sirens, barangay megaphones and patrolling tanods.',
    ],
    yellow: [
      `${water.nameEn} is being watched. ${z1} households: prepare go-bags.`,
      `Know your way to ${mainShelter.name}.`,
      'Charge phones and keep this page open for updates.',
    ],
    normal: [
      'No flooding reported. Normal activities may continue.',
      `Evacuation center on standby: ${mainShelter.name}.`,
      'Keep your go-bag ready during the typhoon season.',
    ],
  };
  const guidanceFil: Record<AlertLevel, string[]> = {
    red: [
      `Lahat sa ${areaText} ay lumikas na ngayon sa ${mainShelter.name} gamit ang ${mainRoute.name}.`,
      `Huwag dumaan sa mababang daan ng ${z1} — lagpas-baywang ang baha.`,
      'Dalhin ang go-bag, ID at gamot. Sundin ang mga tanod at sirena.',
    ],
    orange: [
      `Mga senior, PWD, buntis at sanggol sa ${areaText}: lumikas sa ${mainShelter.name} bago mag-4:00 PM.`,
      `Ang iba sa ${areaText}: ihanda ang go-bag at maging handang lumikas.`,
      'Laging makinig sa sirena, megaphone at mga tanod.',
    ],
    yellow: [
      `Binabantayan ang ${water.nameFil}. Mga pamilya sa ${z1}: ihanda ang go-bag.`,
      `Alamin ang daan papunta sa ${mainShelter.name}.`,
      'I-charge ang telepono at abangan ang mga update.',
    ],
    normal: [
      'Walang naiulat na baha. Maaaring ituloy ang normal na gawain.',
      `Naka-standby ang evacuation center: ${mainShelter.name}.`,
      'Ihanda ang go-bag ngayong panahon ng bagyo.',
    ],
  };
  const issuedMin = lvl === 'red' ? 14 * 60 + 5 : lvl === 'orange' ? 14 * 60 + 15 : lvl === 'yellow' ? 11 * 60 + 40 : 9 * 60;
  const advisory = {
    id: `adv-${spec.key}`,
    level: lvl,
    rainfallMm: lvl === 'red' ? 34 : lvl === 'orange' ? 24 : lvl === 'yellow' ? 12 : 4,
    riverLevelM: r5(water.levelM + (lvl === 'red' ? 0.5 : lvl === 'orange' ? 0.25 : lvl === 'yellow' ? 0 : -0.3)),
    riverTrend: (lvl === 'normal' ? 'Receding' : lvl === 'yellow' ? 'Steady' : 'Rising') as 'Rising' | 'Steady' | 'Receding',
    sourceOrg: 'PAGASA • San Pedro CDRRMO',
    issuedTime: clock(issuedMin),
    issuedDate: 'Dec 07, 2026',
    affectedPuroks: affected,
    titleEn: titleByLevel[lvl],
    titleFil: titleFilByLevel[lvl],
    guidanceEn: guidanceEn[lvl],
    guidanceFil: guidanceFil[lvl],
    dangerNoteEn: atRisk ? `Avoid the ${z1} low-lying path — waist-deep floodwater reported.` : 'No dangerous roads reported.',
    dangerNoteFil: atRisk ? `Iwasan ang mababang daan ng ${z1} — lagpas-baywang ang baha.` : 'Walang naiulat na delikadong daan.',
  };

  const allCodes = puroks.map((p) => p.code);
  const advisoryFeed: AdvisoryFeedItem[] = [
    {
      id: `adv-feed-${spec.key}-1`,
      title: titleByLevel[lvl],
      level: lvl,
      sourceOrg: 'Brgy. BDRRMC',
      timestamp: `${clock(issuedMin)} PHT`,
      status: 'active',
      readOnly: false,
      puroks: affected.length ? affected : allCodes,
      messageEn: guidanceEn[lvl][0],
      messageFil: guidanceFil[lvl][0],
    },
    {
      id: `adv-feed-${spec.key}-2`,
      title: 'Orange Rainfall (15–30 mm/hr)',
      level: 'orange',
      sourceOrg: 'PAGASA / CDRRMO',
      timestamp: '2:00 PM',
      status: 'read_only',
      readOnly: true,
      puroks: allCodes,
      messageEn: 'Official PAGASA / San Pedro CDRRMO regional weather bulletin (locked from editing).',
      messageFil: 'Opisyal na abiso mula sa PAGASA / San Pedro CDRRMO (read-only).',
    },
  ];
  if (atRisk) {
    advisoryFeed.push({
      id: `adv-feed-${spec.key}-3`,
      title: `Yellow Watch • ${z1}`,
      level: 'yellow',
      sourceOrg: 'Brgy. BDRRMC',
      timestamp: '11:40 AM',
      status: 'superseded',
      readOnly: false,
      puroks: ['P1'],
      messageEn: `Earlier Yellow watch replaced by the ${clock(issuedMin)} ${lvl === 'red' ? 'Red' : 'Orange'} advisory.`,
      messageFil: `Pinalitan ng ${clock(issuedMin)} na ${lvl === 'red' ? 'Red' : 'Orange'} advisory.`,
    });
  }

  const advisoryTemplates: AdvisoryTemplate[] = [
    {
      id: 'tpl-preemptive',
      labelShort: `Pre-Emptive Evacuation (${z1} & 2)`,
      labelDesktop: `Pre-Emptive Evacuation — ${z1} & 2 ${spec.setting === 'lakeshore' ? 'Lakeshore' : spec.setting === 'river' ? 'Riverbank' : 'Creekside'}`,
      level: 'orange',
      puroks: ['P1', 'P2'],
      title: `Orange Pre-Emptive • ${z1} & 2`,
      messageEn: guidanceEn.orange[0].replace(areaText, `${z1} & 2`),
      messageFil: guidanceFil.orange[0].replace(areaText, `${z1} at 2`),
    },
    {
      id: 'tpl-red-evac',
      labelShort: 'Red Warning — Immediate Evacuation',
      labelDesktop: 'Red Rainfall Surge — Mandatory Immediate Evacuation',
      level: 'red',
      puroks: ['P1', 'P2', 'P3'],
      title: `Red Mandatory Evac • ${z1}–3`,
      messageEn: `RED WARNING (>30mm/hr): ${water.nameEn} overflowing. All ${z1}, 2 & 3 residents must evacuate now to ${mainShelter.name} via ${mainRoute.name}.`,
      messageFil: `RED WARNING (>30mm/hr): Umaapaw ang ${water.nameFil}. Lahat sa ${z1}, 2 at 3 ay lumikas na sa ${mainShelter.name}.`,
    },
    {
      id: 'tpl-yellow-monitor',
      labelShort: 'Yellow Watch — Prepare Go-Bags',
      labelDesktop: `Yellow Rainfall Watch — Prepare Go-Bags (${z1})`,
      level: 'yellow',
      puroks: ['P1'],
      title: `Yellow Watch • ${z1}`,
      messageEn: guidanceEn.yellow[0],
      messageFil: guidanceFil.yellow[0],
    },
    {
      id: 'tpl-all-clear',
      labelShort: 'All Clear — Return Home Safely',
      labelDesktop: 'All Clear — Residents May Return Home',
      level: 'normal',
      puroks: allCodes,
      title: 'All Clear • All Puroks',
      messageEn: `Water has gone down. Residents at ${mainShelter.name} may go home. Watch for damaged wires and debris.`,
      messageFil: `Bumaba na ang tubig. Maaari nang umuwi ang mga nasa ${mainShelter.name}. Mag-ingat sa sirang kawad at kalat.`,
    },
  ];

  /* Incidents */
  /* On Yellow / Normal there is flooding to watch, not people trapped yet. */
  const pool =
    lvl === 'yellow' || lvl === 'normal'
      ? INCIDENT_POOL[spec.setting].filter((t) => t.urgency !== 'high')
      : INCIDENT_POOL[spec.setting];
  const count = INCIDENTS_BY_LEVEL[lvl];
  const incidents: IncidentRecord[] = Array.from({ length: count }, (_, i) => {
    const t = pool[i % pool.length];
    const status: IncidentStatus = lvl === 'normal' ? 'resolved' : STATUS_SEQUENCE[i % STATUS_SEQUENCE.length];
    const ageMinutes = 8 + i * 17 + Math.round(rand() * 6);
    const createdMin = NOW_MIN - ageMinutes;
    const zoneIdx = i % Math.min(3, spec.zones);
    const zone = `${zoneWord} ${zoneIdx + 1}`;
    const [lat, lng] = toward(0.35 + rand() * 0.5, (rand() - 0.5) * halfLat * 0.6, (rand() - 0.5) * halfLng * 0.3);
    const team = TEAMS[i % TEAMS.length];
    const seq = String(i + 1).padStart(2, '0');
    const code = `ALR-2026-${String(spec.index).padStart(2, '0')}${seq}`;
    const phoneTail = String(1000 + ((spec.index * 37 + i * 211) % 9000));
    return {
      id: `inc-${spec.key}-${seq}`,
      trackingCode: code,
      category: t.category,
      categoryLabel: t.label,
      urgency: t.urgency,
      purok: zone,
      landmark: `${zone} ${zoneNames[zoneIdx % zoneNames.length]}`,
      lat,
      lng,
      description: t.text(zone, mainShelter.shortName),
      priorityFlags: t.flags,
      householdMembers: 2 + Math.round(rand() * 5),
      ageMinutes,
      sourceChannel: i === 3 ? 'Walk-In (Assisted)' : i === 2 ? 'SMS' : 'Web Resident',
      status,
      ...(status === 'dispatched' || status === 'resolved' ? { assignedTeam: team } : {}),
      officialRemark:
        status === 'received'
          ? 'Report received — waiting for tanod verification.'
          : status === 'verified'
            ? 'Verified by tanod — response being arranged.'
            : status === 'dispatched'
              ? `${team} dispatched to the location.`
              : 'Residents assisted and safe. Report closed.',
      officialRemarkFil:
        status === 'received'
          ? 'Natanggap ang ulat — hinihintay ang beripikasyon ng tanod.'
          : status === 'verified'
            ? 'Beripikado ng tanod — inaayos ang tulong.'
            : status === 'dispatched'
              ? `Ipinadala na ang ${team}.`
              : 'Natulungan at ligtas na ang residente. Isinara ang ulat.',
      createdAt: iso(createdMin),
      reporterName: spec.reporters[i % spec.reporters.length],
      reporterPhone: `09${17 + (i % 3)}-${String(300 + spec.index * 11).slice(-3)}-${phoneTail}`,
      milestones: milestones(status, createdMin, team),
    };
  });

  /* Relief */
  const waterCritical = lvl === 'red' || (lvl === 'orange' && rand() < 0.45);
  const scale = Math.max(0.6, Math.min(2.2, spec.population / 9000));
  const reliefStock = stockFor(rand, scale, waterCritical, lvl);
  const reliefStockByShelter: Record<string, ReliefStockItem[]> = {};
  shelters.forEach((sh, i) => {
    reliefStockByShelter[sh.id] = i === 0 ? reliefStock : stockFor(rand, scale * 0.6, false, lvl);
  });
  const reliefDistributions: ReliefDistributionEntry[] =
    lvl === 'normal'
      ? []
      : [
          {
            id: `dist-${spec.key}-1`,
            shelterId: mainShelter.id,
            shelterName: mainShelter.name,
            itemId: 'rs-food',
            itemName: 'Food Packs',
            quantity: Math.max(10, mainShelter.families),
            unit: 'packs',
            distributedBy: `Tanod ${spec.staff.tanod}`,
            timestamp: '1:40 PM',
            recipientNote: `${Math.max(10, mainShelter.families)} families (lunch batch)`,
          },
          {
            id: `dist-${spec.key}-2`,
            shelterId: mainShelter.id,
            shelterName: mainShelter.name,
            itemId: 'rs-water',
            itemName: 'Drinking Water',
            quantity: Math.max(6, Math.round(mainShelter.families * 0.6)),
            unit: 'gallons',
            distributedBy: 'BHW Desk',
            timestamp: '2:05 PM',
            recipientNote: 'Refill station (seniors first)',
          },
        ];

  const roadAuditLogs = routes
    .slice()
    .reverse()
    .map((r, i) => ({
      id: `ra-${spec.key}-${i + 1}`,
      timestamp: clock(NOW_MIN - 20 - i * 35),
      summary:
        r.status === 'impassable'
          ? `${r.name} set to Impassable (Waist-deep)`
          : r.status === 'caution'
            ? `${r.name} set to Caution`
            : `${r.name} checked — Passable`,
    }));

  const boundary = spec.boundary ?? undefined;
  const osmUrl = `https://www.openstreetmap.org/${spec.osm.type}/${spec.osm.id}`;

  return {
    id,
    name: spec.name,
    shortLabel,
    fullLabel: `${shortLabel}, San Pedro`,
    officialName: `Barangay ${spec.name}`,
    coverage: 'live',
    corridor: water.corridor,
    bdrrmcName: `${shortLabel} BDRRMC`,
    deskName: `Barangay ${spec.name} Operations Desk`,
    smsSender: `BRGY ${spec.name.toUpperCase()}`,
    emailDomain: `${spec.key}.sanpedro.gov.ph`,
    map: {
      center: spec.center,
      bounds: spec.bounds,
      ...(boundary ? { boundary } : {}),
      defaultPin: toward(0.4),
      attribution: '&copy; OpenStreetMap contributors',
    },
    waterway: {
      nameEn: water.nameEn,
      nameFil: water.nameFil,
      gaugeLabel: water.gaugeLabel,
      paths: [
        spec.setting === 'creek'
          ? [away(0.9), toward(0.3, halfLat * 0.2, 0), toward(0.8), toward(1.3)]
          : [
              [r5(clat - halfLat * 1.3 + side[0] * halfLat), r5(clng + side[1] * halfLng * 1.05)],
              [r5(clat + side[0] * halfLat), r5(clng + side[1] * halfLng * 1.1)],
              [r5(clat + halfLat * 1.3 + side[0] * halfLat), r5(clng + side[1] * halfLng * 1.02)],
            ],
      ],
    },
    hazardZones,
    puroks,
    defaultPuroks: ['P1', 'P2'],
    primaryRouteName: mainRoute.shortName,
    population: {
      count: spec.population,
      year: 2020,
      source: { label: spec.populationEstimated ? 'Estimate for demo' : 'OpenStreetMap population tag', url: osmUrl },
    },
    staff: {
      tanodName: spec.staff.tanod,
      tanodBadge: `TANOD-${spec.key.replace(/-/g, '').slice(0, 4).toUpperCase()}-01`,
      adminName: spec.staff.admin,
      adminBadge: `BDRRMC-${spec.key.replace(/-/g, '').slice(0, 4).toUpperCase()}-01`,
    },
    sampleReportDescription: `Water is entering our house in ${z1}. Need help moving a senior citizen to ${mainShelter.shortName}.`,
    advisoryTemplates,
    seed: {
      advisory,
      advisoryFeed,
      roadAuditLogs,
      shelters,
      safeRoutes: routes,
      incidents,
      reliefStock,
      reliefStockByShelter,
      reliefDistributions,
    },
    offlineQueueSeed: [],
    dataNotes: {
      verified: [
        ...(spec.boundarySource === 'reference-map'
          ? []
          : [`Barangay boundary from OpenStreetMap ${spec.osm.type} ${spec.osm.id}.`]),
        ...spec.sites.filter((x) => x.osm).map((x) => `${x.name} location from OpenStreetMap ${x.osm}.`),
      ],
      simulated: [
        ...(spec.boundarySource === 'reference-map'
          ? ['Barangay outline traced from the San Pedro barangay map — approximate, not an official survey.']
          : []),
        'Zones, evacuees, incidents, relief stock and routes are generated for the demo.',
      ],
      sources: [{ label: `OpenStreetMap ${spec.osm.type} ${spec.osm.id}`, url: osmUrl }],
    },
  };
}
