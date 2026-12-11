import { useMemo } from 'react';
import { BARANGAY_PROFILES, getBarangayProfile } from '../data/barangays';
import { getAllOpsSlices, useAlertayoStore } from '../store/useAlertayoStore';
import type { BarangayOpsState, BarangayProfile } from '../types/domain';

/** Profile (name, map, puroks, hotline…) of the barangay currently in focus. */
export function useActiveBarangay(): BarangayProfile {
  const id = useAlertayoStore((s) => s.activeBarangayId);
  return getBarangayProfile(id);
}

export interface LiveBarangaySummary {
  profile: BarangayProfile;
  ops: BarangayOpsState;
  isActive: boolean;
  evacuees: number;
  capacity: number;
  occupancyPct: number;
  criticalIncidents: number;
  impassableRoutes: number;
  openShelters: number;
  waterCritical: boolean;
}

/**
 * Live operational summaries for every supported barangay (used by the
 * city-wide CDRRMO views). The active barangay reflects in-session edits.
 */
export function useLiveBarangaySummaries(): LiveBarangaySummary[] {
  const activeBarangayId = useAlertayoStore((s) => s.activeBarangayId);
  const opsByBarangay = useAlertayoStore((s) => s.opsByBarangay);
  const advisory = useAlertayoStore((s) => s.advisory);
  const advisoryFeed = useAlertayoStore((s) => s.advisoryFeed);
  const roadAuditLogs = useAlertayoStore((s) => s.roadAuditLogs);
  const shelters = useAlertayoStore((s) => s.shelters);
  const safeRoutes = useAlertayoStore((s) => s.safeRoutes);
  const incidents = useAlertayoStore((s) => s.incidents);
  const reliefStock = useAlertayoStore((s) => s.reliefStock);
  const reliefStockByShelter = useAlertayoStore((s) => s.reliefStockByShelter);
  const reliefDistributions = useAlertayoStore((s) => s.reliefDistributions);

  return useMemo(() => {
    const all = getAllOpsSlices({
      activeBarangayId,
      opsByBarangay,
      advisory,
      advisoryFeed,
      roadAuditLogs,
      shelters,
      safeRoutes,
      incidents,
      reliefStock,
      reliefStockByShelter,
      reliefDistributions,
    });
    return BARANGAY_PROFILES.map((profile) => {
      const ops = all[profile.id];
      const evacuees = ops.shelters.reduce((sum, s) => sum + s.occupancy, 0);
      const capacity = ops.shelters.reduce((sum, s) => sum + s.capacity, 0);
      return {
        profile,
        ops,
        isActive: profile.id === activeBarangayId,
        evacuees,
        capacity,
        occupancyPct: Math.round((evacuees / Math.max(1, capacity)) * 100),
        criticalIncidents: ops.incidents.filter(
          (i) => i.urgency === 'high' && i.status !== 'resolved' && !i.mergedIntoCode && !i.isFalseReport,
        ).length,
        impassableRoutes: ops.safeRoutes.filter((r) => r.status === 'impassable').length,
        openShelters: ops.shelters.filter((s) => s.status !== 'full').length,
        waterCritical: ops.reliefStock.some((r) => r.id === 'rs-water' && r.status === 'critical'),
      };
    });
  }, [
    activeBarangayId,
    opsByBarangay,
    advisory,
    advisoryFeed,
    roadAuditLogs,
    shelters,
    safeRoutes,
    incidents,
    reliefStock,
    reliefStockByShelter,
    reliefDistributions,
  ]);
}
