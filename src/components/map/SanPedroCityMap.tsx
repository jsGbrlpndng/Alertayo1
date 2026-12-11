import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { AlertLevel, ThemeMode } from '../../types/domain';
import { SAN_PEDRO_CITY_OUTLINES } from '../../data/barangays/cityOutlines';

export interface CityMapBarangayNode {
  id: string;
  name: string;
  shortName: string;
  corridor: string;
  lat: number;
  lng: number;
  /** Fallback outline ([lat, lng] ring) when the city outline set has none. */
  boundary?: [number, number][];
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

const SAN_PEDRO_CENTER: [number, number] = [14.348, 121.05];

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
  const fittedRef = useRef(false);
  const onSelectRef = useRef(onSelectNode);
  onSelectRef.current = onSelectNode;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: SAN_PEDRO_CENTER,
      zoom: 13,
      minZoom: 12,
      zoomSnap: 0.25,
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
      fittedRef.current = false;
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

  /* Render all barangay outlines + lakeshore watch line */
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const dark = theme === 'dark';

    /* Lakeshore flood-watch dashed line */
    L.polyline(LAKESHORE_CORRIDOR, {
      color: dark ? '#38bdf8' : '#0284c7',
      weight: 4,
      opacity: 0.72,
      dashArray: '8 8',
      interactive: false,
    }).addTo(group);

    const bounds = L.latLngBounds([]);
    const accentOf = (lvl: CityMapBarangayNode['alertLevel']) =>
      lvl === 'red' ? '#dc2626' : lvl === 'orange' ? '#d97706' : lvl === 'yellow' ? '#ca8a04' : '#15803d';

    /* Areas first (selected drawn last so its outline sits on top). */
    const ordered = [...nodes].sort((x, y) => Number(x.id === selectedId) - Number(y.id === selectedId));
    ordered.forEach((node) => {
      const isSelected = node.id === selectedId;
      const accent = accentOf(node.alertLevel);
      const pct = Math.round((node.evacuees / Math.max(1, node.capacity)) * 100);
      const style: L.PathOptions = {
        color: isSelected ? (dark ? '#f8fafc' : '#0f172a') : accent,
        weight: isSelected ? 3 : 1.25,
        fillColor: accent,
        fillOpacity: isSelected ? 0.42 : node.alertLevel === 'red' || node.alertLevel === 'orange' ? 0.3 : 0.18,
      };
      /* Every part of the barangay's outline (some have more than one area). */
      const parts =
        SAN_PEDRO_CITY_OUTLINES[node.id] ?? (node.boundary && node.boundary.length > 2 ? [node.boundary] : []);
      const area =
        parts.length > 0
          ? L.polygon(
              parts.map((ring) => [ring]),
              style,
            )
          : L.circle([node.lat, node.lng], { ...style, radius: 330 });
      area.bindTooltip(
        `<strong>${node.shortName}</strong> · ${node.alertLevel === 'normal' ? 'Normal' : node.alertLevel.toUpperCase()}<br/>${node.evacuees} / ${node.capacity} evacuees (${pct}%)`,
        { sticky: true, direction: 'top', opacity: 0.95 },
      );
      area.on('click', () => onSelectRef.current(node.id));
      area.on('mouseover', () => area.setStyle({ fillOpacity: Math.min(0.55, (style.fillOpacity ?? 0.2) + 0.14) }));
      area.on('mouseout', () => area.setStyle({ fillOpacity: style.fillOpacity }));
      area.addTo(group);
      if (parts.length > 0) parts.forEach((ring) => ring.forEach((pt) => bounds.extend(pt)));
      else bounds.extend([node.lat, node.lng]);
    });

    if (!fittedRef.current && bounds.isValid()) {
      map.fitBounds(bounds.pad(0.04), { animate: false, maxZoom: 14 });
      fittedRef.current = true;
    }

    /*
     * Name pills: selected, primary, then Red/Orange by evacuees. A pill that would
     * overlap one already placed is skipped (its area still has a hover tooltip).
     * Laid out again after every zoom.
     */
    const labels = L.layerGroup().addTo(group);
    const RANK: Record<string, number> = { red: 0, orange: 1, yellow: 2, info: 3, normal: 4 };
    const candidates = nodes
      .filter((n) => n.id === selectedId || n.isLivePilot || n.alertLevel === 'red' || n.alertLevel === 'orange')
      .sort(
        (x, y) =>
          Number(y.id === selectedId) - Number(x.id === selectedId) ||
          Number(Boolean(y.isLivePilot)) - Number(Boolean(x.isLivePilot)) ||
          RANK[x.alertLevel] - RANK[y.alertLevel] ||
          y.evacuees - x.evacuees,
      );

    const drawLabels = () => {
      labels.clearLayers();
      const placed: { x0: number; y0: number; x1: number; y1: number }[] = [];
      candidates.forEach((node) => {
        const isSelected = node.id === selectedId;
        const pct = Math.round((node.evacuees / Math.max(1, node.capacity)) * 100);
        const w = (node.shortName.length + String(pct).length + 1) * (isSelected ? 6.6 : 5.8) + 26;
        const h = isSelected ? 22 : 18;
        const pt = map.latLngToContainerPoint([node.lat, node.lng]);
        const box = { x0: pt.x - w / 2 - 2, y0: pt.y - h / 2 - 2, x1: pt.x + w / 2 + 2, y1: pt.y + h / 2 + 2 };
        const hits = placed.some((o) => box.x0 < o.x1 && box.x1 > o.x0 && box.y0 < o.y1 && box.y1 > o.y0);
        if (hits && !isSelected) return;
        placed.push(box);

        const accent = accentOf(node.alertLevel);
        const iconHtml = `
          <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);pointer-events:auto;">
            <div style="
              display:flex;align-items:center;gap:4px;
              padding:${isSelected ? '4px 9px' : '2.5px 7px'};
              border-radius:999px;
              background:${isSelected ? accent : dark ? 'rgba(15,23,42,0.92)' : 'rgba(255,255,255,0.96)'};
              color:${isSelected ? '#ffffff' : dark ? '#f8fafc' : '#0f172a'};
              border:1.5px solid ${accent};
              box-shadow:0 4px 12px rgba(15,23,42,0.22);
              font-family:var(--font-display);
              font-size:${isSelected ? 11 : 9.5}px;font-weight:700;white-space:nowrap;
            ">
              <span style="width:6px;height:6px;border-radius:999px;background:${isSelected ? '#ffffff' : accent};display:inline-block;"></span>
              <span>${node.shortName}</span>
              <span style="opacity:0.85;font-variant-numeric:tabular-nums;">${pct}%</span>
            </div>
          </div>
        `;
        const marker = L.marker([node.lat, node.lng], {
          icon: L.divIcon({ html: iconHtml, className: '', iconSize: [0, 0] }),
          zIndexOffset: isSelected ? 1000 : node.isLivePilot ? 500 : 0,
        });
        marker.on('click', () => onSelectRef.current(node.id));
        marker.addTo(labels);
      });
    };
    drawLabels();
    map.on('zoomend', drawLabels);
    return () => {
      map.off('zoomend', drawLabels);
    };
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
