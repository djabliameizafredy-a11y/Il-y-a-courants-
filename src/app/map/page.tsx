"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Disclaimer, Header, STATUS_WORD } from "@/components/ui";
import { useApp } from "@/components/store";
import { fmtArea, fmtKm } from "@/lib/geo";
import { ago, people } from "@/lib/status";
import type { Service, Status } from "@/types";

// Leaflet n'existe que dans le navigateur : chargé à la demande, jamais côté serveur.
const MapView = dynamic(() => import("@/components/MapView"), { ssr: false, loading: () => <div className="map" aria-busy="true" /> });
const ORDER: Status[] = ["available", "unavailable", "uncertain", "unknown"];
const EXPAND = "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5";
const COMPRESS = "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5";

export default function MapPage() {
  const { zones, dark, mapSel, setMapSel, shapes, mine } = useApp();
  const [svc, setSvc] = useState<Service>("electricity");
  const [sel, setSel] = useState<string | null>(mapSel);
  const [base, setBase] = useState<"sat" | "plan">("sat");
  const [full, setFull] = useState(false);
  const [city, setCity] = useState("Lomé");
  const cities = useMemo(() => [...new Set(zones?.map((z) => z.city))], [zones]);
  useEffect(() => { if (mapSel) setMapSel(null); }, [mapSel, setMapSel]);
  useEffect(() => { const c = zones?.find((z) => z.id === mine)?.city; if (c) setCity(c); }, [mine]); // eslint-disable-line react-hooks/exhaustive-deps

  // Agrandir : la carte prend toute la page. Échap ou « Réduire » : retour à la taille normale.
  useEffect(() => {
    const h = document.documentElement;
    h.classList.toggle("mapfull", full);
    const k = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    document.addEventListener("keydown", k);
    return () => { h.classList.remove("mapfull"); document.removeEventListener("keydown", k); };
  }, [full]);

  const shown = zones?.filter((z) => !city || z.city === city);
  const agg = Object.fromEntries(ORDER.map((k) => [k, { n: 0, p: 0 }])) as Record<Status, { n: number; p: number }>;
  shown?.forEach((z) => { const s = z[svc]; agg[s.status].n++; agg[s.status].p += s.yesCount + s.noCount; });
  const z = shown?.find((x) => x.id === sel);
  const sh = z ? shapes.get(z.id) : undefined;
  const svcSeg = (cls: string, label: string) => (
    <div className={cls} role="group" aria-label={label}>
      {(["electricity", "water"] as const).map((s) => (
        <button key={s} type="button" aria-pressed={svc === s} onClick={() => setSvc(s)}>{s === "electricity" ? "Électricité" : "Eau"}</button>
      ))}
    </div>
  );
  return (
    <>
      <Header title="Carte" />
      <section className={`mapcard anim${full ? " hasfull" : ""}`}>
        <div className="mp-panel">
          {svcSeg("seg glass", "Service")}
          <label className="fld" style={{ margin: "14px 0 0" }}>Ville
            <span className="qsel" style={{ maxWidth: "none" }}>
              <select value={city} onChange={(e) => { setCity(e.target.value); setSel(null); }} aria-label="Ville affichée" style={{ width: "100%" }}>
                <option value="">Toutes les villes</option>
                {cities.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </span>
          </label>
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
        <div className={`mapwrap${full ? " full" : ""}${(shown?.length ?? 0) > 8 ? " crowd" : ""}`}>
          {shown ? <MapView key={city || "all"} zones={shown} shapes={shapes} service={svc} selectedId={sel} onSelect={setSel} dark={dark} base={base} full={full} /> : <div className="map" aria-busy="true" />}
          <div className="mp-base gi" role="group" aria-label="Fond de carte">
            {(["plan", "sat"] as const).map((b) => <button key={b} type="button" aria-pressed={base === b} onClick={() => setBase(b)}>{b === "sat" ? "Satellite" : "Plan"}</button>)}
          </div>
          {svcSeg("mp-svc gi", "Service")}
          <button type="button" className="mp-full gi" aria-pressed={full} onClick={() => setFull(!full)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={full ? COMPRESS : EXPAND} /></svg>{full ? "Réduire" : "Agrandir"}
          </button>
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
              {sh && <p className="mp-shape gi num">{z.name} · périmètre {fmtKm(sh.perimeterM)} · superficie {fmtArea(sh.areaM2)} (estimés)</p>}
              <Link className="mp-cta gi" href={`/zones/${z.slug}`}>Voir {z.name}<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></i></Link>
            </div>
          ) : <p className="mp-hint gi">Touche un quartier</p>}
        </div>
      </section>
      <Disclaimer />
    </>
  );
}
