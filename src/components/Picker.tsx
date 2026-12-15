"use client";
import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, useMap, useMapEvents } from "react-leaflet";
import { CENTER, Locate, Tiles, r5 } from "./map-shared";

const pinIcon = L.divIcon({ className: "pinl", iconSize: [26, 26], iconAnchor: [13, 13], html: '<span class="pin"></span>' });

function Clicks({ onChange }: { onChange: (p: [number, number]) => void }) {
  useMapEvents({ click: (e) => onChange([r5(e.latlng.lat), r5(e.latlng.lng)]) });
  return null;
}
function Fly({ target }: { target: [number, number] | null }) {
  const map = useMap();
  useEffect(() => { if (target) map.flyTo(target, 16); }, [target, map]);
  return null;
}

type Props = { value: [number, number] | null; onChange: (p: [number, number]) => void; target: [number, number] | null; dark: boolean };

// Sélecteur de position : toucher la carte ou déplacer le repère.
export default function Picker({ value, onChange, target, dark }: Props) {
  return (
    <MapContainer center={value ?? CENTER} zoom={13} className="map sm" scrollWheelZoom={false} aria-label="Carte pour placer le quartier">
      <Tiles dark={dark} />
      <Clicks onChange={onChange} />
      <Fly target={target} />
      {value && (
        <Marker position={value} draggable icon={pinIcon}
          eventHandlers={{ dragend: (e) => { const p = (e.target as L.Marker).getLatLng(); onChange([r5(p.lat), r5(p.lng)]); } }} />
      )}
      <Locate />
    </MapContainer>
  );
}
