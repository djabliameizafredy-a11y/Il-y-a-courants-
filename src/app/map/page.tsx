"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { Disclaimer, Header, STATUS_WORD } from "@/components/ui";
import { useApp } from "@/components/store";
import { ago, people } from "@/lib/status";
import type { Service, Status } from "@/types";

// Leaflet n'existe que dans le navigateur : chargé à la demande, jamais côté serveur.
const MapView = dynamic(() => import("@/components/MapView"), { ssr: false, loading: () => <div className="map" aria-busy="true" /> });
const ORDER: Status[] = ["available", "unavailable", "uncertain", "unknown"];

export default function MapPage() {
  const { zones, dark } = useApp();
  const [svc, setSvc] = useState<Service>("electricity");
  const [sel, setSel] = useState<string | null>(null);
  const [base, setBase] = useState<"sat" | "plan">("sat");
  const agg = Object.fromEntries(ORDER.map((k) => [k, { n: 0, p: 0 }])) as Record<Status, { n: number; p: number }>;
  zones?.forEach((z) => { const s = z[svc]; agg[s.status].n++; agg[s.status].p += s.yesCount + s.noCount; });
  const z = zones?.find((x) => x.id === sel);
  return (
    <>
      <Header title="Carte" />
      <section className="mapcard anim">
        <div className="mp-panel">
          <div className="seg glass" role="group" aria-label="Service" style={{ margin: 0 }}>
            {(["electricity", "water"] as const).map((s) => (
              <button key={s} type="button" aria-pressed={svc === s} onClick={() => setSvc(s)}>{s === "electricity" ? "Électricité" : "Eau"}</button>
            ))}
          </div>
          <p className="mp-title">État des quartiers</p>
          <div className="stats">
            {ORDER.map((k) => (
              <div key={k} className={`stat t-${k}`}>
                <span className="lb"><i />{STATUS_WORD(svc, k)}</span>
                <b>{agg[k].n}<small> quartier{agg[k].n > 1 ? "s" : ""}</small></b>
                <small className="num">{people(agg[k].p)}</small>
              </div>
            ))}
          </div>
        </div>
        <div className="mapwrap">
          {zones ? <MapView zones={zones} service={svc} selectedId={sel} onSelect={setSel} dark={dark} base={base} /> : <div className="map" aria-busy="true" />}
          <div className="mp-base gi" role="group" aria-label="Fond de carte">
            {(["plan", "sat"] as const).map((b) => <button key={b} type="button" aria-pressed={base === b} onClick={() => setBase(b)}>{b === "sat" ? "Satellite" : "Plan"}</button>)}
          </div>
          {z ? (
            <div className="mp-cards">
              {(["electricity", "water"] as const).map((sv) => {
                const s = z[sv];
                return (
                  <div key={sv} className={`mp-card gi t-${s.status}`}>
                    <h4>{sv === "electricity" ? "Électricité" : "Eau"}</h4>
                    <p className="st">{STATUS_WORD(sv, s.status)}</p>
                    <p className="num">Oui : {people(s.yesCount)}</p>
                    <p className="num">Non : {people(s.noCount)}</p>
                    <p>{ago(s.lastReportAt)}</p>
                  </div>
                );
              })}
              <div className="mp-row">
                <Link className="mp-cta gi" href={`/zones/${z.slug}`}>Détails<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></i></Link>
                {z.latitude != null && (
                  <a className="mp-cta gi" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${z.latitude},${z.longitude}`}>Maps<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" /></svg></i></a>
                )}
              </div>
            </div>
          ) : <p className="mp-hint gi">Touche un quartier</p>}
        </div>
      </section>
      <Disclaimer />
    </>
  );
}
