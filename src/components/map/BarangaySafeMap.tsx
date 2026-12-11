import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { useActiveBarangay } from '../../hooks/useActiveBarangay';
import type {
  BarangayProfile,
  IncidentRecord,
  SafeRoute,
  Shelter,
  ThemeMode,
} from '../../types/domain';

interface BarangaySafeMapProps {
  /** Barangay to draw; defaults to the active barangay. */
  profile?: BarangayProfile;
  shelters: Shelter[];
  routes: SafeRoute[];
  incidents?: IncidentRecord[];
  selectedShelterId?: string;
  highlightedRouteId?: string | null;
  showShelters?: boolean;
  showRoutes?: boolean;
  showFloodZones?: boolean;
  showIncidents?: boolean;
  showClusters?: boolean;
  badgeLabel?: string;
  theme: ThemeMode;
  compact?: boolean;
  interactivePin?: [number, number] | null;
  onSelectShelter?: (id: string) => void;
  onSelectIncident?: (trackingCode: string) => void;
  onPickLocation?: (lat: number, lng: number) => void;
  className?: string;
}

export const BarangaySafeMap: React.FC<BarangaySafeMapProps> = ({
  profile: profileProp,
  shelters,
  routes,
  incidents = [],
  selectedShelterId,
  highlightedRouteId,
  showShelters = true,
  showRoutes = true,
  showFloodZones = true,
  showIncidents = false,
  showClusters = false,
  badgeLabel = 'Saved for Offline',
  theme,
  compact = false,
  interactivePin = null,
  onSelectShelter,
  onSelectIncident,
  onPickLocation,
  className = '',
}) => {
  const activeProfile = useActiveBarangay();
  const profile = profileProp ?? activeProfile;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layersRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: profile.map.center,
      zoom: 15,
      zoomSnap: 0.25,
      zoomControl: false,
      attributionControl: !compact,
    });
    map.attributionControl?.setPrefix(false);

    // Fit all shelters & routes comfortably inside viewport with generous padding
    map.fitBounds(profile.map.bounds, { padding: [26, 26], maxZoom: 16 });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: profile.map.attribution,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layersRef.current = group;

    const ro = new ResizeObserver(() => {
      map.invalidateSize();
    });
    ro.observe(containerRef.current);
    const timer = window.setTimeout(() => map.invalidateSize(), 120);

    if (onPickLocation) {
      map.on('click', (e: L.LeafletMouseEvent) => {
        onPickLocation(
          Number(e.latlng.lat.toFixed(4)),
          Number(e.latlng.lng.toFixed(4)),
        );
      });
    }

    return () => {
      window.clearTimeout(timer);
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      layersRef.current = null;
    };
    // Re-create the map when switching barangays so it recentres on the new area.
  }, [compact, onPickLocation, profile]);

  useEffect(() => {
    const group = layersRef.current;
    const map = mapRef.current;
    if (!group || !map) return;

    group.clearLayers();

    // Barangay administrative boundary (bundled offline)
    if (profile.map.boundary && profile.map.boundary.length > 2) {
      L.polygon(profile.map.boundary, {
        color: theme === 'dark' ? '#93c5fd' : '#174b8a',
        weight: compact ? 1.5 : 2,
        dashArray: '6 5',
        fill: false,
        interactive: false,
      }).addTo(group);
    }

    // Waterway corridor (always visible in the bundled offline layer)
    for (const path of profile.waterway.paths) {
      L.polyline(path, {
        color: theme === 'dark' ? '#38bdf8' : '#3b95e8',
        weight: compact ? 6 : 8,
        opacity: theme === 'dark' ? 0.35 : 0.48,
        lineCap: 'round',
        lineJoin: 'round',
      })
        .bindTooltip(profile.waterway.nameEn, { sticky: true })
        .addTo(group);
    }

    // Flood Zone Polygons
    if (showFloodZones) {
      for (const zone of profile.hazardZones) {
        const isHigh = zone.risk === 'high';
        L.polygon(zone.coordinates, {
          color: isHigh ? '#dc2626' : '#d97706',
          weight: 1.25,
          dashArray: isHigh ? '4 4' : '6 6',
          fillColor: isHigh ? '#ef4444' : '#f59e0b',
          fillOpacity: theme === 'dark' ? 0.16 : 0.14,
        })
          .bindTooltip(zone.name, { sticky: true })
          .addTo(group);
      }
    }

    // Official Safe Routes (Solid Green / Dashed Amber / Dotted Red)
    if (showRoutes) {
      for (const route of routes) {
        const isHighlighted = highlightedRouteId === route.id;
        const color =
          route.status === 'passable'
            ? '#15803d'
            : route.status === 'caution'
              ? '#d97706'
              : '#dc2626';

        const dashArray =
          route.status === 'passable'
            ? isHighlighted
              ? '10 6'
              : undefined
            : route.status === 'caution'
              ? '10 8'
              : '3 8';

        // Glow underlay when highlighted
        if (isHighlighted) {
          L.polyline(route.coordinates, {
            color,
            weight: 12,
            opacity: 0.28,
            lineCap: 'round',
          }).addTo(group);
        }

        const poly = L.polyline(route.coordinates, {
          color,
          weight: isHighlighted ? 6 : 4.5,
          opacity: 0.96,
          dashArray,
          lineCap: 'round',
          className:
            isHighlighted || route.status === 'impassable'
              ? 'route-polyline-animated'
              : undefined,
        }).addTo(group);

        poly.bindTooltip(`${route.name} • ${route.conditionText}`, { sticky: true });
      }
    }

    // Shelters — Clean House Icon (Neutral civic badge so ONLY safe routes are color-coded)
    if (showShelters) {
      for (const shelter of shelters) {
        const isSelected = shelter.id === selectedShelterId;
        const pct = Math.round((shelter.occupancy / Math.max(1, shelter.capacity)) * 100);
        const houseSize = isSelected ? 40 : 34;

        const icon = L.divIcon({
          className: 'alertayo-shelter-pin',
          iconSize: [houseSize, houseSize + 14],
          iconAnchor: [houseSize / 2, houseSize / 2],
          html: `<div style="display:flex;flex-direction:column;align-items:center;pointer-events:auto;">
            <div style="
              width:${houseSize}px;height:${houseSize}px;border-radius:12px;
              background:${isSelected ? '#1d4ed8' : '#0f2d4a'};border:2.5px solid #ffffff;
              box-shadow:0 6px 16px rgba(15,23,42,0.34);
              display:flex;align-items:center;justify-content:center;
              color:#ffffff;
              transition:transform 180ms cubic-bezier(0.23,1,0.32,1);
            ">
              <svg width="${isSelected ? 20 : 17}" height="${isSelected ? 20 : 17}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 10.5 12 3l9 7.5"></path>
                <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"></path>
                <path d="M9.5 21v-6h5v6"></path>
              </svg>
            </div>
            <span style="
              margin-top:2px;padding:1px 6px;border-radius:999px;
              background:rgba(15,45,74,0.92);color:#ffffff;border:1px solid rgba(255,255,255,0.85);
              font-family:var(--font-display);font-size:9px;font-weight:700;line-height:1.25;
              font-variant-numeric:tabular-nums;white-space:nowrap;
              box-shadow:0 2px 6px rgba(15,23,42,0.28);
            ">${pct}%</span>
          </div>`,
        });

        const marker = L.marker([shelter.lat, shelter.lng], { icon }).addTo(group);
        marker.bindTooltip(
          `${shelter.name} (${shelter.occupancy}/${shelter.capacity})${
            shelter.address ? `<br/><span style="opacity:.75">${shelter.address}</span>` : ''
          }`,
        );
        if (onSelectShelter) {
          marker.on('click', () => onSelectShelter(shelter.id));
        }
      }
    }

    // Responder Live Incident Pins & 50m Duplicate Cluster Overlay (Batch 2)
    if (showIncidents && incidents.length > 0) {
      const visibleIncidents = incidents.filter((i) => !i.mergedIntoCode && !i.isFalseReport);
      for (const inc of visibleIncidents) {
        const isCluster = Boolean(inc.duplicateCandidateCode);
        const isHighUrgency = inc.urgency === 'high' && inc.status !== 'resolved';

        if (isCluster && showClusters) {
          // 50m dashed duplicate cluster radius circle
          L.circle([inc.lat, inc.lng], {
            radius: 55,
            color: '#d97706',
            weight: 1.75,
            dashArray: '5 5',
            fillColor: '#f59e0b',
            fillOpacity: 0.14,
          }).addTo(group);
        }

        const pinBg = isHighUrgency ? '#dc2626' : isCluster ? '#d97706' : '#1d4ed8';
        const pinGlyph = isHighUrgency ? '!' : isCluster ? '2' : '•';
        const icon = L.divIcon({
          className: 'alertayo-incident-pin',
          iconSize: [32, 32],
          iconAnchor: [16, 16],
          html: `<div style="position:relative;width:32px;height:32px;display:flex;align-items:center;justify-content:center;">
            ${
              isHighUrgency
                ? '<span style="position:absolute;inset:-4px;border-radius:999px;background:rgba(220,38,38,0.34);" class="animate-pulse-ring"></span>'
                : ''
            }
            <span style="position:relative;width:30px;height:30px;border-radius:999px;background:${pinBg};border:2.5px solid #ffffff;box-shadow:0 6px 16px rgba(15,23,42,0.34);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;font-size:13px;font-family:var(--font-display);">${pinGlyph}</span>
          </div>`,
        });
        const marker = L.marker([inc.lat, inc.lng], { icon }).addTo(group);
        marker.bindTooltip(`${inc.trackingCode} • ${inc.categoryLabel} (${inc.purok})`);
        if (onSelectIncident) {
          marker.on('click', () => onSelectIncident(inc.trackingCode));
        }
      }
    }

    // Resident GPS Pulse Dot (default reference pin inside the barangay)
    const gpsCoords: [number, number] = interactivePin ?? profile.map.defaultPin;
    const gpsIcon = L.divIcon({
      className: 'alertayo-gps-pin',
      iconSize: [28, 28],
      iconAnchor: [14, 14],
      html: interactivePin
        ? `<div style="position:relative;width:28px;height:28px;display:flex;align-items:center;justify-content:center;">
            <span style="position:absolute;inset:0;border-radius:999px;background:rgba(220,38,38,0.28);" class="animate-pulse-ring"></span>
            <span style="width:16px;height:16px;border-radius:999px;background:#dc2626;border:2.5px solid #fff;box-shadow:0 4px 12px rgba(220,38,38,0.5);"></span>
          </div>`
        : `<div style="position:relative;width:26px;height:26px;display:flex;align-items:center;justify-content:center;">
            <span style="position:absolute;inset:0;border-radius:999px;background:rgba(59,130,246,0.32);" class="animate-pulse-ring"></span>
            <span style="width:12px;height:12px;border-radius:999px;background:#2563eb;border:2.5px solid #fff;box-shadow:0 2px 8px rgba(37,99,235,0.5);"></span>
          </div>`,
    });
    L.marker(gpsCoords, { icon: gpsIcon }).addTo(group);
  }, [
    shelters,
    routes,
    incidents,
    selectedShelterId,
    highlightedRouteId,
    showShelters,
    showRoutes,
    showFloodZones,
    showIncidents,
    showClusters,
    theme,
    compact,
    interactivePin,
    onSelectShelter,
    onSelectIncident,
    profile,
  ]);

  const handleZoomIn = () => mapRef.current?.zoomIn();
  const handleZoomOut = () => mapRef.current?.zoomOut();

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <div
        ref={containerRef}
        className="h-full w-full"
        style={{
          filter:
            theme === 'dark'
              ? 'invert(92%) hue-rotate(185deg) brightness(0.84) contrast(0.92) saturate(0.75)'
              : 'saturate(0.92) contrast(0.98)',
        }}
      />

      {!compact && (
        <>
          {/* Exact Penpot Floating Offline GeoJSON Pill */}
          <div className="liquid-glass-card-strong pointer-events-none absolute left-3.5 top-3.5 z-[400] flex h-[30px] items-center gap-1.5 rounded-full px-3">
            <span className="h-2 w-2 rounded-full bg-[#15803d] dark:bg-[#4ade80]" />
            <span className="text-[11px] font-semibold text-[var(--color-text-primary)]">
              {badgeLabel}
            </span>
          </div>

          {/* Exact Penpot 38x78px Frosted Zoom Control Pill */}
          <div className="liquid-glass-card-strong absolute right-3.5 top-3.5 z-[400] flex w-[38px] flex-col overflow-hidden rounded-[14px]">
            <button
              type="button"
              onClick={handleZoomIn}
              aria-label="Zoom in"
              className="btn-tactile flex h-[38px] w-full items-center justify-center font-display text-[20px] font-medium text-[var(--color-text-primary)] hover:bg-black/5 dark:hover:bg-white/10"
            >
              +
            </button>
            <div className="mx-2 h-px bg-[var(--color-border-subtle)]" />
            <button
              type="button"
              onClick={handleZoomOut}
              aria-label="Zoom out"
              className="btn-tactile flex h-[38px] w-full items-center justify-center font-display text-[20px] font-medium text-[var(--color-text-primary)] hover:bg-black/5 dark:hover:bg-white/10"
            >
              −
            </button>
          </div>
        </>
      )}
    </div>
  );
};
