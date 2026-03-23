"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { LocationRecord, Device } from "@/lib/api";
import { timeAgo } from "@/lib/format";

const COLOR_PRIMARY = "#009767";
const COLOR_OVERLAY = "#f59e0b";

interface MapViewProps {
  devices: Device[];
  locations: Map<string, LocationRecord>;
  trails?: Map<string, LocationRecord[]>;
  queryOverlay?: LocationRecord[] | null;
}

export function MapView({ devices, locations, trails, queryOverlay }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const trailGroupRef = useRef<L.LayerGroup | null>(null);
  const queryGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, { zoomControl: false })
      .setView([40.4237, -86.9212], 15);

    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>',
      maxZoom: 19,
    }).addTo(map);

    L.control.zoom({ position: "bottomleft" }).addTo(map);

    trailGroupRef.current = L.layerGroup().addTo(map);
    queryGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => { map.remove(); mapRef.current = null; };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const activeIds = new Set<string>();
    for (const device of devices) {
      const loc = locations.get(device.id);
      if (!loc) continue;

      activeIds.add(device.id);
      const pos: L.LatLngExpression = [loc.latitude, loc.longitude];
      const label = device.name ?? device.id.slice(0, 8);

      const existing = markersRef.current.get(device.id);
      if (existing) {
        existing.setLatLng(pos);
        existing.setPopupContent(popupHtml(label, loc));
      } else {
        const marker = L.marker(pos, {
          icon: L.divIcon({
            className: "",
            html: `<div style="position:relative;width:14px;height:14px">
              <div class="findme-pulse" style="color:${COLOR_PRIMARY}"></div>
              <div style="position:absolute;inset:0;background:${COLOR_PRIMARY};border:2.5px solid rgba(255,255,255,0.9);border-radius:50%;box-shadow:0 2px 8px rgba(0,0,0,0.4)"></div>
            </div>`,
            iconSize: [14, 14],
            iconAnchor: [7, 7],
          }),
          zIndexOffset: 1000,
        }).addTo(map).bindPopup(popupHtml(label, loc));
        markersRef.current.set(device.id, marker);
      }
    }

    for (const [id, marker] of markersRef.current) {
      if (!activeIds.has(id)) { marker.remove(); markersRef.current.delete(id); }
    }

    const allPoints: L.LatLng[] = [...markersRef.current.values()].map((m) => m.getLatLng());
    if (trails) {
      for (const trail of trails.values()) {
        for (const pt of trail) allPoints.push(L.latLng(pt.latitude, pt.longitude));
      }
    }
    if (allPoints.length > 0) {
      map.fitBounds(L.latLngBounds(allPoints), { padding: [40, 40], maxZoom: 16 });
    }
  }, [devices, locations, trails]);

  useEffect(() => {
    const group = trailGroupRef.current;
    if (!group) return;
    group.clearLayers();
    if (!trails) return;

    for (const [, points] of trails) {
      if (points.length < 2) continue;
      const coords = points.map((p) => [p.latitude, p.longitude] as L.LatLngTuple);
      L.polyline(coords, { color: COLOR_PRIMARY, weight: 2.5, opacity: 0.35 }).addTo(group);
      for (const pt of points) {
        L.circleMarker([pt.latitude, pt.longitude], {
          radius: 2.5, color: COLOR_PRIMARY, fillColor: COLOR_PRIMARY, fillOpacity: 0.4, weight: 0,
        }).bindPopup(popupHtml(null, pt)).addTo(group);
      }
    }
  }, [trails]);

  useEffect(() => {
    const group = queryGroupRef.current;
    if (!group) return;
    group.clearLayers();
    if (!queryOverlay?.length) return;

    const coords = queryOverlay.map((p) => [p.latitude, p.longitude] as L.LatLngTuple);
    if (coords.length > 1) {
      L.polyline(coords, { color: COLOR_OVERLAY, weight: 2.5, opacity: 0.5, dashArray: "6 4" }).addTo(group);
    }
    for (const pt of queryOverlay) {
      L.circleMarker([pt.latitude, pt.longitude], {
        radius: 4, color: COLOR_OVERLAY, fillColor: COLOR_OVERLAY, fillOpacity: 0.6, weight: 1.5,
      }).bindPopup(popupHtml(null, pt)).addTo(group);
    }
    if (coords.length > 0) {
      mapRef.current?.fitBounds(L.latLngBounds(coords), { padding: [40, 40], maxZoom: 16 });
    }
  }, [queryOverlay]);

  return <div ref={containerRef} className="isolate h-full w-full" />;
}

function popupHtml(name: string | null, loc: LocationRecord): string {
  const motion = loc.motion_state ?? "unknown";
  const speed = loc.speed != null ? ` &middot; ${loc.speed.toFixed(1)} m/s` : "";
  const heading = name ? `<strong>${name}</strong><br/>` : "";
  return `<div>${heading}<span class="popup-meta">${motion}${speed} &middot; ${timeAgo(loc.timestamp)}</span></div>`;
}
