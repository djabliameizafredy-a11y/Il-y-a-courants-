"use client";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo, useRef, useState } from "react";
import { TileLayer, useMap } from "react-leaflet";
import { tileChain, type Base } from "@/lib/map-config";
import { useApp } from "./store";

export type { Base };
export const CENTER = (process.env.NEXT_PUBLIC_MAP_CENTER ?? "6.1725,1.2314").split(",").map(Number) as [number, number];
export const r5 = (n: number) => Math.round(n * 1e5) / 1e5;

/* Fond de carte avec bascule automatique : 4 tuiles en échec sans aucune réussie => fournisseur suivant. */
export function Tiles({ dark, base = "plan" }: { dark: boolean; base?: Base }) {
  const { mapKey } = useApp();
  const map = useMap();
  const chain = useMemo(() => tileChain(base, dark, mapKey), [base, dark, mapKey]);
  const [i, setI] = useState(0);
  const [fail, setFail] = useState(false);
  const errs = useRef(0);
  const ok = useRef(0);
  useEffect(() => { setI(0); setFail(false); errs.current = 0; ok.current = 0; }, [chain]);
  const p = chain[Math.min(i, chain.length - 1)];
  useEffect(() => { const c = map.getContainer(); c.classList.toggle("inv", !!p.inv); return () => c.classList.remove("inv"); }, [p.inv, map]);
  return (
    <>
      <TileLayer
        key={p.id} url={p.url} attribution={p.attr} maxZoom={19} subdomains="abc"
        eventHandlers={{
          tileload: () => { ok.current++; setFail(false); },
          tileerror: () => {
            if (++errs.current === 4 && !ok.current) {
              if (i < chain.length - 1) { errs.current = 0; setI(i + 1); } else setFail(true);
            }
          },
        }}
      />
      {fail && <div className="mp-err gi" role="alert">Fond de carte indisponible. Vérifie ta connexion Internet.</div>}
    </>
  );
}

// Bouton « Ma position » : demandé uniquement sur action de l'utilisateur, jamais conservé.
export function Locate() {
  const map = useMap();
  const ref = useRef<HTMLDivElement>(null);
  const { say } = useApp();
  useEffect(() => { if (ref.current) L.DomEvent.disableClickPropagation(ref.current); }, []);
  const go = () => {
    if (!navigator.geolocation) { say("Position indisponible"); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => map.flyTo([p.coords.latitude, p.coords.longitude], 15),
      () => say("Position refusée"),
    );
  };
  return (
    <div className="mapctl" ref={ref}>
      <button type="button" className="gi round" aria-label="Ma position" onClick={go}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 17-7-4-7 4z" /></svg>
      </button>
    </div>
  );
}
