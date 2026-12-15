"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Header } from "@/components/ui";
import { useApp } from "@/components/store";
import { ApiError } from "@/lib/api";
import { fr } from "@/lib/fr";
import type { Zone } from "@/types";

const Picker = dynamic(() => import("@/components/Picker"), { ssr: false, loading: () => <div className="map sm" aria-busy="true" /> });
const r5 = (n: number) => Math.round(n * 1e5) / 1e5;

function AddForm() {
  const sp = useSearchParams();
  const router = useRouter();
  const { addZone, dark, say } = useApp();
  const [name, setName] = useState(sp.get("name") ?? "");
  const [city, setCity] = useState("Lomé");
  const [pos, setPos] = useState<[number, number] | null>(null);
  const [target, setTarget] = useState<[number, number] | null>(null);
  const [dups, setDups] = useState<Zone[] | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const place = (p: [number, number]) => { setPos(p); setTarget(p); setDups(null); };
  const geo = () => {
    if (!navigator.geolocation) { setMsg("Position indisponible. Touche la carte pour placer le quartier."); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => { setMsg(""); place([r5(p.coords.latitude), r5(p.coords.longitude)]); },
      () => setMsg("Position refusée. Touche la carte pour placer le quartier."),
    );
  };
  // Recherche d'un lieu (Nominatim / OpenStreetMap). Un appel par clic seulement : respecte leur politique d'usage.
  const search = async () => {
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(`${name} ${city}`)}`);
      const j: { lat: string; lon: string }[] = await r.json();
      if (j[0]) { setMsg(""); place([r5(+j[0].lat), r5(+j[0].lon)]); } else setMsg("Lieu introuvable. Touche la carte pour le placer.");
    } catch { setMsg("Recherche indisponible. Touche la carte pour placer le quartier."); }
  };
  const submit = async (force = false) => {
    if (name.trim().length < 2 || city.trim().length < 2) { say("Nom et ville requis"); return; }
    if (!pos) { say("Place le quartier sur la carte"); return; }
    setBusy(true);
    try {
      const z = await addZone({ name: name.trim(), city: city.trim(), latitude: pos[0], longitude: pos[1] }, force);
      say("Quartier ajouté");
      router.push(`/zones/${z.slug}`);
    } catch (e) {
      if (e instanceof ApiError && e.status === 409 && e.body?.items) setDups(e.body.items.map((i) => i.zone));
      else say(fr.error);
    } finally { setBusy(false); }
  };

  // Bouton grisé : on dit pourquoi.
  const reason = name.trim().length < 2 ? "Écris le nom du quartier" : !pos ? "Place le quartier sur la carte" : "";
  const [shake, setShake] = useState(false);
  const tap = () => {
    if (reason) { setShake(true); setTimeout(() => setShake(false), 450); say(reason); return; }
    submit();
  };

  return (
    <>
      <Link className="btn alt" href="/settings">‹ Retour</Link>
      <div style={{ margin: "18px 4px 16px" }}><h1>Ajouter un quartier</h1></div>
      <label className="fld">Nom du quartier<input value={name} maxLength={80} onChange={(e) => { setName(e.target.value); setDups(null); }} autoComplete="off" /></label>
      <label className="fld">Ville<input value={city} maxLength={80} onChange={(e) => setCity(e.target.value)} /></label>
      <p className="lead" style={{ margin: "6px 4px 10px" }}>Position sur la carte</p>
      <Picker value={pos} onChange={place} target={target} dark={dark} />
      <p className="mut" style={{ margin: "10px 4px 12px" }}>{pos ? `Position : ${pos[0].toFixed(5)} N · ${pos[1].toFixed(5)} E` : "Touche la carte pour placer le quartier."}</p>
      <div className="votes" style={{ marginBottom: 12 }}>
        <button type="button" className="btn alt" onClick={geo}>Ma position</button>
        <button type="button" className="btn alt" onClick={search} disabled={name.trim().length < 2}>Chercher le lieu</button>
      </div>
      {msg && <p className="mut" role="status" style={{ marginBottom: 12 }}>{msg}</p>}
      {dups && (
        <div className="warn" role="alert">
          Ce quartier existe peut-être déjà :
          {dups.map((z) => <Link key={z.id} className="btn alt" href={`/zones/${z.slug}`}>Voir {z.name}</Link>)}
          <button type="button" className="btn alt" onClick={() => submit(true)}>C’est un autre quartier</button>
        </div>
      )}
      <button type="button" className={`btn full${shake ? " shake" : ""}`} aria-disabled={!!reason || busy} onClick={tap}>Ajouter le quartier</button>
      {reason && <p className="why">{reason}</p>}
    </>
  );
}

export default function AddPage() {
  return <Suspense fallback={<div className="sk" />}><AddForm /></Suspense>;
}
