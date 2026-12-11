import { openDB, type IDBPDatabase } from 'idb';
import { create } from 'zustand';
import {
  DEFAULT_BARANGAY_ADMIN_USER,
  DEFAULT_CDRRMO_USER,
  DEFAULT_SYSADMIN_USER,
  DEFAULT_TANOD_USER,
  INITIAL_ADVISORY,
  INITIAL_ADVISORY_FEED,
  INITIAL_AUDIT_LOGS,
  INITIAL_AUGMENTATION_REQUESTS,
  INITIAL_GO_BAG,
  INITIAL_INCIDENTS,
  INITIAL_MANAGED_ACCOUNTS,
  INITIAL_OFFLINE_QUEUE,
  INITIAL_RELIEF_DISTRIBUTIONS,
  INITIAL_RELIEF_STOCK,
  INITIAL_RELIEF_STOCK_BY_SHELTER,
  INITIAL_ROAD_AUDIT_LOGS,
  INITIAL_SAFE_ROUTES,
  INITIAL_SHELTERS,
} from '../data/seedData';
import type {
  Advisory,
  AdvisoryFeedItem,
  AlertLevel,
  AuditLogEntry,
  AugmentationRequest,
  GoBagItem,
  IncidentCategory,
  IncidentRecord,
  IncidentStatus,
  Language,
  ManagedLguAccount,
  OfflineQueuedReport,
  PriorityFlag,
  PublicIncidentView,
  ReliefDistributionEntry,
  ReliefStockItem,
  RoadAuditEntry,
  RoutePassability,
  SafeRoute,
  Shelter,
  ShelterStatus,
  StaffRole,
  StaffUser,
  TextScale,
  ThemeMode,
  ToastMessage,
  UrgencyLevel,
} from '../types/domain';

const DB_NAME = 'alertayo-offline-db';
const DB_VERSION = 1;
const QUEUE_STORE = 'offline_reports';
const GOBAG_KEY = 'alertayo_gobag_v1';
const PREFS_KEY = 'alertayo_prefs_v1';
const STAFF_KEY = 'alertayo_staff_v1';
const OPS_STATE_KEY = 'alertayo_ops_state_v2';

interface PersistedOpsState {
  advisory: Advisory;
  advisoryFeed: AdvisoryFeedItem[];
  roadAuditLogs: RoadAuditEntry[];
  shelters: Shelter[];
  safeRoutes: SafeRoute[];
  incidents: IncidentRecord[];
  reliefStock: ReliefStockItem[];
  reliefStockByShelter: Record<string, ReliefStockItem[]>;
  reliefDistributions: ReliefDistributionEntry[];
  augmentationRequests: AugmentationRequest[];
  managedAccounts: ManagedLguAccount[];
  auditLogs: AuditLogEntry[];
}

function loadOpsState(): Partial<PersistedOpsState> {
  try {
    const raw = localStorage.getItem(OPS_STATE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<PersistedOpsState>;
  } catch {
    return {};
  }
}

function saveOpsState(state: PersistedOpsState) {
  try {
    localStorage.setItem(OPS_STATE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(QUEUE_STORE)) {
          db.createObjectStore(QUEUE_STORE, { keyPath: 'localCode' });
        }
      },
    });
  }
  return dbPromise;
}

function nowTimeLabel() {
  return new Date().toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function computeShelterStatus(occupancy: number, capacity: number): ShelterStatus {
  const ratio = occupancy / Math.max(1, capacity);
  if (ratio >= 1) return 'full';
  if (ratio >= 0.85) return 'nearly_full';
  return 'open';
}

function loadGoBag(): GoBagItem[] {
  try {
    const raw = localStorage.getItem(GOBAG_KEY);
    if (!raw) return INITIAL_GO_BAG;
    const checkedMap: Record<string, boolean> = JSON.parse(raw);
    return INITIAL_GO_BAG.map((item) => ({
      ...item,
      checked: typeof checkedMap[item.id] === 'boolean' ? checkedMap[item.id] : item.checked,
    }));
  } catch {
    return INITIAL_GO_BAG;
  }
}

function loadPrefs(): { theme: ThemeMode; lang: Language; textScale: TextScale } {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        theme: parsed.theme === 'dark' ? 'dark' : 'light',
        lang: parsed.lang === 'fil' ? 'fil' : 'en',
        textScale: parsed.textScale === 'large' ? 'large' : 'normal',
      };
    }
  } catch {
    // ignore
  }
  return { theme: 'light', lang: 'en', textScale: 'normal' };
}

function loadStaff(): StaffUser | null {
  try {
    const raw = localStorage.getItem(STAFF_KEY);
    if (raw) return JSON.parse(raw) as StaffUser;
  } catch {
    // ignore
  }
  return null;
}

function savePrefs(theme: ThemeMode, lang: Language, textScale: TextScale) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ theme, lang, textScale }));
  } catch {
    // ignore
  }
}

export function applyDomPreferences(theme: ThemeMode, lang: Language, textScale: TextScale) {
  document.documentElement.setAttribute('data-theme', theme);
  document.documentElement.setAttribute('data-text-scale', textScale);
  document.documentElement.setAttribute('lang', lang === 'fil' ? 'tl' : 'en');
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', theme === 'dark' ? '#090d14' : '#174b8a');
  }
}

/**
 * RA 10173 Strict Public Projection (AC-09):
 * Strips reporterName, reporterPhone, photoDataUrl, and exact house address.
 */
function toPublicIncidentView(
  incident: IncidentRecord,
  allIncidents: IncidentRecord[],
): PublicIncidentView {
  let target = incident;
  let mirroredFromCode: string | undefined;

  if (incident.mergedIntoCode) {
    const parent = allIncidents.find((i) => i.trackingCode === incident.mergedIntoCode);
    if (parent) {
      mirroredFromCode = incident.trackingCode;
      target = parent;
    }
  }

  return {
    trackingCode: mirroredFromCode ?? target.trackingCode,
    mirroredFromCode: mirroredFromCode ? target.trackingCode : undefined,
    categoryLabel: target.categoryLabel,
    purok: target.purok,
    sourceChannel: target.sourceChannel,
    status: target.status,
    assignedTeam: target.assignedTeam,
    officialRemark: target.officialRemark,
    officialRemarkFil: target.officialRemarkFil,
    milestones: target.milestones,
  };
}

export interface SubmitReportPayload {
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

export interface AssistedIntakePayload {
  channel: 'Walk-In (Assisted)' | 'Phone Call' | 'SMS' | 'Two-Way Radio';
  residentName: string;
  residentPhone?: string;
  purok: string;
  landmark: string;
  category: IncidentCategory;
  categoryLabel: string;
  urgency: UrgencyLevel;
  priorityFlags: PriorityFlag[];
  preVerify: boolean;
}

export interface SubmitReportResult {
  mode: 'online' | 'offline';
  code: string;
}

interface AlertayoState {
  theme: ThemeMode;
  lang: Language;
  textScale: TextScale;
  batterySaver: boolean;
  isOffline: boolean;
  calmMode: boolean;

  staffUser: StaffUser | null;
  advisory: Advisory;
  advisoryFeed: AdvisoryFeedItem[];
  roadAuditLogs: RoadAuditEntry[];
  shelters: Shelter[];
  safeRoutes: SafeRoute[];
  incidents: IncidentRecord[];
  offlineQueue: OfflineQueuedReport[];
  reliefStock: ReliefStockItem[];
  reliefStockByShelter: Record<string, ReliefStockItem[]>;
  reliefDistributions: ReliefDistributionEntry[];
  augmentationRequests: AugmentationRequest[];
  managedAccounts: ManagedLguAccount[];
  auditLogs: AuditLogEntry[];
  goBag: GoBagItem[];
  toasts: ToastMessage[];

  selectedPuroks: string[];
  selectedShelterId: string;
  highlightedRouteId: string | null;
  hydrated: boolean;

  hydrate: () => Promise<void>;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  toggleLang: () => void;
  toggleTextScale: () => void;
  toggleBatterySaver: () => void;
  setOffline: (offline: boolean, opts?: { skipAutoSync?: boolean }) => void;
  toggleCalmMode: () => void;
  togglePurokFilter: (purok: string) => void;
  setSelectedShelterId: (id: string) => void;
  setHighlightedRouteId: (id: string | null) => void;
  toggleGoBagItem: (id: string) => void;

  /* Resident Workflows */
  submitEmergencyReport: (payload: SubmitReportPayload) => Promise<SubmitReportResult>;
  syncOfflineQueue: () => Promise<string[]>;
  lookupTrackingCode: (rawCode: string) => PublicIncidentView | null;

  /* User 2 & 3: Barangay Tanod & Barangay Admin (BDRRMC) Workflows */
  signInTanod: (email?: string) => StaffUser;
  signInStaffRole: (role: StaffRole, email?: string) => StaffUser;
  signOutStaff: () => void;
  publishPurokAdvisory: (payload: {
    level: AlertLevel | 'info';
    puroks: string[];
    title: string;
    messageEn: string;
    messageFil: string;
  }) => void;
  supersedeAdvisory: (id: string) => void;
  updateSafeRoutePassability: (
    routeId: string,
    status: RoutePassability,
    conditionText?: string,
  ) => void;
  logPiiAccess: (trackingCode: string) => void;
  mergeDuplicateIncident: (parentCode: string, childCode: string) => void;
  updateIncidentTriage: (
    trackingCode: string,
    nextStatus: IncidentStatus | 'false',
    assignedTeam: string,
    remark: string,
  ) => void;
  createAssistedIntake: (payload: AssistedIntakePayload) => IncidentRecord;
  adjustShelterOccupancy: (shelterId: string, delta: number) => void;
  setShelterOccupancy: (shelterId: string, occupancy: number) => void;
  cycleReliefStockStatus: (itemId: string, shelterId?: string) => void;
  logReliefDistribution: (payload: {
    shelterId: string;
    itemId: string;
    quantity: number;
    recipientNote?: string;
  }) => void;
  sendCdrrmoAugmentation: (note: string) => AugmentationRequest;

  /* User 4: San Pedro CDRRMO Workflows (WF-5, AC-10) */
  advanceAugmentationStatus: (
    requestId: string,
    nextStatus: 'Approved' | 'In Transit' | 'Delivered',
  ) => void;
  publishCityAdvisory: (messageEn: string, level?: AlertLevel) => void;
  recordSitRepExport: (format: 'CSV' | 'PDF') => void;

  /* User 5: System Administrator Governance Workflows (14A, 14B, 14C) */
  createManagedAccount: (payload: {
    name: string;
    email: string;
    role: StaffRole;
    barangayId: string;
    mfaEnabled: boolean;
  }) => void;
  updateManagedAccountRole: (accountId: string, role: StaffRole, barangayId: string) => void;
  toggleManagedAccountStatus: (accountId: string) => void;
  updateMasterShelter: (
    shelterId: string,
    payload: { name: string; capacity: number; note: string; lat: number; lng: number },
  ) => void;
  addMasterShelter: (payload: {
    name: string;
    capacity: number;
    note: string;
    lat: number;
    lng: number;
  }) => void;
  recordAuditCsvExport: () => void;
  resetDemoState: () => void;

  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const initialPrefs = loadPrefs();
const initialOps = loadOpsState();
applyDomPreferences(initialPrefs.theme, initialPrefs.lang, initialPrefs.textScale);

export const useAlertayoStore = create<AlertayoState>((set, get) => ({
  theme: initialPrefs.theme,
  lang: initialPrefs.lang,
  textScale: initialPrefs.textScale,
  batterySaver: false,
  isOffline: typeof navigator !== 'undefined' ? !navigator.onLine : false,
  calmMode: false,

  staffUser: loadStaff(),
  advisory: initialOps.advisory ?? INITIAL_ADVISORY,
  advisoryFeed: initialOps.advisoryFeed ?? INITIAL_ADVISORY_FEED,
  roadAuditLogs: initialOps.roadAuditLogs ?? INITIAL_ROAD_AUDIT_LOGS,
  shelters: initialOps.shelters ?? INITIAL_SHELTERS,
  safeRoutes: initialOps.safeRoutes ?? INITIAL_SAFE_ROUTES,
  incidents: initialOps.incidents ?? INITIAL_INCIDENTS,
  offlineQueue: INITIAL_OFFLINE_QUEUE,
  reliefStock: initialOps.reliefStock ?? INITIAL_RELIEF_STOCK,
  reliefStockByShelter: initialOps.reliefStockByShelter ?? INITIAL_RELIEF_STOCK_BY_SHELTER,
  reliefDistributions: initialOps.reliefDistributions ?? INITIAL_RELIEF_DISTRIBUTIONS,
  augmentationRequests: initialOps.augmentationRequests ?? INITIAL_AUGMENTATION_REQUESTS,
  managedAccounts: initialOps.managedAccounts ?? INITIAL_MANAGED_ACCOUNTS,
  auditLogs: initialOps.auditLogs ?? INITIAL_AUDIT_LOGS,
  goBag: loadGoBag(),
  toasts: [],

  selectedPuroks: ['P1', 'P2'],
  selectedShelterId: INITIAL_SHELTERS[0].id,
  highlightedRouteId: null,
  hydrated: false,

  hydrate: async () => {
    if (get().hydrated) return;
    try {
      const db = await getDb();
      const stored = (await db.getAll(QUEUE_STORE)) as OfflineQueuedReport[];
      if (stored.length > 0) {
        set({ offlineQueue: stored, hydrated: true });
      } else {
        for (const item of INITIAL_OFFLINE_QUEUE) {
          await db.put(QUEUE_STORE, item);
        }
        set({ hydrated: true });
      }
    } catch {
      set({ hydrated: true });
    }
  },

  setTheme: (theme) => {
    const { lang, textScale } = get();
    applyDomPreferences(theme, lang, textScale);
    savePrefs(theme, lang, textScale);
    set({ theme });
  },

  toggleTheme: () => {
    const next: ThemeMode = get().theme === 'light' ? 'dark' : 'light';
    get().setTheme(next);
  },

  toggleLang: () => {
    const next: Language = get().lang === 'en' ? 'fil' : 'en';
    const { theme, textScale } = get();
    applyDomPreferences(theme, next, textScale);
    savePrefs(theme, next, textScale);
    set({ lang: next });
  },

  toggleTextScale: () => {
    const next: TextScale = get().textScale === 'normal' ? 'large' : 'normal';
    const { theme, lang } = get();
    applyDomPreferences(theme, lang, next);
    savePrefs(theme, lang, next);
    set({ textScale: next });
  },

  toggleBatterySaver: () => set((s) => ({ batterySaver: !s.batterySaver })),

  setOffline: (offline, opts) => {
    const wasOffline = get().isOffline;
    set({ isOffline: offline });
    if (!opts?.skipAutoSync && wasOffline && !offline && get().offlineQueue.length > 0) {
      void get().syncOfflineQueue();
    }
  },

  toggleCalmMode: () => set((s) => ({ calmMode: !s.calmMode })),

  togglePurokFilter: (purok) =>
    set((s) => {
      if (purok === 'All') return { selectedPuroks: ['All'] };
      const withoutAll = s.selectedPuroks.filter((p) => p !== 'All');
      const exists = withoutAll.includes(purok);
      const next = exists ? withoutAll.filter((p) => p !== purok) : [...withoutAll, purok];
      return { selectedPuroks: next.length === 0 ? ['All'] : next };
    }),

  setSelectedShelterId: (id) => set({ selectedShelterId: id }),

  setHighlightedRouteId: (id) => set({ highlightedRouteId: id }),

  toggleGoBagItem: (id) =>
    set((s) => {
      const next = s.goBag.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item,
      );
      try {
        const map = Object.fromEntries(next.map((i) => [i.id, i.checked]));
        localStorage.setItem(GOBAG_KEY, JSON.stringify(map));
      } catch {
        // ignore
      }
      return { goBag: next };
    }),

  /* =========================================================================
     USER 1 — RESIDENT WORKFLOWS
     ========================================================================= */
  submitEmergencyReport: async (payload) => {
    const { isOffline, incidents, offlineQueue } = get();
    const now = new Date();
    const timeLabel = nowTimeLabel();

    if (isOffline) {
      const nextNum = String(offlineQueue.length + 1).padStart(2, '0');
      const localCode = `ALR-LOCAL-${nextNum}`;
      const queued: OfflineQueuedReport = {
        ...payload,
        localCode,
        createdAt: now.toISOString(),
      };
      try {
        const db = await getDb();
        await db.put(QUEUE_STORE, queued);
      } catch {
        // fallback
      }
      set((s) => ({ offlineQueue: [...s.offlineQueue, queued] }));
      get().pushToast({
        tone: 'warning',
        title: `Saved offline as ${localCode}`,
        subtitle: 'Queued in IndexedDB • Auto-sends when signal returns.',
      });
      return { mode: 'offline', code: localCode };
    }

    const maxSeq = incidents.reduce((max, inc) => {
      const m = inc.trackingCode.match(/ALR-2026-(\d+)/);
      return m ? Math.max(max, Number(m[1])) : max;
    }, 106);
    const trackingCode = `ALR-2026-${String(maxSeq + 1).padStart(4, '0')}`;

    const newRecord: IncidentRecord = {
      id: `inc-${Date.now()}`,
      trackingCode,
      category: payload.category,
      categoryLabel: payload.categoryLabel,
      urgency: payload.urgency,
      purok: payload.purok,
      landmark: payload.landmark,
      lat: payload.lat,
      lng: payload.lng,
      description: payload.description,
      priorityFlags: payload.priorityFlags,
      householdMembers: Math.max(1, payload.householdMembers ?? 1),
      ageMinutes: 1,
      sourceChannel: 'Web Resident',
      status: 'received',
      officialRemark:
        'Received by Barangay Riverside Operations Desk. Awaiting responder verification.',
      officialRemarkFil:
        'Natanggap ng Barangay Riverside Desk. Hinihintay ang beripikasyon ng responder.',
      createdAt: now.toISOString(),
      reporterName: payload.reporterName,
      reporterPhone: payload.reporterPhone,
      photoDataUrl: payload.photoDataUrl,
      photoSizeKb: payload.photoSizeKb,
      milestones: [
        {
          step: 'received',
          title: 'Received / Logged',
          titleFil: 'Natanggap / Naitala',
          timestamp: timeLabel,
          detail: `Submitted via ALERTAYO Portal • ${payload.purok}.`,
          detailFil: `Isinumite sa ALERTAYO Portal • ${payload.purok}.`,
          completed: true,
          active: true,
        },
        {
          step: 'verified',
          title: 'Verified by Responder',
          titleFil: 'Bineripika ng Responder',
          timestamp: 'Pending',
          detail: 'Queued for Barangay Tanod verification.',
          detailFil: 'Naka-queue para sa beripikasyon ng Tanod.',
          completed: false,
          active: false,
        },
        {
          step: 'dispatched',
          title: 'Responder Dispatched',
          titleFil: 'Ipinadala ang Responder',
          timestamp: 'Pending',
          detail: 'Awaiting rescue team dispatch.',
          detailFil: 'Hinihintay ang pagpapadala ng team.',
          completed: false,
          active: false,
        },
        {
          step: 'resolved',
          title: 'Resolved & Closed',
          titleFil: 'Nalutas at Isinara',
          timestamp: 'Pending',
          detail: 'Pending field resolution.',
          detailFil: 'Hinihintay ang pagtatapos.',
          completed: false,
          active: false,
        },
      ],
    };

    const auditEntry: AuditLogEntry = {
      id: `aud-${Date.now()}`,
      timestamp: timeLabel,
      actor: 'Resident Portal',
      role: 'Public',
      action: 'INCIDENT_LOGGED',
      targetCode: trackingCode,
      summary: `Submitted via Web (${trackingCode})`,
    };

    set((s) => ({
      incidents: [newRecord, ...s.incidents],
      auditLogs: [...s.auditLogs, auditEntry],
    }));

    get().pushToast({
      tone: 'success',
      title: `Report submitted: ${trackingCode}`,
      subtitle: 'Zero-login tracking code ready.',
    });
    return { mode: 'online', code: trackingCode };
  },

  syncOfflineQueue: async () => {
    const { offlineQueue, incidents, isOffline } = get();
    if (isOffline) {
      get().pushToast({
        tone: 'warning',
        title: 'Still offline',
        subtitle: 'Will auto-sync automatically once signal returns.',
      });
      return [];
    }
    if (offlineQueue.length === 0) return [];

    const timeLabel = nowTimeLabel();
    let seq = incidents.reduce((max, inc) => {
      const m = inc.trackingCode.match(/ALR-2026-(\d+)/);
      return m ? Math.max(max, Number(m[1])) : max;
    }, 106);

    const syncedCodes: string[] = [];
    const newRecords: IncidentRecord[] = [];
    const newAudits: AuditLogEntry[] = [];

    for (const q of offlineQueue) {
      seq += 1;
      const trackingCode = `ALR-2026-${String(seq).padStart(4, '0')}`;
      syncedCodes.push(trackingCode);
      newRecords.push({
        id: `inc-sync-${seq}-${Date.now()}`,
        trackingCode,
        category: q.category,
        categoryLabel: q.categoryLabel,
        urgency: q.urgency,
        purok: q.purok,
        landmark: q.landmark,
        lat: q.lat,
        lng: q.lng,
        description: q.description,
        priorityFlags: q.priorityFlags,
        householdMembers: Math.max(1, q.householdMembers ?? 1),
        ageMinutes: 2,
        sourceChannel: 'Offline Sync',
        status: 'received',
        officialRemark: `Auto-synced from offline queue (${q.localCode}). Assigned to Brgy. Riverside triage.`,
        officialRemarkFil: `Awtomatikong na-sync mula sa offline queue (${q.localCode}).`,
        createdAt: q.createdAt,
        reporterName: q.reporterName,
        reporterPhone: q.reporterPhone,
        photoDataUrl: q.photoDataUrl,
        photoSizeKb: q.photoSizeKb,
        milestones: [
          {
            step: 'received',
            title: 'Received / Logged',
            titleFil: 'Natanggap / Naitala',
            timestamp: timeLabel,
            detail: `Synced from ${q.localCode} via IndexedDB FIFO queue.`,
            detailFil: `Na-sync mula sa ${q.localCode} sa IndexedDB.`,
            completed: true,
            active: true,
          },
          {
            step: 'verified',
            title: 'Verified by Responder',
            titleFil: 'Bineripika ng Responder',
            timestamp: 'Pending',
            detail: 'Queued for responder verification.',
            detailFil: 'Naka-queue para sa beripikasyon.',
            completed: false,
            active: false,
          },
          {
            step: 'dispatched',
            title: 'Responder Dispatched',
            titleFil: 'Ipinadala ang Responder',
            timestamp: 'Pending',
            detail: 'Awaiting team assignment.',
            detailFil: 'Hinihintay ang team.',
            completed: false,
            active: false,
          },
          {
            step: 'resolved',
            title: 'Resolved & Closed',
            titleFil: 'Nalutas at Isinara',
            timestamp: 'Pending',
            detail: 'Pending clearing confirmation.',
            detailFil: 'Hinihintay ang kumpirmasyon.',
            completed: false,
            active: false,
          },
        ],
      });
      newAudits.push({
        id: `aud-sync-${seq}-${Date.now()}`,
        timestamp: timeLabel,
        actor: 'Offline Sync Engine',
        role: 'System',
        action: 'INCIDENT_LOGGED',
        targetCode: trackingCode,
        summary: `FIFO Offline Sync (${q.localCode} → ${trackingCode})`,
      });
    }

    try {
      const db = await getDb();
      await db.clear(QUEUE_STORE);
    } catch {
      // ignore
    }

    set((s) => ({
      incidents: [...newRecords, ...s.incidents],
      offlineQueue: [],
      auditLogs: [...s.auditLogs, ...newAudits],
    }));

    get().pushToast({
      tone: 'success',
      title: `Synced ${syncedCodes.length} offline report${syncedCodes.length > 1 ? 's' : ''}`,
      subtitle: `Issued official code: ${syncedCodes[syncedCodes.length - 1]}`,
    });

    return syncedCodes;
  },

  lookupTrackingCode: (rawCode) => {
    const normalized = rawCode.trim().toUpperCase();
    const { incidents } = get();
    const found = incidents.find((i) => i.trackingCode.toUpperCase() === normalized);
    if (!found) return null;
    return toPublicIncidentView(found, incidents);
  },

  /* =========================================================================
     USER 2 — BARANGAY TANOD WORKFLOWS (WF-3, WF-4, WF-5, AC-05..AC-08)
     ========================================================================= */
  signInTanod: (email) => get().signInStaffRole('tanod', email),

  signInStaffRole: (role, email) => {
    const baseUser =
      role === 'system_admin'
        ? DEFAULT_SYSADMIN_USER
        : role === 'cdrrmo'
          ? DEFAULT_CDRRMO_USER
          : role === 'barangay_admin'
            ? DEFAULT_BARANGAY_ADMIN_USER
            : DEFAULT_TANOD_USER;
    const user: StaffUser = {
      ...baseUser,
      email: email?.trim() || baseUser.email,
    };
    try {
      localStorage.setItem(STAFF_KEY, JSON.stringify(user));
    } catch {
      // ignore
    }
    const entry: AuditLogEntry = {
      id: `aud-login-${Date.now()}`,
      timestamp: nowTimeLabel(),
      actor: user.name,
      role: user.roleLabel,
      action: 'STAFF_SIGN_IN',
      targetCode: user.badgeCode,
      summary: `Authenticated ${user.roleLabel} session for ${user.name} (${user.barangayName})`,
    };
    set((s) => ({ staffUser: user, auditLogs: [...s.auditLogs, entry] }));
    get().pushToast({
      tone: 'success',
      title: `Signed in as ${user.name}`,
      subtitle: `${user.roleLabel} • ${user.barangayName} Scope Active`,
    });
    return user;
  },

  publishPurokAdvisory: (payload) => {
    const { staffUser, advisory } = get();
    const actor = staffUser ?? DEFAULT_BARANGAY_ADMIN_USER;
    const timeLabel = nowTimeLabel();
    const effectiveLevel: AlertLevel =
      payload.level === 'info' ? 'yellow' : payload.level;
    const rainfallByLevel: Record<AlertLevel, number> = {
      normal: 0,
      yellow: 12,
      orange: 24,
      red: 38,
    };
    const purokTag =
      payload.puroks.length >= 6
        ? 'All Puroks'
        : payload.puroks.join(' & ');

    const newFeedItem: AdvisoryFeedItem = {
      id: `adv-feed-${Date.now()}`,
      title: payload.title || `${effectiveLevel.toUpperCase()} Alert • ${purokTag}`,
      level: payload.level,
      sourceOrg: 'Brgy. Riverside BDRRMC',
      timestamp: `${timeLabel} PHT`,
      status: 'active',
      readOnly: false,
      puroks: payload.puroks,
      messageEn: payload.messageEn,
      messageFil: payload.messageFil,
    };

    const nextAdvisory: Advisory = {
      ...advisory,
      id: newFeedItem.id,
      level: effectiveLevel,
      rainfallMm: rainfallByLevel[effectiveLevel],
      sourceOrg: 'Brgy. Riverside BDRRMC • PAGASA',
      issuedTime: timeLabel,
      affectedPuroks: payload.puroks,
      titleEn: `${purokTag} Advisory`,
      titleFil: `${purokTag} Babala`,
      guidanceEn: [payload.messageEn, advisory.guidanceEn[1], advisory.guidanceEn[2]],
      guidanceFil: [payload.messageFil, advisory.guidanceFil[1], advisory.guidanceFil[2]],
    };

    set((s) => ({
      calmMode: effectiveLevel === 'normal',
      advisory: nextAdvisory,
      advisoryFeed: [
        newFeedItem,
        ...s.advisoryFeed.map((item) =>
          !item.readOnly && item.status === 'active'
            ? { ...item, status: 'superseded' as const }
            : item,
        ),
      ],
      auditLogs: [
        ...s.auditLogs,
        {
          id: `aud-adv-${Date.now()}`,
          timestamp: timeLabel,
          actor: actor.name,
          role: actor.roleLabel,
          action: 'ADVISORY_PUBLISHED',
          targetCode: newFeedItem.id.toUpperCase(),
          summary: `Published ${newFeedItem.title} (source_org = Brgy. Riverside BDRRMC; superseded prior)`,
        },
      ],
    }));

    get().pushToast({
      tone: 'success',
      title: 'Official Purok Advisory Published',
      subtitle: 'Public Home (/) atmospheric sky & offline cache updated live.',
    });
  },

  supersedeAdvisory: (id) => {
    const { staffUser } = get();
    const actor = staffUser ?? DEFAULT_BARANGAY_ADMIN_USER;
    const timeLabel = nowTimeLabel();
    set((s) => ({
      advisoryFeed: s.advisoryFeed.map((item) =>
        item.id === id && !item.readOnly ? { ...item, status: 'superseded' } : item,
      ),
      auditLogs: [
        ...s.auditLogs,
        {
          id: `aud-sup-${Date.now()}`,
          timestamp: timeLabel,
          actor: actor.name,
          role: actor.roleLabel,
          action: 'ADVISORY_SUPERSEDED',
          targetCode: id,
          summary: `Marked Barangay advisory ${id} as Superseded`,
        },
      ],
    }));
    get().pushToast({
      tone: 'info',
      title: 'Advisory Marked Superseded',
      subtitle: 'Recorded immutably in RA 10173 audit trail.',
    });
  },

  updateSafeRoutePassability: (routeId, status, conditionText) => {
    const { staffUser, safeRoutes, lang } = get();
    const actor = staffUser ?? DEFAULT_BARANGAY_ADMIN_USER;
    const timeLabel = nowTimeLabel();
    const target = safeRoutes.find((r) => r.id === routeId);
    if (!target) return;
    const prevStatus = target.status;
    const prevNote = target.conditionText;

    const defaultNoteByStatus: Record<RoutePassability, string> = {
      passable: 'Dry surface • Passable for all vehicles & pedestrians',
      caution: 'Knee-deep runoff • Caution: high-clearance vehicles only',
      impassable: 'Waist-deep floodwaters • Strictly impassable',
    };
    const nextNote = conditionText?.trim() || defaultNoteByStatus[status];
    const statusLabel =
      status === 'passable'
        ? lang === 'fil'
          ? 'Ligtas Daanan'
          : 'Passable'
        : status === 'caution'
          ? lang === 'fil'
            ? 'Mag-ingat'
            : 'Caution'
          : lang === 'fil'
            ? 'Sarado / Baha'
            : 'Impassable';

    set((s) => ({
      safeRoutes: s.safeRoutes.map((r) =>
        r.id === routeId
          ? {
              ...r,
              status,
              conditionText: nextNote,
              conditionTextFil: nextNote,
            }
          : r,
      ),
      roadAuditLogs: [
        {
          id: `ra-${Date.now()}`,
          timestamp: timeLabel,
          summary: `${target.shortName} set to ${statusLabel} (${nextNote.split('•')[0].trim()})`,
        },
        ...s.roadAuditLogs.slice(0, 6),
      ],
      auditLogs: [
        ...s.auditLogs,
        {
          id: `aud-rt-${Date.now()}`,
          timestamp: timeLabel,
          actor: actor.name,
          role: actor.roleLabel,
          action: 'ROUTE_PASSABILITY_UPDATED',
          targetCode: routeId,
          summary: `Route ${target.name}: ${target.status} → ${status} (${nextNote})`,
        },
      ],
    }));

    get().pushToast({
      tone: status === 'impassable' ? 'warning' : 'success',
      title: `${target.shortName} → ${statusLabel}`,
      subtitle:
        lang === 'fil'
          ? 'Na-update na ang kulay ng daan sa mapa ng mga residente.'
          : 'Live road color updated on Resident Safe Map.',
      undoLabel: lang === 'fil' ? 'Ibalik' : 'Undo',
      onUndo:
        prevStatus !== status
          ? () => get().updateSafeRoutePassability(routeId, prevStatus, prevNote)
          : undefined,
    });
  },

  signOutStaff: () => {
    try {
      localStorage.removeItem(STAFF_KEY);
    } catch {
      // ignore
    }
    set({ staffUser: null });
  },

  logPiiAccess: (trackingCode) => {
    const actorName = get().staffUser?.name || DEFAULT_TANOD_USER.name;
    const alreadyLogged = get().auditLogs.some(
      (a) => a.action === 'PII_ACCESSED' && a.targetCode === trackingCode,
    );
    if (alreadyLogged) return;
    const entry: AuditLogEntry = {
      id: `aud-pii-${Date.now()}`,
      timestamp: nowTimeLabel(),
      actor: `Tanod ${actorName}`,
      role: 'Tanod',
      action: 'PII_ACCESSED',
      targetCode: trackingCode,
      summary: `PII Accessed by Tanod ${actorName} (Logged)`,
    };
    set((s) => ({ auditLogs: [...s.auditLogs, entry] }));
  },

  mergeDuplicateIncident: (parentCode, childCode) => {
    const timeLabel = nowTimeLabel();
    const actorName = get().staffUser?.name || DEFAULT_TANOD_USER.name;
    set((s) => ({
      incidents: s.incidents.map((inc) => {
        if (inc.trackingCode === childCode) {
          return {
            ...inc,
            mergedIntoCode: parentCode,
            officialRemark: `Merged into parent ticket ${parentCode}. Both resident tracking codes stay synced.`,
          };
        }
        if (inc.trackingCode === parentCode) {
          return {
            ...inc,
            duplicateCandidateCode: undefined,
            duplicateDistanceM: undefined,
          };
        }
        return inc;
      }),
      auditLogs: [
        ...s.auditLogs,
        {
          id: `aud-merge-${Date.now()}`,
          timestamp: timeLabel,
          actor: `Tanod ${actorName}`,
          role: 'Tanod',
          action: 'DUPLICATE_MERGED',
          targetCode: parentCode,
          summary: `Merged ${childCode} into ${parentCode} (Both codes synced)`,
        },
      ],
    }));
    get().pushToast({
      tone: 'success',
      title: `Merged ${childCode} into ${parentCode}`,
      subtitle: 'Both resident tracking codes remain live-synced on /track.',
    });
  },

  updateIncidentTriage: (trackingCode, nextStatus, assignedTeam, remark) => {
    const timeLabel = nowTimeLabel();
    const actorName = get().staffUser?.name || DEFAULT_TANOD_USER.name;

    if (nextStatus === 'false') {
      set((s) => ({
        incidents: s.incidents.map((inc) =>
          inc.trackingCode === trackingCode
            ? {
                ...inc,
                isFalseReport: true,
                status: 'resolved',
                officialRemark: remark || 'Flagged as false/unfounded report after field check.',
              }
            : inc,
        ),
        auditLogs: [
          ...s.auditLogs,
          {
            id: `aud-false-${Date.now()}`,
            timestamp: timeLabel,
            actor: `Tanod ${actorName}`,
            role: 'Tanod',
            action: 'FALSE_REPORT_FLAGGED',
            targetCode: trackingCode,
            summary: `Flagged ${trackingCode} as False Report by Tanod ${actorName}`,
          },
        ],
      }));
      get().pushToast({
        tone: 'danger',
        title: `${trackingCode} flagged as False Report`,
        subtitle: 'Logged immutably in RA 10173 audit trail.',
      });
      return;
    }

    const order: IncidentStatus[] = ['received', 'verified', 'dispatched', 'resolved'];
    const targetIdx = order.indexOf(nextStatus);

    const actionMap: Record<IncidentStatus, AuditLogEntry['action']> = {
      received: 'INCIDENT_LOGGED',
      verified: 'INCIDENT_VERIFIED',
      dispatched: 'TEAM_DISPATCHED',
      resolved: 'INCIDENT_RESOLVED',
    };

    const summaryMap: Record<IncidentStatus, string> = {
      received: `Logged ${trackingCode}`,
      verified: `Verified by Tanod ${actorName} (${trackingCode})`,
      dispatched: `Dispatched ${assignedTeam} to ${trackingCode}`,
      resolved: `Resolved & Closed ${trackingCode} by Tanod ${actorName}`,
    };

    set((s) => ({
      incidents: s.incidents.map((inc) => {
        if (inc.trackingCode !== trackingCode) return inc;
        const updatedMilestones = inc.milestones.map((ms) => {
          const msIdx = order.indexOf(ms.step);
          const completed = msIdx <= targetIdx;
          const active = msIdx === targetIdx;
          let detail = ms.detail;
          if (ms.step === 'verified' && msIdx === targetIdx) {
            detail = `Verified by Tanod ${actorName}.`;
          } else if (ms.step === 'dispatched' && msIdx === targetIdx) {
            detail = `${assignedTeam} en route.`;
          } else if (ms.step === 'resolved' && msIdx === targetIdx) {
            detail = remark || 'Incident resolved and household secured.';
          }
          return {
            ...ms,
            completed,
            active,
            timestamp:
              completed && ms.timestamp === 'Pending' ? timeLabel : ms.timestamp,
            detail,
          };
        });
        return {
          ...inc,
          status: nextStatus,
          assignedTeam,
          officialRemark: remark || inc.officialRemark,
          milestones: updatedMilestones,
        };
      }),
      auditLogs: [
        ...s.auditLogs,
        {
          id: `aud-${nextStatus}-${Date.now()}`,
          timestamp: timeLabel,
          actor: `Tanod ${actorName}`,
          role: 'Tanod',
          action: actionMap[nextStatus],
          targetCode: trackingCode,
          summary: summaryMap[nextStatus],
        },
      ],
    }));

    const toastTitle =
      nextStatus === 'verified'
        ? `${trackingCode} Verified`
        : nextStatus === 'dispatched'
          ? `${assignedTeam} Dispatched`
          : `${trackingCode} Resolved & Closed`;

    get().pushToast({
      tone: 'success',
      title: toastTitle,
      subtitle: 'Live timeline synced to /track & RA 10173 audit logged.',
    });
  },

  createAssistedIntake: (payload) => {
    const { incidents, staffUser } = get();
    const actorName = staffUser?.name || DEFAULT_TANOD_USER.name;
    const timeLabel = nowTimeLabel();
    const maxSeq = incidents.reduce((max, inc) => {
      const m = inc.trackingCode.match(/ALR-2026-(\d+)/);
      return m ? Math.max(max, Number(m[1])) : max;
    }, 106);
    const trackingCode = `ALR-2026-${String(maxSeq + 1).padStart(4, '0')}`;
    const initialStatus: IncidentStatus = payload.preVerify ? 'verified' : 'received';

    const record: IncidentRecord = {
      id: `inc-assist-${Date.now()}`,
      trackingCode,
      category: payload.category,
      categoryLabel: payload.categoryLabel,
      urgency: payload.urgency,
      purok: payload.purok,
      landmark: payload.landmark || 'Barangay Riverside',
      lat: 14.3326,
      lng: 121.0292,
      description: `${payload.channel} assisted report encoded by Officer ${actorName} (${DEFAULT_TANOD_USER.badgeCode}).`,
      priorityFlags: payload.priorityFlags,
      householdMembers: 2,
      ageMinutes: 0,
      sourceChannel: payload.channel,
      status: initialStatus,
      officialRemark: payload.preVerify
        ? `Pre-verified walk-in intake by Tanod ${actorName}. Priority team notified.`
        : `Encoded via ${payload.channel} at Barangay Hall Desk.`,
      officialRemarkFil: `Naitala ni Tanod ${actorName} sa Barangay Hall Desk.`,
      createdAt: new Date().toISOString(),
      reporterName: payload.residentName.trim() || 'Walk-In Resident',
      reporterPhone: payload.residentPhone?.trim() || '',
      milestones: [
        {
          step: 'received',
          title: 'Received / Logged',
          titleFil: 'Natanggap / Naitala',
          timestamp: timeLabel,
          detail: `Encoded via ${payload.channel} by Tanod ${actorName}.`,
          detailFil: `Naitala sa ${payload.channel} ni Tanod ${actorName}.`,
          completed: true,
          active: !payload.preVerify,
        },
        {
          step: 'verified',
          title: 'Verified by Responder',
          titleFil: 'Bineripika ng Responder',
          timestamp: payload.preVerify ? timeLabel : 'Pending',
          detail: payload.preVerify
            ? `Pre-verified directly by Tanod ${actorName}.`
            : 'Awaiting field verification.',
          detailFil: payload.preVerify
            ? `Bineripika ni Tanod ${actorName}.`
            : 'Hinihintay ang beripikasyon.',
          completed: payload.preVerify,
          active: payload.preVerify,
        },
        {
          step: 'dispatched',
          title: 'Responder Dispatched',
          titleFil: 'Ipinadala ang Responder',
          timestamp: 'Pending',
          detail: 'Queued for rescue team dispatch.',
          detailFil: 'Naka-queue para sa team.',
          completed: false,
          active: false,
        },
        {
          step: 'resolved',
          title: 'Resolved & Closed',
          titleFil: 'Nalutas at Isinara',
          timestamp: 'Pending',
          detail: 'Pending resolution.',
          detailFil: 'Hinihintay ang pagtatapos.',
          completed: false,
          active: false,
        },
      ],
    };

    set((s) => ({
      incidents: [record, ...s.incidents],
      auditLogs: [
        ...s.auditLogs,
        {
          id: `aud-intake-${Date.now()}`,
          timestamp: timeLabel,
          actor: `Tanod ${actorName}`,
          role: 'Tanod',
          action: 'ASSISTED_INTAKE_CREATED',
          targetCode: trackingCode,
          summary: `${payload.channel} Intake logged (${trackingCode}, phone optional)`,
        },
      ],
    }));

    get().pushToast({
      tone: 'success',
      title: `Tracking Slip Issued: ${trackingCode}`,
      subtitle: 'Added live to Command Queue & public /track.',
    });

    return record;
  },

  adjustShelterOccupancy: (shelterId, delta) => {
    const { staffUser, shelters, lang } = get();
    const actorName = staffUser?.name || DEFAULT_TANOD_USER.name;
    const timeLabel = nowTimeLabel();
    const before = shelters.find((s) => s.id === shelterId);
    if (!before) return;
    const appliedDelta =
      Math.max(0, Math.min(before.capacity, before.occupancy + delta)) - before.occupancy;
    if (appliedDelta === 0) return;

    let flippedMsg: string | null = null;
    let nextOccFinal = before.occupancy + appliedDelta;

    set((s) => ({
      shelters: s.shelters.map((sh) => {
        if (sh.id !== shelterId) return sh;
        const nextOcc = Math.max(0, Math.min(sh.capacity, sh.occupancy + delta));
        nextOccFinal = nextOcc;
        const nextStatus = computeShelterStatus(nextOcc, sh.capacity);
        const nextFamilies = Math.max(0, Math.round(nextOcc / 4.6));
        if (nextStatus !== sh.status) {
          const label =
            nextStatus === 'full'
              ? lang === 'fil'
                ? 'Puno Na (100%)'
                : 'Full (100%)'
              : nextStatus === 'nearly_full'
                ? lang === 'fil'
                  ? 'Halos Puno (≥85%)'
                  : 'Nearly Full (≥85%)'
                : lang === 'fil'
                  ? 'Maluwag Pa (Open)'
                  : 'Open';
          flippedMsg = `${sh.shortName} → ${label}`;
        }
        return {
          ...sh,
          occupancy: nextOcc,
          families: nextFamilies,
          status: nextStatus,
        };
      }),
      auditLogs: [
        ...s.auditLogs,
        {
          id: `aud-sh-${Date.now()}`,
          timestamp: timeLabel,
          actor: `Tanod ${actorName}`,
          role: 'Tanod',
          action: 'SHELTER_UPDATED',
          targetCode: shelterId,
          summary: `Shelter occupancy adjusted (${appliedDelta > 0 ? `+${appliedDelta}` : appliedDelta})`,
        },
      ],
    }));

    const changeLabel =
      appliedDelta > 0
        ? lang === 'fil'
          ? `+${appliedDelta} dumating sa ${before.shortName}`
          : `+${appliedDelta} added to ${before.shortName}`
        : lang === 'fil'
          ? `${appliedDelta} umalis sa ${before.shortName}`
          : `${appliedDelta} left ${before.shortName}`;

    get().pushToast({
      tone: flippedMsg ? 'warning' : 'info',
      title: flippedMsg ?? changeLabel,
      subtitle:
        lang === 'fil'
          ? `Ngayon: ${nextOccFinal} / ${before.capacity} katao • Naka-sync sa mapa.`
          : `Now ${nextOccFinal} / ${before.capacity} people • Synced live to map.`,
      undoLabel: lang === 'fil' ? 'Ibalik' : 'Undo',
      onUndo: () => get().adjustShelterOccupancy(shelterId, -appliedDelta),
    });
  },

  setShelterOccupancy: (shelterId, occupancy) => {
    const before = get().shelters.find((s) => s.id === shelterId);
    if (!before) return;
    const clamped = Math.max(0, Math.min(before.capacity, Math.round(occupancy)));
    const delta = clamped - before.occupancy;
    if (delta === 0) return;
    get().adjustShelterOccupancy(shelterId, delta);
  },

  cycleReliefStockStatus: (itemId, shelterId = 'shelter-covered-court') => {
    const { reliefStockByShelter, shelters, staffUser, lang } = get();
    const shelterList = reliefStockByShelter[shelterId] ?? get().reliefStock;
    const target = shelterList.find((item) => item.id === itemId);
    if (!target) return;
    const shelterName =
      shelters.find((s) => s.id === shelterId)?.shortName ?? 'Covered Court';
    const prevStatus = target.status;
    const prevQty = target.quantityLabel;
    const nextStatus: 'adequate' | 'low' | 'critical' =
      prevStatus === 'adequate'
        ? 'low'
        : prevStatus === 'low'
          ? 'critical'
          : 'adequate';
    const qtyByStatus = (id: string, status: 'adequate' | 'low' | 'critical') => {
      if (id === 'rs-water') {
        return status === 'critical'
          ? '15 gallons'
          : status === 'low'
            ? '30 gallons'
            : '65 gallons';
      }
      if (id === 'rs-food') {
        return status === 'critical'
          ? '25 packs'
          : status === 'low'
            ? '75 packs'
            : '180 packs';
      }
      return status === 'critical'
        ? '10 units'
        : status === 'low'
          ? '35 units'
          : '120 units';
    };
    const nextQty = qtyByStatus(itemId, nextStatus);
    const actorName = staffUser?.name || DEFAULT_TANOD_USER.name;
    const timeLabel = nowTimeLabel();

    const updatedShelterStock = shelterList.map((it) =>
      it.id === itemId ? { ...it, status: nextStatus, quantityLabel: nextQty } : it,
    );

    set((s) => ({
      reliefStockByShelter: {
        ...s.reliefStockByShelter,
        [shelterId]: updatedShelterStock,
      },
      reliefStock:
        shelterId === 'shelter-covered-court' ? updatedShelterStock : s.reliefStock,
      auditLogs: [
        ...s.auditLogs,
        {
          id: `aud-rs-${Date.now()}`,
          timestamp: timeLabel,
          actor: actorName,
          role: staffUser?.roleLabel || 'Tanod',
          action: 'RELIEF_STOCK_UPDATED',
          targetCode: itemId.toUpperCase(),
          summary: `${shelterName} • ${target.name} updated: ${prevStatus.toUpperCase()} → ${nextStatus.toUpperCase()} (${nextQty})`,
        },
      ],
    }));

    const statusWord =
      nextStatus === 'critical'
        ? lang === 'fil'
          ? 'Paubos Na (Critical)'
          : 'Critical'
        : nextStatus === 'low'
          ? lang === 'fil'
            ? 'Konti Na (Low)'
            : 'Low'
          : lang === 'fil'
            ? 'Sapat (OK)'
            : 'Adequate';

    get().pushToast({
      tone: nextStatus === 'critical' ? 'danger' : nextStatus === 'low' ? 'warning' : 'success',
      title: `${shelterName}: ${target.shortName} → ${statusWord}`,
      subtitle:
        lang === 'fil'
          ? `${nextQty} • Naka-sync sa San Pedro CDRRMO.`
          : `${nextQty} • Synced live with San Pedro CDRRMO.`,
      undoLabel: lang === 'fil' ? 'Ibalik' : 'Undo',
      onUndo: () => {
        set((s) => {
          const restored = (s.reliefStockByShelter[shelterId] ?? s.reliefStock).map((it) =>
            it.id === itemId
              ? { ...it, status: prevStatus, quantityLabel: prevQty }
              : it,
          );
          return {
            reliefStockByShelter: {
              ...s.reliefStockByShelter,
              [shelterId]: restored,
            },
            reliefStock:
              shelterId === 'shelter-covered-court' ? restored : s.reliefStock,
          };
        });
      },
    });
  },

  logReliefDistribution: ({ shelterId, itemId, quantity, recipientNote }) => {
    const qty = Math.max(1, Math.round(quantity));
    const { shelters, reliefStockByShelter, staffUser, lang } = get();
    const shelter = shelters.find((s) => s.id === shelterId) ?? shelters[0];
    const stockList = reliefStockByShelter[shelter.id] ?? get().reliefStock;
    const item = stockList.find((it) => it.id === itemId) ?? stockList[0];
    if (!item) return;

    const actorName = staffUser?.name || DEFAULT_TANOD_USER.name;
    const timeLabel = nowTimeLabel();
    const entry: ReliefDistributionEntry = {
      id: `dist-${Date.now()}`,
      shelterId: shelter.id,
      shelterName: shelter.name,
      itemId: item.id,
      itemName: item.name,
      quantity: qty,
      unit: item.unit,
      distributedBy: `${staffUser?.roleLabel || 'Tanod'} ${actorName}`,
      timestamp: timeLabel,
      recipientNote:
        recipientNote?.trim() ||
        (lang === 'fil'
          ? `Naipamahagi sa mga pamilya sa ${shelter.shortName}`
          : `Distributed to evacuee families at ${shelter.shortName}`),
    };

    const updatedShelterStock = stockList.map((it) =>
      it.id === item.id
        ? { ...it, distributedCount: it.distributedCount + qty }
        : it,
    );

    set((s) => ({
      reliefStockByShelter: {
        ...s.reliefStockByShelter,
        [shelter.id]: updatedShelterStock,
      },
      reliefStock:
        shelter.id === 'shelter-covered-court' ? updatedShelterStock : s.reliefStock,
      reliefDistributions: [entry, ...s.reliefDistributions],
      auditLogs: [
        ...s.auditLogs,
        {
          id: `aud-dist-${Date.now()}`,
          timestamp: timeLabel,
          actor: actorName,
          role: staffUser?.roleLabel || 'Tanod',
          action: 'RELIEF_DISTRIBUTED',
          targetCode: shelter.shortName.toUpperCase(),
          summary: `Distributed ${qty} ${item.unit} of ${item.name} at ${shelter.name}`,
        },
      ],
    }));

    get().pushToast({
      tone: 'success',
      title:
        lang === 'fil'
          ? `Naitala: ${qty} ${item.unit} naipamahagi`
          : `Logged: ${qty} ${item.unit} distributed`,
      subtitle: `${item.name} • ${shelter.shortName}`,
    });
  },

  sendCdrrmoAugmentation: (note) => {
    const { augmentationRequests, staffUser } = get();
    const actorName = staffUser?.name || DEFAULT_TANOD_USER.name;
    const timeLabel = nowTimeLabel();
    const nextNum = 41 + augmentationRequests.length;
    const code = `REQ-0${nextNum}`;
    const req: AugmentationRequest = {
      id: `aug-${Date.now()}`,
      code,
      barangayName: 'Brgy. Riverside',
      shelterName: 'Barangay Riverside Covered Court',
      summary: '50 gal Potable Water + Overflow Support',
      itemsDetail: '50 Gallons Potable Drinking Water + Overflow Support',
      note:
        note.trim() ||
        '50 gallons potable drinking water for Covered Court + overflow transport for Elem. Annex.',
      status: 'Pending',
      etaText: 'SLA 0m',
      slaLabel: 'SLA: Just now',
      requestedBy: `Tanod ${actorName} • Brgy. Riverside BDRRMC`,
      createdAtLabel: 'Just now',
    };

    set((s) => ({
      augmentationRequests: [req, ...s.augmentationRequests],
      auditLogs: [
        ...s.auditLogs,
        {
          id: `aud-aug-${Date.now()}`,
          timestamp: timeLabel,
          actor: `Tanod ${actorName}`,
          role: 'Tanod',
          action: 'CDRRMO_ESCALATED',
          targetCode: code,
          summary: `Escalated ${code} to San Pedro CDRRMO Hub`,
        },
      ],
    }));

    get().pushToast({
      tone: 'success',
      title: `Sent ${code} to San Pedro CDRRMO`,
      subtitle: 'Queued in City Hub Augmentation Pipeline.',
    });

    return req;
  },

  advanceAugmentationStatus: (requestId, nextStatus) => {
    const { augmentationRequests, staffUser } = get();
    const actor = staffUser ?? DEFAULT_CDRRMO_USER;
    const timeLabel = nowTimeLabel();
    const target = augmentationRequests.find((r) => r.id === requestId);
    if (!target) return;

    const nextEta =
      nextStatus === 'Approved'
        ? 'Staging Truck 02'
        : nextStatus === 'In Transit'
          ? 'ETA 12m'
          : timeLabel;

    const nextSla =
      nextStatus === 'Approved'
        ? 'Approved • Staging'
        : nextStatus === 'In Transit'
          ? 'In Transit • ETA 12m'
          : `Delivered • ${timeLabel}`;

    const isRiversideWaterDelivery =
      nextStatus === 'Delivered' &&
      target.barangayName === 'Brgy. Riverside' &&
      /water/i.test(`${target.summary} ${target.itemsDetail ?? ''} ${target.note}`);

    set((s) => ({
      augmentationRequests: s.augmentationRequests.map((r) =>
        r.id === requestId
          ? { ...r, status: nextStatus, etaText: nextEta, slaLabel: nextSla }
          : r,
      ),
      reliefStock: isRiversideWaterDelivery
        ? s.reliefStock.map((item) =>
            item.id === 'rs-water'
              ? { ...item, quantityLabel: '65 gallons', status: 'adequate' }
              : item,
          )
        : s.reliefStock,
      auditLogs: [
        ...s.auditLogs,
        {
          id: `aud-aug-step-${Date.now()}`,
          timestamp: timeLabel,
          actor: actor.name,
          role: actor.roleLabel,
          action: 'AUGMENTATION_UPDATED',
          targetCode: target.code,
          summary: `${target.code} (${target.barangayName}) transitioned to ${nextStatus}${
            isRiversideWaterDelivery ? ' • Riverside Water Stock replenished to Adequate' : ''
          }`,
        },
      ],
    }));

    get().pushToast({
      tone: nextStatus === 'Delivered' ? 'success' : 'info',
      title: `${target.code} marked ${nextStatus}`,
      subtitle: isRiversideWaterDelivery
        ? 'Synced live to Brgy. Riverside • Drinking Water replenished to Adequate.'
        : `Synced live to ${target.barangayName} shelter logistics.`,
    });
  },

  publishCityAdvisory: (messageEn, level = 'orange') => {
    const { staffUser, advisory } = get();
    const actor = staffUser ?? DEFAULT_CDRRMO_USER;
    const timeLabel = nowTimeLabel();
    const trimmed = messageEn.trim();
    if (!trimmed) return;

    const rainfallByLevel: Record<AlertLevel, number> = {
      normal: 0,
      yellow: 12,
      orange: 24,
      red: 38,
    };

    const newFeedItem: AdvisoryFeedItem = {
      id: `adv-city-${Date.now()}`,
      title: `San Pedro CDRRMO Bulletin (${level.toUpperCase()})`,
      level,
      sourceOrg: 'San Pedro CDRRMO',
      timestamp: `${timeLabel} PHT`,
      status: 'read_only',
      readOnly: true,
      puroks: ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'],
      messageEn: trimmed,
      messageFil: trimmed,
    };

    const nextAdvisory: Advisory = {
      ...advisory,
      id: newFeedItem.id,
      level,
      rainfallMm: rainfallByLevel[level],
      sourceOrg: 'San Pedro CDRRMO',
      issuedTime: timeLabel,
      affectedPuroks: ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'],
      titleEn: 'San Pedro City Advisory',
      titleFil: 'Opisyal na Abiso • San Pedro CDRRMO',
      guidanceEn: [trimmed, advisory.guidanceEn[1], advisory.guidanceEn[2]],
      guidanceFil: [trimmed, advisory.guidanceFil[1], advisory.guidanceFil[2]],
    };

    set((s) => ({
      calmMode: level === 'normal',
      advisory: nextAdvisory,
      advisoryFeed: [newFeedItem, ...s.advisoryFeed],
      auditLogs: [
        ...s.auditLogs,
        {
          id: `aud-city-adv-${Date.now()}`,
          timestamp: timeLabel,
          actor: actor.name,
          role: actor.roleLabel,
          action: 'CITY_ADVISORY_PUBLISHED',
          targetCode: 'CITY-BULLETIN',
          summary: `Broadcast City-Wide Advisory (source_org = San Pedro CDRRMO, immutable to barangays)`,
        },
      ],
    }));

    get().pushToast({
      tone: 'success',
      title: 'City-Wide Advisory Broadcasted',
      subtitle: 'Live on Public Home (/) with immutable source_org = San Pedro CDRRMO.',
    });
  },

  recordSitRepExport: (format) => {
    const { staffUser } = get();
    const actor = staffUser ?? DEFAULT_CDRRMO_USER;
    const timeLabel = nowTimeLabel();
    set((s) => ({
      auditLogs: [
        ...s.auditLogs,
        {
          id: `aud-sitrep-${Date.now()}`,
          timestamp: timeLabel,
          actor: actor.name,
          role: actor.roleLabel,
          action: 'SITREP_EXPORTED',
          targetCode: `SITREP-04-${format}`,
          summary: `Exported RA 10173 anonymized City SitRep #04 (.${format}, 0 PII fields)`,
        },
      ],
    }));
    get().pushToast({
      tone: 'success',
      title: format === 'CSV' ? 'SitRep #04 (.CSV) Downloaded' : 'Print SitRep (.PDF) Ready',
      subtitle: 'RA 10173 PII Isolation Verified — 0 personal fields included.',
    });
  },

  /* =========================================================================
     USER 5 — SYSTEM ADMINISTRATOR GOVERNANCE WORKFLOWS (14A, 14B, 14C)
     ========================================================================= */
  createManagedAccount: (payload) => {
    const { staffUser } = get();
    const actor = staffUser ?? DEFAULT_SYSADMIN_USER;
    const timeLabel = nowTimeLabel();
    const roleLabelMap: Record<StaffRole, { desktop: string; mobile: string }> = {
      tanod: {
        desktop: `Tanod • ${payload.barangayId === 'brgy-riverside' ? 'Brgy. Riverside' : 'San Pedro'}`,
        mobile: `Tanod • ${payload.barangayId === 'brgy-riverside' ? 'Brgy. Riverside' : 'San Pedro'}`,
      },
      barangay_admin: {
        desktop: `Brgy. Admin • ${payload.mfaEnabled ? 'MFA' : 'Standard'}`,
        mobile: 'Barangay Admin • Riverside',
      },
      cdrrmo: {
        desktop: 'CDRRMO • Citywide',
        mobile: 'San Pedro City DRRMO',
      },
      system_admin: {
        desktop: 'SysAdmin • Governance',
        mobile: 'System Admin • San Pedro LGU',
      },
    };
    const nextAcc: ManagedLguAccount = {
      id: `acc-${Date.now()}`,
      name: payload.name.trim(),
      email: payload.email.trim(),
      role: payload.role,
      roleScopeLabel: roleLabelMap[payload.role].desktop,
      mobileRoleLabel: roleLabelMap[payload.role].mobile,
      barangayId: payload.barangayId,
      status: 'Active',
      mfaEnabled: payload.mfaEnabled,
    };

    set((s) => ({
      managedAccounts: [nextAcc, ...s.managedAccounts],
      auditLogs: [
        ...s.auditLogs,
        {
          id: `aud-usr-add-${Date.now()}`,
          timestamp: timeLabel,
          actor: actor.name,
          role: 'SysAdmin',
          action: 'USER_ACCOUNT_CREATED',
          targetCode: nextAcc.email,
          summary: `Created ${nextAcc.name} (${nextAcc.roleScopeLabel}) with barangay_id isolation`,
          ipAddress: '10.14.0.2',
        },
      ],
    }));

    get().pushToast({
      tone: 'success',
      title: `Account Created: ${nextAcc.name}`,
      subtitle: `${nextAcc.roleScopeLabel} • Appended to RA 10173 audit log.`,
    });
  },

  updateManagedAccountRole: (accountId, role, barangayId) => {
    const { staffUser, managedAccounts } = get();
    const actor = staffUser ?? DEFAULT_SYSADMIN_USER;
    const target = managedAccounts.find((a) => a.id === accountId);
    if (!target) return;
    const timeLabel = nowTimeLabel();
    const scopeLabel =
      role === 'cdrrmo'
        ? 'CDRRMO • Citywide'
        : role === 'barangay_admin'
          ? 'Brgy. Admin • MFA'
          : role === 'system_admin'
            ? 'SysAdmin • Governance'
            : `Tanod • ${barangayId === 'brgy-riverside' ? 'Brgy. Riverside' : 'San Pedro'}`;

    set((s) => ({
      managedAccounts: s.managedAccounts.map((acc) =>
        acc.id === accountId
          ? {
              ...acc,
              role,
              barangayId,
              roleScopeLabel: scopeLabel,
              mobileRoleLabel: scopeLabel,
            }
          : acc,
      ),
      auditLogs: [
        ...s.auditLogs,
        {
          id: `aud-usr-role-${Date.now()}`,
          timestamp: timeLabel,
          actor: actor.name,
          role: 'SysAdmin',
          action: 'USER_ROLE_UPDATED',
          targetCode: target.email,
          summary: `Updated ${target.name} role → ${scopeLabel}`,
          ipAddress: '10.14.0.2',
        },
      ],
    }));

    get().pushToast({
      tone: 'info',
      title: `Role Updated: ${target.name}`,
      subtitle: `Scoped to ${scopeLabel} • Logged immutably.`,
    });
  },

  toggleManagedAccountStatus: (accountId) => {
    const { staffUser, managedAccounts } = get();
    const actor = staffUser ?? DEFAULT_SYSADMIN_USER;
    const target = managedAccounts.find((a) => a.id === accountId);
    if (!target) return;
    const nextStatus = target.status === 'Active' ? 'Suspended' : 'Active';
    const timeLabel = nowTimeLabel();

    set((s) => ({
      managedAccounts: s.managedAccounts.map((acc) =>
        acc.id === accountId ? { ...acc, status: nextStatus } : acc,
      ),
      auditLogs: [
        ...s.auditLogs,
        {
          id: `aud-usr-st-${Date.now()}`,
          timestamp: timeLabel,
          actor: actor.name,
          role: 'SysAdmin',
          action: 'USER_STATUS_CHANGED',
          targetCode: target.email,
          summary: `${nextStatus === 'Suspended' ? 'Suspended' : 'Reactivated'} ${target.name} (${target.roleScopeLabel})`,
          ipAddress: '10.14.0.2',
        },
      ],
    }));

    get().pushToast({
      tone: nextStatus === 'Suspended' ? 'warning' : 'success',
      title: `${target.name} ${nextStatus}`,
      subtitle: 'RBAC token state synced & recorded in immutable audit trail.',
      undoLabel: get().lang === 'fil' ? 'Ibalik' : 'Undo',
      onUndo: () => get().toggleManagedAccountStatus(accountId),
    });
  },

  updateMasterShelter: (shelterId, payload) => {
    const { staffUser } = get();
    const actor = staffUser ?? DEFAULT_SYSADMIN_USER;
    const timeLabel = nowTimeLabel();

    set((s) => ({
      shelters: s.shelters.map((sh) => {
        if (sh.id !== shelterId) return sh;
        const nextCap = Math.max(20, payload.capacity);
        const nextOcc = Math.min(sh.occupancy, nextCap);
        return {
          ...sh,
          name: payload.name.trim() || sh.name,
          capacity: nextCap,
          occupancy: nextOcc,
          status: computeShelterStatus(nextOcc, nextCap),
          note: payload.note.trim() || sh.note,
          lat: payload.lat,
          lng: payload.lng,
        };
      }),
      auditLogs: [
        ...s.auditLogs,
        {
          id: `aud-msh-${Date.now()}`,
          timestamp: timeLabel,
          actor: actor.name,
          role: 'SysAdmin',
          action: 'MASTER_SHELTER_UPDATED',
          targetCode: shelterId.toUpperCase(),
          summary: `Updated ${payload.name} master capacity → ${payload.capacity} (${payload.lat.toFixed(4)}° N)`,
          ipAddress: '10.14.0.2',
        },
      ],
    }));

    get().pushToast({
      tone: 'success',
      title: 'Evacuation Center Master Updated',
      subtitle: `${payload.name} synced live across Resident, Tanod, BDRRMC & CDRRMO maps.`,
    });
  },

  addMasterShelter: (payload) => {
    const { staffUser } = get();
    const actor = staffUser ?? DEFAULT_SYSADMIN_USER;
    const timeLabel = nowTimeLabel();
    const id = `shelter-${Date.now()}`;
    const newShelter: Shelter = {
      id,
      name: payload.name.trim(),
      shortName: payload.name.trim().split(' ').slice(0, 2).join(' '),
      occupancy: 0,
      capacity: Math.max(20, payload.capacity),
      families: 0,
      status: 'open',
      facilities: payload.note
        .split('•')
        .map((x) => x.trim())
        .filter(Boolean),
      recommendedRouteId: 'route-high-road',
      walkDistanceText: 'San Isidro High Road • Passable (520m walk)',
      lat: payload.lat,
      lng: payload.lng,
      note: payload.note.trim() || 'PWD Ready • Backup Power',
    };

    set((s) => ({
      shelters: [...s.shelters, newShelter],
      auditLogs: [
        ...s.auditLogs,
        {
          id: `aud-msh-add-${Date.now()}`,
          timestamp: timeLabel,
          actor: actor.name,
          role: 'SysAdmin',
          action: 'MASTER_SHELTER_UPDATED',
          targetCode: id.toUpperCase(),
          summary: `Added Evacuation Center ${newShelter.name} (Max: ${newShelter.capacity})`,
          ipAddress: '10.14.0.2',
        },
      ],
    }));

    get().pushToast({
      tone: 'success',
      title: `Added ${newShelter.name}`,
      subtitle: 'Live on all Evacuation Center directories & Safe Maps.',
    });
  },

  recordAuditCsvExport: () => {
    const { staffUser } = get();
    const actor = staffUser ?? DEFAULT_SYSADMIN_USER;
    const timeLabel = nowTimeLabel();
    set((s) => ({
      auditLogs: [
        ...s.auditLogs,
        {
          id: `aud-exp-${Date.now()}`,
          timestamp: timeLabel,
          actor: actor.name,
          role: 'SysAdmin',
          action: 'AUDIT_CSV_EXPORTED',
          targetCode: 'AUDIT-CSV',
          summary: 'Exported Immutable RA 10173 Compliance Audit Log (.CSV)',
          ipAddress: '10.14.0.2',
        },
      ],
    }));
    get().pushToast({
      tone: 'success',
      title: 'Compliance Audit Log (.CSV) Downloaded',
      subtitle: 'Append-only integrity verified • Export event logged.',
    });
  },

  resetDemoState: () => {
    try {
      localStorage.removeItem(OPS_STATE_KEY);
    } catch {
      // ignore
    }
    set({
      calmMode: false,
      advisory: INITIAL_ADVISORY,
      advisoryFeed: INITIAL_ADVISORY_FEED,
      roadAuditLogs: INITIAL_ROAD_AUDIT_LOGS,
      shelters: INITIAL_SHELTERS,
      safeRoutes: INITIAL_SAFE_ROUTES,
      incidents: INITIAL_INCIDENTS,
      reliefStock: INITIAL_RELIEF_STOCK,
      reliefStockByShelter: INITIAL_RELIEF_STOCK_BY_SHELTER,
      reliefDistributions: INITIAL_RELIEF_DISTRIBUTIONS,
      augmentationRequests: INITIAL_AUGMENTATION_REQUESTS,
      managedAccounts: INITIAL_MANAGED_ACCOUNTS,
      auditLogs: INITIAL_AUDIT_LOGS,
    });
    get().pushToast({
      tone: 'info',
      title: 'Demo Data Reset to Clean Baseline',
      subtitle: 'All 5 portals restored to initial Barangay Riverside scenario.',
    });
  },

  pushToast: (toast) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((s) => {
      const deduped = s.toasts.filter((t) => t.title !== toast.title);
      return { toasts: [...deduped.slice(-1), { ...toast, id }] };
    });
    setTimeout(() => {
      get().dismissToast(id);
    }, toast.onUndo ? 5200 : 3400);
  },

  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

/* Persist cross-role operational mutations automatically so role switches & reloads stay in sync */
useAlertayoStore.subscribe((state) => {
  saveOpsState({
    advisory: state.advisory,
    advisoryFeed: state.advisoryFeed,
    roadAuditLogs: state.roadAuditLogs,
    shelters: state.shelters,
    safeRoutes: state.safeRoutes,
    incidents: state.incidents,
    reliefStock: state.reliefStock,
    reliefStockByShelter: state.reliefStockByShelter,
    reliefDistributions: state.reliefDistributions,
    augmentationRequests: state.augmentationRequests,
    managedAccounts: state.managedAccounts,
    auditLogs: state.auditLogs,
  });
});
