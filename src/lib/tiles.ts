import type { CSSProperties } from "react";

// Fond d'une carte de quartier = vue de la carte autour du quartier (4 tuiles, centrées sur ses coordonnées).
const TPL = process.env.NEXT_PUBLIC_CARD_TILE ?? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const Z = 15;
const S = 360; // taille affichée d'une tuile (px)

export function tileBg(lat: number | null, lng: number | null): CSSProperties {
  if (lat == null || lng == null) return {};
  const n = 2 ** Z;
  const x = ((lng + 180) / 360) * n;
  const r = (lat * Math.PI) / 180;
  const y = ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n;
  const tx = Math.floor(x - 0.5), ty = Math.floor(y - 0.5);
  const cells: [number, number][] = [[0, 0], [1, 0], [0, 1], [1, 1]];
  const url = (i: number, j: number) =>
    `url(${TPL.replace("{z}", String(Z)).replace("{x}", String(tx + i)).replace("{y}", String(ty + j))})`;
  return {
    backgroundImage: cells.map(([i, j]) => url(i, j)).join(","),
    backgroundSize: `${S}px ${S}px`,
    backgroundPosition: cells
      .map(([i, j]) => `calc(50% + ${S / 2 - (x - tx) * S + i * S}px) calc(50% + ${S / 2 - (y - ty) * S + j * S}px)`)
      .join(","),
  };
}
