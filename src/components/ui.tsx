"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Service, Status, Zone } from "@/types";
import { fr } from "@/lib/fr";
import { copyText } from "@/lib/copy";
import { ago, people } from "@/lib/status";
import dynamic from "next/dynamic";
import { fmtArea, fmtKm } from "@/lib/geo";
import { tileBg } from "@/lib/tiles";
import { useApp } from "./store";

const MiniMap = dynamic(() => import("./MiniMap"), { ssr: false, loading: () => <div className="pv-map" aria-busy="true" /> });

export const STATUS_WORD = (svc: Service, k: Status) => fr.status[svc][k];

export const Logo = () => <Image className="logo" src="/logo-square.png" alt="Logo de l’application" width={46} height={46} priority />;
export const Disclaimer = () => <p className="note">{fr.disclaimer}</p>;

/* En-tête. menu=true : bouton « + Ajouter » avec menu en verre dépoli. */
export function Header({ title, menu, items, plus = "Ajouter" }: { title: string; menu?: boolean; items?: { label: string; sub: string; go: () => void }[]; plus?: string }) {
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
      {(menu || items) && (
        <>
          <button type="button" className="plus glass" aria-expanded={open} aria-haspopup="menu" aria-controls="plusmenu" onClick={() => setOpen(!open)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>{plus}
          </button>
          <div id="plusmenu" className={`menu${open ? " open" : ""}`} role="menu">
            {items ? items.map((it) => (
              <button key={it.label} role="menuitem" type="button" onClick={() => { setOpen(false); it.go(); }}><b>{it.label}</b><small>{it.sub}</small></button>
            )) : (
              <>
                <Link role="menuitem" href="/add" onClick={() => setOpen(false)}><b>Ajouter un quartier</b><small>Place-le sur la carte</small></Link>
                <button role="menuitem" type="button" onClick={async () => { await copyText(location.origin); say("Lien copié ✓"); setOpen(false); }}>
                  <b>Copier le lien de l’app</b><small>À partager par message</small>
                </button>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/* Oui / Non : spinner → coche, rebond, secousse en cas d'erreur, raison affichée si indisponible. */
export function Votes({ z, service, size, reason }: { z: Zone | null; service: Service; size?: "tall" | "compact"; reason?: string }) {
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
    <div className={`votes${size === "compact" ? " cw" : ""}${shake ? " shake" : ""}`}>
      {([true, false] as const).map((v) => {
        const c = v ? s?.yesCount ?? 0 : s?.noCount ?? 0;
        const mine = ph?.v === v ? ph : null;
        return (
          <button key={String(v)} type="button" className={`vb${size === "tall" ? " tall" : ""}${mine?.k === "ok" ? " pop" : ""}`}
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

/* Accueil : le vote pour le courant est mis en valeur ; le vote pour l'eau est une carte à part. */
export function VoteCards() {
  const { zones, mine, setMine, openPreview, say } = useApp();
  const z = zones?.find((x) => x.id === mine) ?? null;
  const reason = "Choisis ton quartier pour voter";
  const e = z ? z.electricity.status : "unknown";
  const w = z ? z.water.status : "unknown";
  const word = (sv: Service, k: Status) => (k === "unknown" ? "Pas d’info" : fr.status[sv][k]);
  const [shake, setShake] = useState(false);
  const see = () => {
    if (!z) { setShake(true); setTimeout(() => setShake(false), 450); say(reason); return; }
    openPreview(z.id);
  };
  return (
    <>
      <section className="qv anim" aria-label="Vote : électricité et eau">
      <div className="qv-hero" role="img" aria-label="Vue aérienne : électricité à gauche, eau à droite" />
      <div className="qv-body">
      <div className={`qv-pane hero gi t-${e}`} aria-label="Vote pour le courant">
        <div className="vc-top">
          <span className="kick">Électricité</span>
          <div className={`vc-pick${shake ? " shake" : ""}`}>
            <label className="qsel">
              <span className="sr">Ton quartier</span>
              <select value={mine ?? ""} onChange={(ev) => setMine(ev.target.value || null)} aria-label="Ton quartier">
                <option value="">Mon quartier</option>
                {[...new Set(zones?.map((q) => q.city))].map((c) => (
                  <optgroup key={c} label={c}>{zones?.filter((q) => q.city === c).map((q) => <option key={q.id} value={q.id}>{q.name}</option>)}</optgroup>
                ))}
              </select>
            </label>
            <button type="button" className="btn alt sm" aria-disabled={!z} onClick={see}>Voir</button>
          </div>
        </div>
        <p className="vc-q">{fr.askElec}</p>
        <p className={`big xl s-${e}`}>{word("electricity", e)}</p>
        {z ? <p className="mut" style={{ margin: "-2px 0 14px", fontSize: 12 }}>Dernier signalement : {ago(z.electricity.lastReportAt)}</p> : <p className="why left">{reason}</p>}
        <Votes z={z} service="electricity" size="tall" reason={reason} />
      </div>
      <div className={`qv-pane water gi t-${w}`} aria-label="Vote pour l’eau">
        <div>
          <span className="kick">Eau{z ? ` · ${z.name}` : ""}</span>
          <p className={`wst s-${w}`}>{word("water", w)}</p>
        </div>
        <Votes z={z} service="water" size="compact" reason={reason} />
      </div>
      </div>
    </section>
    </>
  );
}

/* « Voir » : aperçu de la zone choisie sur la carte + ses stats. */
export function ZonePreview() {
  const { zones, previewId, openPreview, shapes, dark } = useApp();
  const z = zones?.find((x) => x.id === previewId);
  const sh = z ? shapes.get(z.id) : undefined;
  useEffect(() => {
    if (!z) return;
    const k = (ev: KeyboardEvent) => ev.key === "Escape" && openPreview(null);
    document.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [z, openPreview]);
  if (!z) return null;
  const close = () => openPreview(null);
  const stat = (sv: Service, t: string) => {
    const s = z[sv];
    return (
      <div className={`stat t-${s.status}`}>
        <span className="lb"><i />{t}</span>
        <b className={`s-${s.status}`} style={{ fontSize: 16 }}>{STATUS_WORD(sv, s.status)}</b>
        <small className="num">Oui : {people(s.yesCount)}</small>
        <small className="num">Non : {people(s.noCount)}</small>
        <small>{ago(s.lastReportAt)}</small>
      </div>
    );
  };
  return (
    <div className="modal" onClick={close}>
      <div className="modal-card" role="dialog" aria-modal="true" aria-label={`Aperçu de ${z.name}`} onClick={(ev) => ev.stopPropagation()}>
        <div className="pv-head">
          <div><h2>{z.name}</h2><p className="mut">{z.city}</p></div>
          <button type="button" className="btn alt" onClick={close}>Fermer</button>
        </div>
        {sh ? <MiniMap ring={sh.ring} status={z.electricity.status} dark={dark} /> : <div className="pv-map" />}
        {sh && <p className="mut" style={{ margin: "10px 2px 0", fontSize: 12 }}>Zone estimée · périmètre {fmtKm(sh.perimeterM)} · superficie {fmtArea(sh.areaM2)}</p>}
        <div className="stats" style={{ margin: "14px 0" }}>{stat("electricity", "Électricité")}{stat("water", "Eau")}</div>
        <div>
          <Link className="btn full" href={`/zones/${z.slug}`} onClick={close}>Ouvrir la fiche</Link>
        </div>
      </div>
    </div>
  );
}

/* Carte de quartier : fond = image de la carte du quartier, voile progressif, verre derrière Oui / Non. */
export function ZoneCard({ z, i }: { z: Zone; i: number }) {
  const e = z.electricity.status;
  return (
    <article className={`zc t-${e} anim`} style={{ "--d": i } as CSSProperties}>
      <div className="zc-top">
        <Link className="zc-name" href={`/zones/${z.slug}`}><h3>{z.name}</h3><span>{z.city}</span></Link>
        <span className="pill glass">{STATUS_WORD("water", z.water.status)}</span>
      </div>
      <p className={`big s-${e}`}>{STATUS_WORD("electricity", e)}</p>
      <Votes z={z} service="electricity" />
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

/* Écran d'introduction : dévoilement flou au centre (0 → 1,5 s), glissement vers l'en-tête (1,65 s), interface en fondu ascendant (2,1 s). */
export function Splash() {
  useEffect(() => {
    const h = document.documentElement;
    if (!h.classList.contains("boot")) return;
    const sp = document.querySelector<HTMLElement>(".splash");
    if (!sp) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const target = () => document.querySelector(".hd .logo")?.getBoundingClientRect();
    const fly = (tries = 0) => {
      const r = target();
      if (!r && tries < 30) { timers.push(setTimeout(() => fly(tries + 1), 100)); return; }
      // l'interface est encore décalée de 24 px (fondu ascendant) : on vise sa position finale
      const top = r ? r.top - 24 : 18.4, left = r ? r.left : 24, size = r ? r.width : 46;
      sp.classList.add("go");
      sp.style.top = `${top}px`; sp.style.left = `${left}px`; sp.style.width = sp.style.height = `${size}px`;
      timers.push(setTimeout(() => { h.classList.remove("splash-wait", "boot", "in"); }, 980));
    };
    timers.push(setTimeout(() => fly(), 1650));
    timers.push(setTimeout(() => h.classList.add("in"), 2100));
    return () => timers.forEach(clearTimeout);
  }, []);
  return <div className="splash" aria-hidden="true"><Image src="/logo-square.png" alt="" width={340} height={340} priority /></div>;
}
