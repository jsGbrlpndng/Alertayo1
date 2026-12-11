/**
 * Bundled Barangay Riverside, San Pedro, Laguna GeoJSON (<40 KB offline layer).
 * Center reference from Penpot canvas: 14.3321° N, 121.0281° E.
 */
export const BRGY_RIVERSIDE_CENTER: [number, number] = [14.3335, 121.0298];

export interface FloodZonePolygon {
  id: string;
  name: string;
  risk: 'high' | 'moderate' | 'low';
  coordinates: [number, number][];
}

export const SAN_ISIDRO_RIVER_PATH: [number, number][] = [
  [14.3272, 121.0235],
  [14.3296, 121.0262],
  [14.3318, 121.0282],
  [14.3342, 121.0308],
  [14.3368, 121.0332],
  [14.3392, 121.0365],
];

export const FLOOD_ZONES: FloodZonePolygon[] = [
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
      [14.3320, 121.0310],
    ],
  },
];

export const PUROK_LIST = ['All', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6'] as const;

export const PUROK_FULL_LABELS: Record<string, string> = {
  P1: 'Purok 1 — San Isidro Riverbank',
  P2: 'Purok 2 — Riverside Lower',
  P3: 'Purok 3 — Main Access Rd',
  P4: 'Purok 4 — San Isidro Annex',
  P5: 'Purok 5 — Upper High Road',
  P6: 'Purok 6 — Covered Court Area',
};
