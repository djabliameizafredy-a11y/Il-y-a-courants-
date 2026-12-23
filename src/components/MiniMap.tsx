"use client";
import L from "leaflet";
import { MapContainer, Polygon } from "react-leaflet";
import type { Status } from "@/types";
import { Tiles } from "./map-shared";

const COLOR = { available: "#1f9d5c", unavailable: "#d9483e", uncertain: "#d98a1a", unknown: "#6b7385" } as const;

// Aperçu d'un quartier : vraie carte, contour calculé, sans déplacement (on reste dans l'app).
export default function MiniMap({ ring, status, dark }: { ring: [number, number][]; status: Status; dark: boolean }) {
  return (
    <MapContainer bounds={L.latLngBounds(ring).pad(0.25)} className="pv-map" zoomControl={false} dragging={false} scrollWheelZoom={false}
      touchZoom={false} doubleClickZoom={false} boxZoom={false} keyboard={false} aria-label="Aperçu de la zone du quartier">
      <Tiles dark={dark} base="plan" />
      <Polygon positions={ring} pathOptions={{ color: "#fff", weight: 3, fillColor: COLOR[status], fillOpacity: 0.34 }} />
    </MapContainer>
  );
}
