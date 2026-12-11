import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { AlertLevel, ThemeMode } from '../../types/domain';

export interface CityMapBarangayNode {
  id: string;
  name: string;
  shortName: string;
  corridor: string;
  lat: number;
  lng: number;
  alertLevel: AlertLevel | 'info';
  evacuees: number;
  capacity: number;
  escalationsLabel: string;
  isLivePilot?: boolean;
}

interface SanPedroCityMapProps {
  nodes: CityMapBarangayNode[];
  selectedId: string;
  theme: ThemeMode;
  onSelectNode: (id: string) => void;
  className?: string;
}

/**
 * Laguna de Bay lakeshore flood-watch polyline along San Pedro City east coast.
 */
const LAKESHORE_CORRIDOR: [number, number][] = [
  [14.3712, 121.0635],
  [14.3645, 121.0668],
  [14.3558, 121.0692],
  [14.3455, 121.0684],
  [14.3352, 121.0645],
];

const SAN_PEDRO_CENTER: [number, number] = [14.3515, 121.046];

export const SanPedroCityMap: React.FC<SanPedroCityMapProps> = ({
  nodes,
  selectedId,
  theme,
  onSelectNode,
  className = 'h-full w-full',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const onSelectRef = useRef(onSelectNode);
  onSelectRef.current = onSelectNode;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: SAN_PEDRO_CENTER,
      zoom: 13,
      minZoom: 12,
      maxZoom: 16,
      zoomControl: true,
      attributionControl: true,
    });
    map.attributionControl?.setPrefix(false);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    const ro = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      tileLayerRef.current = null;
    };
  }, []);

  /* Clean watermark-free OpenStreetMap tiles (matching BarangaySafeMap & PWA cache) */
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    tileLayerRef.current = L.tileLayer(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 18,
        className: theme === 'dark' ? 'san-pedro-dark-tiles' : '',
      },
    ).addTo(map);
  }, [theme]);

  /* Render San Pedro City 5-Barangay Nodes & Lakeshore Hazard Line */
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    /* Lakeshore flood-watch dashed line */
    L.polyline(LAKESHORE_CORRIDOR, {
      color: theme === 'dark' ? '#38bdf8' : '#0284c7',
      weight: 4,
      opacity: 0.72,
      dashArray: '8 8',
    }).addTo(group);

    /* City boundary soft halo */
    L.circle(SAN_PEDRO_CENTER, {
      radius: 2600,
      color: theme === 'dark' ? 'rgba(96,165,250,0.28)' : 'rgba(29,78,216,0.22)',
      weight: 1.5,
      dashArray: '5 6',
      fillColor: theme === 'dark' ? '#1e3a8a' : '#3b82f6',
      fillOpacity: theme === 'dark' ? 0.08 : 0.05,
    }).addTo(group);

    const bounds = L.latLngBounds([]);

    nodes.forEach((node) => {
      bounds.extend([node.lat, node.lng]);
      const isSelected = node.id === selectedId;
      const pct = Math.round((node.evacuees / Math.max(1, node.capacity)) * 100);

      const accent =
        node.alertLevel === 'red'
          ? '#dc2626'
          : node.alertLevel === 'orange'
            ? '#d97706'
            : node.alertLevel === 'yellow'
              ? '#ca8a04'
              : '#15803d';

      /* Coverage radius halo per barangay */
      L.circle([node.lat, node.lng], {
        radius: isSelected ? 540 : 420,
        color: accent,
        weight: isSelected ? 2.5 : 1.5,
        fillColor: accent,
        fillOpacity: isSelected ? 0.22 : 0.12,
      }).addTo(group);

      const iconHtml = `
        <div style="
          display:flex;
          flex-direction:column;
          align-items:center;
          transform:translate(-50%,-50%);
          pointer-events:auto;
        ">
          <div style="
            display:flex;
            align-items:center;
            gap:4px;
            padding:3.5px 8px;
            border-radius:999px;
            background:${isSelected ? accent : theme === 'dark' ? 'rgba(15,23,42,0.92)' : 'rgba(255,255,255,0.96)'};
            color:${isSelected ? '#ffffff' : theme === 'dark' ? '#f8fafc' : '#0f172a'};
            border:1.75px solid ${accent};
            box-shadow:0 5px 14px rgba(15,23,42,0.24);
            font-family:var(--font-display);
            font-size:10px;
            font-weight:700;
            white-space:nowrap;
          ">
            <span style="width:6px;height:6px;border-radius:999px;background:${isSelected ? '#ffffff' : accent};display:inline-block;"></span>
            <span>${node.shortName}</span>
            <span style="opacity:0.85;font-variant-numeric:tabular-nums;">${pct}%</span>
          </div>
        </div>
      `;

      const marker = L.marker([node.lat, node.lng], {
        icon: L.divIcon({
          html: iconHtml,
          className: '',
          iconSize: [0, 0],
        }),
      });

      marker.on('click', () => {
        onSelectRef.current(node.id);
      });
      marker.addTo(group);
    });

    if (bounds.isValid()) {
      map.fitBounds(bounds.pad(0.24), { animate: false, maxZoom: 13 });
    }
  }, [nodes, selectedId, theme]);

  return (
    <div className={`relative ${className}`}>
      <div ref={containerRef} className="h-full w-full" />
      <div className="pointer-events-none absolute right-3 top-3 z-[400] flex items-center gap-1.5 rounded-full border border-white/30 bg-[#0f2d4a]/88 px-3 py-1 text-[10px] font-semibold text-white backdrop-blur-md">
        <span className="h-2 w-2 rounded-full bg-[#38bdf8]" />
        <span>San Pedro City • 27 Brgys</span>
      </div>
    </div>
  );
};
