import { Header } from "@/components/ui";

// Contenu d'exemple, non fonctionnel au MVP (décision D11). À remplacer.
const NEWS = [
  ["Énergie", "Comment préparer sa maison aux coupures"],
  ["Météo", "Fortes pluies attendues en fin de semaine"],
  ["Économie", "Les prix de l’énergie solaire en baisse"],
];
export default function News() {
  return (
    <>
      <Header title="Actualités" />
      <article className="blk t-unknown">
        <span className="pill glass">À la une · exemple</span>
        <h2 style={{ fontSize: 20, color: "var(--ink)", margin: "14px 0 6px" }}>Les coupures d’électricité : comprendre pour mieux s’organiser</h2>
        <p className="mut">Contenu d’exemple à remplacer. Source et date à renseigner.</p>
      </article>
      <div className="ad">Publicité · emplacement non actif</div>
      <div className="grid">
        {NEWS.map(([c, t]) => (
          <article key={t} className="blk t-unknown" style={{ margin: 0 }}>
            <p className="mut" style={{ fontSize: 12 }}>{c} · exemple</p>
            <h2 style={{ fontSize: 16, color: "var(--ink)", marginTop: 4 }}>{t}</h2>
          </article>
        ))}
      </div>
    </>
  );
}
