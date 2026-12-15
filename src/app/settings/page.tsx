"use client";
import Link from "next/link";
import { Disclaimer, Header, Switch } from "@/components/ui";
import { useApp } from "@/components/store";

export default function Settings() {
  const { mode, setMode, dark } = useApp();
  const auto = mode === "auto";
  return (
    <>
      <Header title="Paramètres" />
      <Link className="btn full" href="/add">+ Ajouter un quartier</Link>
      <div className="list glass">
        <div className="li">
          <div>Suivre le téléphone<small>Clair ou sombre selon ton appareil</small></div>
          <Switch label="Suivre le téléphone" checked={auto} onChange={(v) => setMode(v ? "auto" : dark ? "dark" : "light")} />
        </div>
        <div className="li">
          <div>Mode sombre<small>{auto ? "Indisponible : l’app suit ton téléphone" : "Fond noir, grain léger"}</small></div>
          <Switch label="Mode sombre" checked={dark} disabled={auto} onChange={(v) => setMode(v ? "dark" : "light")} />
        </div>
      </div>
      <div className="list glass">
        {[["Langue", "Français"], ["Durée de validité des signalements", "2 heures"], ["Notifications", "Bientôt"], ["Quartiers suivis", "Bientôt"]].map(([a, b]) => (
          <div className="li" key={a}><span>{a}</span><span className="mut">{b}</span></div>
        ))}
        {["À propos", "Contact", "Mentions et confidentialité"].map((a) => <Link className="li" href="/settings" key={a}>{a}<span className="mut">›</span></Link>)}
      </div>
      <Disclaimer />
    </>
  );
}
