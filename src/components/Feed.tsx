"use client";
import { useEffect, useState } from "react";
import type { Contact, NewPost, Post, PostKind, Zone } from "@/types";
import { copyText } from "@/lib/copy";
import { resizeImage } from "@/lib/img";
import { ago } from "@/lib/status";
import { useApp } from "./store";

const hue = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 360;
const initials = (a: string) => (/^Voisin/.test(a) ? a.slice(-2) : a.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase());
const digits = (s: string) => s.replace(/\D/g, "");
const tel = (s: string) => `tel:${s.replace(/[^\d+]/g, "")}`;
export const KIND: Record<PostKind, string> = { news: "Actualité", ad: "Publicité", info: "Info" };

/* Une publication, façon Instagram : en-tête, image (ou texte en grand), j'aime, partager, « Voir plus ». */
export function PostCard({ p, zones, onLike, onMore }: { p: Post; zones: Zone[] | null; onLike: (p: Post) => void; onMore: (p: Post) => void }) {
  const { say } = useApp();
  const z = zones?.find((x) => x.id === p.zoneId);
  const tone = z?.electricity.status ?? "unknown";
  const [pop, setPop] = useState(false);
  const like = () => { setPop(false); requestAnimationFrame(() => setPop(true)); onLike(p); };
  const more = !!p.contact || p.text.length > 120 || (!!p.title && p.text.length > 0);
  const caption = !!p.image || !!p.title;
  return (
    <article className="post anim">
      <div className="ph">
        <span className="av" style={{ background: `hsl(${hue(p.author)} 55% 42%)` }} aria-hidden="true">{initials(p.author)}</span>
        <div className="pm"><b>{p.author}</b><small>{z ? `${z.name} · ` : ""}{ago(p.createdAt)}{p.example ? " · exemple" : ""}</small></div>
        <span className={`kind ${p.kind}`}>{KIND[p.kind]}</span>
      </div>
      {p.image
        // eslint-disable-next-line @next/next/no-img-element
        ? <img className="pimg" src={p.image} alt={`Image de la publication de ${p.author}`} onDoubleClick={() => !p.liked && like()} />
        : <div className={`pmedia t-${tone}`}><p>{p.title ?? p.text}</p></div>}
      <div className="pact">
        <button type="button" className={`lk${p.liked ? " on" : ""}${pop ? " pop" : ""}`} aria-pressed={p.liked} aria-label="J’aime" onClick={like}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.4-7 10-7 10z" /></svg>
          <span className="num">{p.likes}</span>
        </button>
        <button type="button" className="lk" aria-label="Copier le lien" onClick={async () => { await copyText(`${location.origin}/news`); say("Lien copié ✓"); }}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12v7h16v-7M12 3v12M7 8l5-5 5 5" /></svg><span>Partager</span>
        </button>
      </div>
      {(caption || more) && (
        <p className="pcap">
          {caption && <><b>{p.title ?? p.author}</b><span className="clamp">{p.text}</span></>}
          {more && <button type="button" className="more" onClick={() => onMore(p)}>Voir plus</button>}
        </p>
      )}
    </article>
  );
}

/* « Voir plus » : toutes les infos de la publication + contacter l'auteur. */
export function PostDetail({ p, zones, onClose }: { p: Post; zones: Zone[] | null; onClose: () => void }) {
  const { say } = useApp();
  const z = zones?.find((x) => x.id === p.zoneId);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k); document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [onClose]);
  const c = p.contact;
  return (
    <div className="modal" onClick={onClose}>
      <div className="modal-card pdetail" role="dialog" aria-modal="true" aria-label={p.title ?? `Publication de ${p.author}`} onClick={(e) => e.stopPropagation()}>
        <div className="pv-head"><span className={`kind ${p.kind}`} style={{ marginLeft: 0 }}>{KIND[p.kind]}</span><button type="button" className="btn alt" onClick={onClose}>Fermer</button></div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {p.image && <img className="pimg" src={p.image} alt={`Image de la publication de ${p.author}`} />}
        <h2>{p.title ?? p.author}</h2>
        <p className="mut">{p.author}{z ? ` · ${z.name}` : ""} · {ago(p.createdAt)}</p>
        <p className="txt">{p.text}</p>
        {c && (
          <div className="cbox">
            <b>Contacter {p.author}</b>
            {c.phone && <a className="btn" href={tel(c.phone)}>Appeler · {c.phone}</a>}
            {c.whatsapp && <a className="btn alt" href={`https://wa.me/${digits(c.whatsapp)}`} target="_blank" rel="noopener noreferrer">WhatsApp · {c.whatsapp}</a>}
            <button type="button" className="btn alt" onClick={async () => { await copyText(c.phone ?? c.whatsapp ?? ""); say("Numéro copié ✓"); }}>Copier le numéro</button>
            {p.example && <small className="mut">Numéros d’exemple, non réels.</small>}
          </div>
        )}
        <p className="note">{p.kind === "ad" ? "Publicité publiée par un utilisateur, non vérifiée par l’application." : "Publication d’un utilisateur, non vérifiée."}</p>
      </div>
    </div>
  );
}

/* Publier : actualité, publicité ou info. Bouton grisé = on dit pourquoi. */
export function Composer({ zones, kind: k0, onClose, onPublish }: { zones: Zone[] | null; kind: PostKind; onClose: () => void; onPublish: (p: NewPost) => Promise<void> }) {
  const { say } = useApp();
  const [kind, setKind] = useState<PostKind>(k0);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [zoneId, setZoneId] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [wa, setWa] = useState("");
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(false);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k); document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [onClose]);
  const ok = (s: string) => digits(s).length >= 8;
  const reason = !text.trim() && !image ? "Écris un message ou ajoute une photo" : kind === "ad" && !ok(phone) && !ok(wa) ? "Ajoute un numéro pour qu’on puisse te contacter" : "";
  const pick = async (f?: File) => { if (!f) return; try { setImage(await resizeImage(f)); } catch { say("Photo illisible"); } };
  const go = async () => {
    if (reason) { setShake(true); setTimeout(() => setShake(false), 450); say(reason); return; }
    setBusy(true);
    const contact: Contact | null = kind !== "news" && (ok(phone) || ok(wa)) ? { phone: ok(phone) ? phone.trim() : null, whatsapp: ok(wa) ? wa.trim() : null } : null;
    try { await onPublish({ kind, title: title.trim() || null, text: text.trim(), zoneId: zoneId || null, image, contact }); onClose(); }
    catch { say("Publication impossible. Réessaie."); } finally { setBusy(false); }
  };
  return (
    <div className="modal" onClick={onClose}>
      <div className="modal-card" role="dialog" aria-modal="true" aria-label="Publier" onClick={(e) => e.stopPropagation()}>
        <div className="pv-head"><h2>Publier</h2><button type="button" className="btn alt" onClick={onClose}>Fermer</button></div>
        <div className="seg glass" style={{ ["--n" as string]: 3, marginBottom: 14 } as React.CSSProperties} role="group" aria-label="Type de publication">
          {(Object.keys(KIND) as PostKind[]).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{KIND[k]}</button>)}
        </div>
        <label className="fld">Titre (facultatif)<input value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} /></label>
        <label className="fld">Ton message<textarea rows={4} maxLength={600} value={text} onChange={(e) => setText(e.target.value)} placeholder="Une info utile pour ton quartier…" /></label>
        <label className="fld">Quartier (facultatif)
          <select value={zoneId} onChange={(e) => setZoneId(e.target.value)}><option value="">Aucun</option>{zones?.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}</select>
        </label>
        {kind !== "news" && (
          <>
            <label className="fld">Téléphone{kind === "ad" ? "" : " (facultatif)"}<input type="tel" inputMode="tel" value={phone} maxLength={24} placeholder="+228 90 00 00 00" onChange={(e) => setPhone(e.target.value)} /></label>
            <label className="fld">WhatsApp (facultatif)<input type="tel" inputMode="tel" value={wa} maxLength={24} placeholder="+228 90 00 00 00" onChange={(e) => setWa(e.target.value)} /></label>
          </>
        )}
        <div className="votes" style={{ marginBottom: 12 }}>
          <label className="btn alt" htmlFor="post-photo">{image ? "Changer la photo" : "Ajouter une photo"}</label>
          <input id="post-photo" className="sr" type="file" accept="image/*" onChange={(e) => pick(e.target.files?.[0])} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {image && <img src={image} alt="Aperçu de la photo" style={{ height: 48, width: 48, objectFit: "cover", borderRadius: 12 }} />}
        </div>
        <button type="button" className={`btn full${shake ? " shake" : ""}`} aria-disabled={!!reason || busy} onClick={go}>{busy ? "Publication…" : "Publier"}</button>
        {reason && <p className="why">{reason}</p>}
      </div>
    </div>
  );
}
