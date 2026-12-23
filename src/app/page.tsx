"use client";
import Link from "next/link";
import { useState } from "react";
import { Disclaimer, Header, VoteCards, ZoneCard } from "@/components/ui";
import { useApp } from "@/components/store";
import { fr } from "@/lib/fr";
import { norm } from "@/lib/status";

export default function Home() {
  const { zones, error, refresh } = useApp();
  const [q, setQ] = useState("");
  const nq = norm(q);
  const list = zones?.filter((z) => norm(`${z.name} ${z.city}`).includes(nq));
  return (
    <>
      <Header title="Y A COURANT ?" menu />
      <label className="search glass">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cherche ton quartier" aria-label="Chercher un quartier" autoComplete="off" />
      </label>
      <VoteCards />
      <p className="lead">Les quartiers</p>
      {error && zones && <div className="warn" role="status">Connexion perdue. Dernières données connues.</div>}
      {!zones && !error && <div className="grid"><div className="sk" /><div className="sk" /></div>}
      {!zones && error && (
        <div className="empty glass"><p>Impossible de charger les quartiers</p><button className="btn" onClick={refresh}>Réessayer</button></div>
      )}
      {list && list.length > 0 && <div className="grid">{list.map((z, i) => <ZoneCard key={z.id} z={z} i={i} />)}</div>}
      {list && list.length === 0 && (
        <div className="empty glass">
          <p>{fr.notListed}</p>
          <Link className="btn" href={`/add?name=${encodeURIComponent(q)}`}>Ajouter ce quartier</Link>
        </div>
      )}
      <Disclaimer />
    </>
  );
}
