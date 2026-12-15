"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Service, Status, Zone } from "@/types";
import { fr } from "@/lib/fr";
import { copyText } from "@/lib/copy";
import { people } from "@/lib/status";
import { tileBg } from "@/lib/tiles";
import { useApp } from "./store";

export const STATUS_WORD = (svc: Service, k: Status) => fr.status[svc][k];

export const Logo = () => <Image className="logo" src="/logo.png" alt="Logo de l’application" width={44} height={44} priority />;
export const Disclaimer = () => <p className="note">{fr.disclaimer}</p>;

/* En-tête. menu=true : bouton « + Ajouter » avec menu en verre dépoli. */
export function Header({ title, menu }: { title: string; menu?: boolean }) {
  const { say } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", out); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", out); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div className="hd" ref={ref}>
      <Logo /><h1>{title}</h1>
      {menu && (
        <>
          <button type="button" className="plus glass" aria-expanded={open} aria-haspopup="menu" aria-controls="plusmenu" onClick={() => setOpen(!open)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>Ajouter
          </button>
          <div id="plusmenu" className={`menu${open ? " open" : ""}`} role="menu">
            <Link role="menuitem" href="/add" onClick={() => setOpen(false)}><b>Ajouter un quartier</b><small>Place-le sur la carte</small></Link>
            <button role="menuitem" type="button" onClick={async () => { await copyText(location.origin); say("Lien copié ✓"); setOpen(false); }}>
              <b>Copier le lien de l’app</b><small>À partager par message</small>
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/* Oui / Non : spinner → coche, rebond, secousse en cas d'erreur, raison affichée si indisponible. */
export function Votes({ z, service, row, reason }: { z: Zone | null; service: Service; row?: boolean; reason?: string }) {
  const { vote, say } = useApp();
  const [ph, setPh] = useState<{ v: boolean; k: "load" | "ok" } | null>(null);
  const [shake, setShake] = useState(false);
  const s = z?.[service];
  const label = service === "electricity" ? "Électricité" : "Eau";
  const bad = () => { setShake(true); setTimeout(() => setShake(false), 450); };
  const go = async (v: boolean) => {
    if (!z) { bad(); say(reason ?? ""); return; }
    if (s?.myVote === v) return;
    setPh({ v, k: "load" });
    const r = await vote(z, service, v);
    if (r === "ok") { setPh({ v, k: "ok" }); say(fr.thanks); setTimeout(() => setPh(null), 1000); }
    else { setPh(null); bad(); say(r === "limit" ? fr.limit : fr.error); }
  };
  return (
    <div className={`votes${row ? " stack" : ""}${shake ? " shake" : ""}`}>
      {([true, false] as const).map((v) => {
        const c = v ? s?.yesCount ?? 0 : s?.noCount ?? 0;
        const mine = ph?.v === v ? ph : null;
        return (
          <button key={String(v)} type="button" className={`vb${row ? " row" : ""}${mine?.k === "ok" ? " pop" : ""}`}
            aria-pressed={z ? s?.myVote === v : false} aria-disabled={!z}
            aria-label={`${label}${z ? ` à ${z.name}` : ""} : ${v ? fr.yes : fr.no}${z ? `, ${people(c)}` : ""}`} onClick={() => go(v)}>
            <b>{v ? fr.yes : fr.no}</b>
            {mine?.k === "load" ? <i className="spin" aria-hidden="true" /> : mine?.k === "ok" ? <i className="ck" aria-hidden="true">✓</i> : <small className="num">{z ? people(c) : "–"}</small>}
          </button>
        );
      })}
    </div>
  );
}

/* Carte « Vote rapide » en haut de l'accueil : fond = vue électricité (gauche) / eau (droite). */
export function QuickVote() {
  const { zones, mine, setMine } = useApp();
  const z = zones?.find((x) => x.id === mine) ?? null;
  const reason = "Choisis ton quartier pour voter";
  const word = (sv: Service, k: Status) => (k === "unknown" ? "Pas d’info" : fr.status[sv][k]);
  return (
    <section className="qv anim" aria-label="Vote rapide">
      <div className="qv-hero" role="img" aria-label="Vue aérienne : électricité à gauche, eau à droite" />
      <div className="qv-body gi">
        <div className="qv-head">
          <h2 className="qv-title">Vote Oui ou Non</h2>
          <label className="qsel gi">
            <span className="sr">Ton quartier</span>
            <select value={mine ?? ""} onChange={(e) => setMine(e.target.value || null)} aria-label="Ton quartier">
              <option value="">Mon quartier</option>
              {zones?.map((q) => <option key={q.id} value={q.id}>{q.name}</option>)}
            </select>
          </label>
        </div>
        {!z && <p className="why">{reason}</p>}
        <div className="qv-cols">
          {(["electricity", "water"] as const).map((sv) => {
            const k = z ? z[sv].status : "unknown";
            return (
              <div key={sv} className={`qv-col t-${k}`}>
                <h3>{sv === "electricity" ? "Électricité" : "Eau"}</h3>
                <p className="st">{word(sv, k)}</p>
                <Votes z={z} service={sv} row reason={reason} />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* Carte de quartier : fond = image de la carte du quartier, voile progressif, verre derrière Oui / Non. */
export function ZoneCard({ z, i }: { z: Zone; i: number }) {
  const e = z.electricity.status;
  return (
    <article className={`zc t-${e} anim`} style={{ "--d": i } as CSSProperties}>
      <div className="zc-img" style={tileBg(z.latitude, z.longitude)} aria-hidden="true" />
      <div className="scrim" aria-hidden="true" />
      <div className="zc-top">
        <Link className="zc-name" href={`/zones/${z.slug}`}><h3>{z.name}</h3><span>{z.city}</span></Link>
        <span className="pill gi">{STATUS_WORD("water", z.water.status)}</span>
      </div>
      <p className="big">{STATUS_WORD("electricity", e)}</p>
      <div className="gi vw"><Votes z={z} service="electricity" /></div>
    </article>
  );
}

export function Switch({ checked, onChange, disabled, label }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; label: string }) {
  return <button type="button" role="switch" className="sw" aria-checked={checked} aria-disabled={disabled} aria-label={label} onClick={() => !disabled && onChange(!checked)} />;
}

const ICONS = {
  home: <path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  map: <path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14" />,
  news: <path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M8 9h5M8 13h5" />,
  set: <><path d="M4 6h8M18 6h2M4 12h2M12 12h8M4 18h10M20 18h0" /><circle cx="15" cy="6" r="2.5" /><circle cx="9" cy="12" r="2.5" /><circle cx="17" cy="18" r="2.5" /></>,
};
const TABS = [
  { href: "/", label: "Accueil", icon: ICONS.home },
  { href: "/map", label: "Carte", icon: ICONS.map },
  { href: "/news", label: "Actualités", icon: ICONS.news },
  { href: "/settings", label: "Paramètres", icon: ICONS.set },
];

/* Navigation flottante : la surbrillance glisse et s'étire d'un onglet à l'autre (CSS :has, repli sans). */
export function BottomNav() {
  const p = usePathname();
  const [st, setSt] = useState(false);
  const active = (h: string) => (h === "/" ? p === "/" || p.startsWith("/zones") : p.startsWith(h) || (h === "/settings" && p.startsWith("/add")));
  const stretch = () => { setSt(false); requestAnimationFrame(() => { setSt(true); setTimeout(() => setSt(false), 650); }); };
  return (
    <nav className={`nav glass${st ? " st" : ""}`} aria-label="Navigation principale">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} onClick={stretch} aria-current={active(t.href) ? "page" : undefined}>
          <svg viewBox="0 0 24 24" aria-hidden="true">{t.icon}</svg>{t.label}
        </Link>
      ))}
      <span className="ind" aria-hidden="true" />
    </nav>
  );
}

export function Toast() {
  const { toast } = useApp();
  return <div className={`toast${toast ? " on" : ""}`} role="status" aria-live="polite">{toast}</div>;
}
