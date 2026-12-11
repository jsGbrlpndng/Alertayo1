export type AlertLevel = 'normal' | 'yellow' | 'orange' | 'red';
export type ThemeMode = 'light' | 'dark';
export type Language = 'en' | 'fil';
export type TextScale = 'normal' | 'large';

export type StaffRole = 'tanod' | 'barangay_admin' | 'cdrrmo' | 'system_admin';

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  roleLabel: string;
  barangayId: string;
  barangayName: string;
  badgeCode: string;
}

export type IncidentCategory =
  | 'rescue'
  | 'flooding'
  | 'blocked_road'
  | 'damaged_infra'
  | 'medical_relief';

export type UrgencyLevel = 'high' | 'moderate' | 'low';

export type IncidentStatus = 'received' | 'verified' | 'dispatched' | 'resolved';

export type PriorityFlag = 'senior' | 'infant' | 'pwd' | 'pregnant';

export type RoutePassability = 'passable' | 'caution' | 'impassable';

export type ShelterStatus = 'open' | 'nearly_full' | 'full';

export type ReliefStatus = 'adequate' | 'low' | 'critical';

export interface IncidentMilestone {
  step: IncidentStatus;
  title: string;
  titleFil: string;
  timestamp: string;
  detail: string;
  detailFil: string;
  completed: boolean;
  active: boolean;
}

/**
 * Full internal incident record (used by authorized Barangay / CDRRMO responders).
 * NEVER exposed directly on public /, /map, or /track routes (RA 10173 AC-09).
 */
export interface IncidentRecord {
  id: string;
  trackingCode: string;
  mergedIntoCode?: string;
  duplicateCandidateCode?: string;
  duplicateDistanceM?: number;
  isFalseReport?: boolean;
  category: IncidentCategory;
  categoryLabel: string;
  urgency: UrgencyLevel;
  purok: string;
  landmark: string;
  lat: number;
  lng: number;
  description: string;
  priorityFlags: PriorityFlag[];
  householdMembers?: number;
  ageMinutes?: number;
  sourceChannel:
    | 'Web Resident'
    | 'Walk-In (Assisted)'
    | 'Phone Call'
    | 'SMS'
    | 'Two-Way Radio'
    | 'Offline Sync';
  status: IncidentStatus;
  assignedTeam?: string;
  officialRemark: string;
  officialRemarkFil: string;
  createdAt: string;
  milestones: IncidentMilestone[];
  /* Sensitive PII — strictly stripped before PublicIncidentView projection */
  reporterName?: string;
  reporterPhone?: string;
  photoDataUrl?: string;
  photoSizeKb?: number;
}

/**
 * RA 10173 Strictly Anonymized Public Tracking Projection (AC-09).
 */
export interface PublicIncidentView {
  trackingCode: string;
  /** Barangay that owns the report, e.g. "Barangay Cuyab". */
  barangayName?: string;
  mirroredFromCode?: string;
  categoryLabel: string;
  purok: string;
  sourceChannel: IncidentRecord['sourceChannel'];
  status: IncidentStatus;
  assignedTeam?: string;
  officialRemark: string;
  officialRemarkFil: string;
  milestones: IncidentMilestone[];
}

export interface OfflineQueuedReport {
  localCode: string;
  /** Barangay the resident was reporting for (defaults to the active barangay). */
  barangayId?: string;
  createdAt: string;
  category: IncidentCategory;
  categoryLabel: string;
  urgency: UrgencyLevel;
  purok: string;
  landmark: string;
  lat: number;
  lng: number;
  reporterName: string;
  reporterPhone: string;
  priorityFlags: PriorityFlag[];
  householdMembers?: number;
  description: string;
  photoDataUrl?: string;
  photoSizeKb?: number;
}

export interface Shelter {
  id: string;
  name: string;
  shortName: string;
  occupancy: number;
  capacity: number;
  families: number;
  status: ShelterStatus;
  facilities: string[];
  recommendedRouteId: string;
  walkDistanceText: string;
  lat: number;
  lng: number;
  note?: string;
  /** Street address of the real-world site, when verified. */
  address?: string;
  /** Public source that confirms this site is a designated evacuation area. */
  source?: DataSource;
}

export interface DataSource {
  label: string;
  url: string;
}

export interface SafeRoute {
  id: string;
  name: string;
  shortName: string;
  status: RoutePassability;
  conditionText: string;
  conditionTextFil: string;
  destination: string;
  coordinates: [number, number][];
}

export interface Advisory {
  id: string;
  level: AlertLevel;
  rainfallMm: number;
  riverLevelM: number;
  riverTrend: 'Rising' | 'Steady' | 'Receding';
  sourceOrg: string;
  issuedTime: string;
  issuedDate: string;
  affectedPuroks: string[];
  titleEn: string;
  titleFil: string;
  guidanceEn: string[];
  guidanceFil: string[];
  dangerNoteEn: string;
  dangerNoteFil: string;
  superseded?: boolean;
}

export interface AdvisoryFeedItem {
  id: string;
  title: string;
  level: AlertLevel | 'info';
  sourceOrg: string;
  timestamp: string;
  status: 'active' | 'superseded' | 'read_only';
  readOnly: boolean;
  puroks: string[];
  messageEn: string;
  messageFil: string;
}

export interface AdvisoryTemplate {
  id: string;
  labelShort: string;
  labelDesktop: string;
  level: AlertLevel | 'info';
  puroks: string[];
  title: string;
  messageEn: string;
  messageFil: string;
}

export interface RoadAuditEntry {
  id: string;
  timestamp: string;
  summary: string;
}

export interface ReliefStockItem {
  id: string;
  name: string;
  shortName: string;
  quantityLabel: string;
  unit: string;
  distributedCount: number;
  status: ReliefStatus;
}

export interface ReliefDistributionEntry {
  id: string;
  shelterId: string;
  shelterName: string;
  itemId: string;
  itemName: string;
  quantity: number;
  unit: string;
  distributedBy: string;
  timestamp: string;
  recipientNote: string;
}

export interface AugmentationRequest {
  id: string;
  code: string;
  barangayName: string;
  shelterName?: string;
  summary: string;
  itemsDetail?: string;
  note: string;
  status: 'Pending' | 'Approved' | 'In Transit' | 'Delivered';
  etaText: string;
  slaLabel?: string;
  requestedBy?: string;
  createdAtLabel: string;
}

export interface CityBarangayRollup {
  id: string;
  name: string;
  corridor: string;
  lat?: number;
  lng?: number;
  isLivePilot?: boolean;
  alertLevel: 'orange' | 'yellow' | 'red' | 'info';
  evacuees: number;
  capacity: number;
  escalationsLabel: string;
  mobileSubline: string;
  shelterBreakdown?: {
    name: string;
    occupancy: number;
    capacity: number;
    status: ShelterStatus;
  }[];
}

export interface ResponseTeam {
  id: string;
  name: string;
  detail: string;
  availability: 'Available' | 'On Field' | 'Standby';
}

export interface ManagedLguAccount {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  roleScopeLabel: string;
  mobileRoleLabel: string;
  barangayId: string;
  status: 'Active' | 'Suspended';
  mfaEnabled: boolean;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  action:
    | 'INCIDENT_LOGGED'
    | 'CLUSTER_FLAGGED'
    | 'PII_ACCESSED'
    | 'DUPLICATE_MERGED'
    | 'INCIDENT_VERIFIED'
    | 'TEAM_DISPATCHED'
    | 'INCIDENT_RESOLVED'
    | 'FALSE_REPORT_FLAGGED'
    | 'ASSISTED_INTAKE_CREATED'
    | 'SHELTER_UPDATED'
    | 'RELIEF_STOCK_UPDATED'
    | 'RELIEF_DISTRIBUTED'
    | 'CDRRMO_ESCALATED'
    | 'ADVISORY_PUBLISHED'
    | 'ADVISORY_SUPERSEDED'
    | 'CITY_ADVISORY_PUBLISHED'
    | 'ROUTE_PASSABILITY_UPDATED'
    | 'AUGMENTATION_UPDATED'
    | 'SITREP_EXPORTED'
    | 'USER_ACCOUNT_CREATED'
    | 'USER_ROLE_UPDATED'
    | 'USER_STATUS_CHANGED'
    | 'MASTER_SHELTER_UPDATED'
    | 'AUDIT_CSV_EXPORTED'
    | 'SMS_ALERT_SENT'
    | 'STAFF_SIGN_IN';
  targetCode: string;
  summary: string;
  ipAddress?: string;
}

export interface GoBagItem {
  id: string;
  labelEn: string;
  labelShortEn: string;
  labelFil: string;
  checked: boolean;
}

export interface EmergencyHotline {
  id: string;
  nameEn: string;
  shortNameEn: string;
  nameFil: string;
  number: string;
  displaySub: string;
  telHref: string;
}

export interface ToastMessage {
  id: string;
  tone: 'success' | 'warning' | 'info' | 'danger';
  title: string;
  subtitle?: string;
  undoLabel?: string;
  onUndo?: () => void;
}

/* ===========================================================================
   MULTI-BARANGAY SUPPORT
   Every barangay the system covers is described by one BarangayProfile.
   Add a new barangay by creating a profile in src/data/barangays/ and
   registering it in src/data/barangays/index.ts.
   =========================================================================== */

export interface FloodZonePolygon {
  id: string;
  name: string;
  risk: 'high' | 'moderate' | 'low';
  coordinates: [number, number][];
}

export interface PurokOption {
  /** Short code used in filters & advisories, e.g. "P1". */
  code: string;
  /** Human label, e.g. "Purok 1". */
  label: string;
  /** Residents registered for SMS alerts in this purok/zone. */
  smsSubscribers?: number;
  /** Of those, households with seniors, PWDs or infants. */
  smsPriority?: number;
}

/** One SMS alert sent through the LGU SMS gateway (simulated in the prototype). */
export interface SmsBlast {
  id: string;
  scope: 'barangay' | 'city';
  /** Barangay id, or 'city' for CDRRMO city-wide blasts. */
  barangayId: string;
  audienceLabel: string;
  recipients: number;
  delivered: number;
  failed: number;
  text: string;
  sentAt: string;
  sentBy: string;
}

export interface BarangayWaterway {
  nameEn: string;
  nameFil: string;
  /** Label of the monitoring gauge shown on the home page. */
  gaugeLabel: string;
  /** One or more polylines ([lat, lng]) drawn on the map. */
  paths: [number, number][][];
}

/** Per-barangay operational state that the barangay portals mutate. */
export interface BarangayOpsState {
  advisory: Advisory;
  advisoryFeed: AdvisoryFeedItem[];
  roadAuditLogs: RoadAuditEntry[];
  shelters: Shelter[];
  safeRoutes: SafeRoute[];
  incidents: IncidentRecord[];
  reliefStock: ReliefStockItem[];
  reliefStockByShelter: Record<string, ReliefStockItem[]>;
  reliefDistributions: ReliefDistributionEntry[];
}

export interface BarangayProfile {
  id: string;
  /** PSA Philippine Standard Geographic Code, if known. */
  psgc?: string;
  /** Bare name, e.g. "Cuyab". */
  name: string;
  /** e.g. "Brgy. Cuyab". */
  shortLabel: string;
  /** e.g. "Brgy. Cuyab, San Pedro". */
  fullLabel: string;
  /** e.g. "Barangay Cuyab". */
  officialName: string;
  /** primary = default focus of the system; live = fully supported. */
  coverage: 'primary' | 'live';
  corridor: string;
  bdrrmcName: string;
  deskName: string;
  smsSender: string;
  emailDomain: string;
  map: {
    center: [number, number];
    bounds: [[number, number], [number, number]];
    /** Administrative boundary polygon ([lat, lng]). */
    boundary?: [number, number][];
    /** Default "you are here" reference pin. */
    defaultPin: [number, number];
    attribution: string;
  };
  waterway: BarangayWaterway;
  hazardZones: FloodZonePolygon[];
  puroks: PurokOption[];
  /** Puroks pre-selected in advisory filters. */
  defaultPuroks: string[];
  primaryRouteName: string;
  /** Barangay desk hotline. Omit until the number is verified. */
  hotline?: EmergencyHotline;
  population?: { count: number; year: number; source: DataSource };
  /** Demo staff personas used by the role sign-in shortcuts. */
  staff: {
    tanodName: string;
    tanodBadge: string;
    adminName: string;
    adminBadge: string;
  };
  sampleReportDescription: string;
  advisoryTemplates: AdvisoryTemplate[];
  seed: BarangayOpsState;
  offlineQueueSeed: OfflineQueuedReport[];
  /** Provenance notes shown to staff (what is verified vs. simulated). */
  dataNotes: {
    verified: string[];
    simulated: string[];
    sources: DataSource[];
  };
}
