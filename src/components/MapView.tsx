"use client";
import L from "leaflet";
import { useEffect, useMemo, useRef } from "react";
import { MapContainer, Marker, Polygon, useMap } from "react-leaflet";
import type { Service, Zone } from "@/types";
import type { Shape } from "@/lib/geo";
import { CENTER, Locate, Tiles, type Base } from "./map-shared";

const SYM = { available: "✓", unavailable: "✕", uncertain: "?", unknown: "–" } as const;
const COLOR = { available: "#1f9d5c", unavailable: "#d9483e", uncertain: "#d98a1a", unknown: "#6b7385" } as const;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const icon = (z: Zone, svc: Service, on: boolean) => {
  const k = z[svc].status;
  return L.divIcon({ className: "mkl", iconSize: [0, 0], html: `<span class="mk-in t-${k} s-${k}${on ? " on" : ""}">${SYM[k]} <span class="nm">${esc(z.name)}</span></span>` });
};

// Cadre la carte sur les contours de la ville affichée.
function Fit({ pts }: { pts: [number, number][] }) {
  const map = useMap();
  const done = useRef(false);
  useEffect(() => {
    if (done.current || pts.length < 2) return;
    done.current = true;
    map.fitBounds(L.latLngBounds(pts).pad(0.08));
  }, [pts, map]);
  return null;
}
// Après agrandir / réduire, Leaflet doit recalculer la taille.
function Resize({ full }: { full: boolean }) {
  const map = useMap();
  useEffect(() => { const t = setTimeout(() => map.invalidateSize(), 90); return () => clearTimeout(t); }, [full, map]);
  return null;
}

type Props = { zones: Zone[]; shapes: Map<string, Shape>; service: Service; selectedId: string | null; onSelect: (id: string) => void; dark: boolean; base: Base; full: boolean };

export default function MapView({ zones, shapes, service, selectedId, onSelect, dark, base, full }: Props) {
  const placed = useMemo(() => zones.filter((z) => z.latitude != null && z.longitude != null), [zones]);
  const pts = useMemo(() => placed.flatMap((z) => shapes.get(z.id)?.ring ?? [[z.latitude!, z.longitude!] as [number, number]]), [placed, shapes]);
  return (
    <MapContainer center={CENTER} zoom={12} className="map" scrollWheelZoom={false} aria-label="Carte des quartiers">
      <Tiles dark={dark} base={base} />
      <Fit pts={pts} />
      <Resize full={full} />
      {/* Contour de chaque quartier (calculé), coloré selon l'état du service choisi */}
      {placed.map((z) => {
        const sh = shapes.get(z.id);
        if (!sh) return null;
        const on = selectedId === z.id;
        return (
          <Polygon key={`p-${z.id}-${service}-${z[service].status}-${on}`} positions={sh.ring}
            pathOptions={{ color: "#fff", weight: on ? 3.5 : 1.6, dashArray: on ? undefined : "5 6", fillColor: COLOR[z[service].status], fillOpacity: on ? 0.42 : 0.26 }}
            eventHandlers={{ click: () => onSelect(z.id) }} />
        );
      })}
      {placed.map((z) => (
        <Marker key={`${z.id}-${service}-${z[service].status}-${selectedId === z.id}`} position={[z.latitude!, z.longitude!]}
          icon={icon(z, service, selectedId === z.id)} zIndexOffset={selectedId === z.id ? 1000 : 0} title={z.name} keyboard eventHandlers={{ click: () => onSelect(z.id) }} />
      ))}
      <Locate />
    </MapContainer>
  );
}
