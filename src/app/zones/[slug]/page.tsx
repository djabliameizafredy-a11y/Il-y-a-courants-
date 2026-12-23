"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type CSSProperties } from "react";
import { Disclaimer, STATUS_WORD, Votes } from "@/components/ui";
import { useApp } from "@/components/store";
import { copyText } from "@/lib/copy";
import { fr } from "@/lib/fr";
import { ago } from "@/lib/status";
import { fmtArea, fmtKm } from "@/lib/geo";
import { tileBg } from "@/lib/tiles";
import type { Service } from "@/types";

export default function ZonePage() {
  const { slug } = useParams<{ slug: string }>();
  const { zones, say, shapes } = useApp();
  const [copied, setCopied] = useState(false);
  if (!zones) return <div className="sk" />;
  const z = zones.find((x) => x.slug === slug);
  if (!z) return <div className="empty glass"><p>Quartier introuvable</p><Link className="btn" href="/">Retour</Link></div>;

  const copy = async () => {
    await copyText(location.href);
    setCopied(true); say("Lien copié ✓"); setTimeout(() => setCopied(false), 1600);
  };
  const sh = shapes.get(z.id);
  const block = (svc: Service, title: string, q: string) => {
    const s = z[svc];
    return (
      <section className={`blk t-${s.status} anim`} style={{ "--d": svc === "water" ? 2 : 1 } as CSSProperties}>
        <h2>{title}</h2>
        <p className={`big s-${s.status}`}>{STATUS_WORD(svc, s.status)}</p>
        <p className="mut" style={{ margin: "4px 0 14px" }}>{q}</p>
        <Votes z={z} service={svc} />
        <p className="mut" style={{ marginTop: 12, fontSize: 12 }}>Dernier signalement : {ago(s.lastReportAt)}</p>
      </section>
    );
  };
  return (
    <div className="grow">
      <div className={`dh t-${z.electricity.status}`}>
        <div className="zc-img" style={tileBg(z.latitude, z.longitude)} aria-hidden="true" />
        <div className="scrim" aria-hidden="true" />
        <div className="row2">
          <Link className="gi" href="/">‹ Retour</Link>
          <button type="button" className="gi" onClick={copy}>{copied ? "Copié ✓" : "Copier le lien"}</button>
        </div>
        <div><h1>{z.name}</h1><p>{z.city} · signalé par la communauté</p></div>
      </div>
      {sh && <p className="mut" style={{ margin: "-4px 4px 14px", fontSize: 12 }}>Zone estimée · périmètre {fmtKm(sh.perimeterM)} · superficie {fmtArea(sh.areaM2)}</p>}
      {block("electricity", "Électricité", fr.askElec)}
      {block("water", "Eau", fr.askWater)}
      <Disclaimer />
    </div>
  );
}
