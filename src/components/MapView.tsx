"use client";
import L from "leaflet";
import { useEffect, useMemo, useRef } from "react";
import { Circle, MapContainer, Marker, useMap } from "react-leaflet";
import type { Service, Zone } from "@/types";
import { CENTER, Locate, Tiles, type Base } from "./map-shared";

const SYM = { available: "✓", unavailable: "✕", uncertain: "?", unknown: "–" } as const;
const COLOR = { available: "#1f9d5c", unavailable: "#d9483e", uncertain: "#d98a1a", unknown: "#6b7385" } as const;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const icon = (z: Zone, svc: Service, on: boolean) => {
  const k = z[svc].status;
  return L.divIcon({ className: "mkl", iconSize: [0, 0], html: `<span class="mk-in t-${k} s-${k}${on ? " on" : ""}">${SYM[k]} ${esc(z.name)}</span>` });
};

function Fit({ pts }: { pts: [number, number][] }) {
  const map = useMap();
  const done = useRef(false);
  useEffect(() => {
    if (done.current || pts.length < 2) return;
    done.current = true;
    map.fitBounds(L.latLngBounds(pts).pad(0.25));
  }, [pts, map]);
  return null;
}

type Props = { zones: Zone[]; service: Service; selectedId: string | null; onSelect: (id: string) => void; dark: boolean; base: Base };

export default function MapView({ zones, service, selectedId, onSelect, dark, base }: Props) {
  const placed = useMemo(() => zones.filter((z) => z.latitude != null && z.longitude != null), [zones]);
  const pts = useMemo(() => placed.map((z) => [z.latitude!, z.longitude!] as [number, number]), [placed]);
  return (
    <MapContainer center={CENTER} zoom={12} className="map" scrollWheelZoom={false} aria-label="Carte des quartiers">
      <Tiles dark={dark} base={base} />
      <Fit pts={pts} />
      {/* Zone d'influence ~450 m (les vrais contours de quartier viennent plus tard) */}
      {placed.map((z) => (
        <Circle key={`c-${z.id}-${service}-${z[service].status}`} center={[z.latitude!, z.longitude!]} radius={450}
          pathOptions={{ color: "#fff", weight: 2, dashArray: "4 6", fillColor: COLOR[z[service].status], fillOpacity: 0.28 }} />
      ))}
      {placed.map((z) => (
        <Marker
          key={`${z.id}-${service}-${z[service].status}-${selectedId === z.id}`}
          position={[z.latitude!, z.longitude!]}
          icon={icon(z, service, selectedId === z.id)}
          title={z.name}
          keyboard
          eventHandlers={{ click: () => onSelect(z.id) }}
        />
      ))}
      <Locate />
    </MapContainer>
  );
}
