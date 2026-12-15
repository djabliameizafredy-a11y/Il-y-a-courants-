// Fournisseurs de fond de carte, dans l'ordre d'essai. Si l'un ne répond pas, la carte bascule sur le suivant.
// Clé facultative : NEXT_PUBLIC_MAPTILER_KEY (maptiler.com) pour un fond plus fiable en production.
export type Base = "sat" | "plan";
export type Provider = { id: string; name: string; url: string; attr: string };

const KEY = process.env.NEXT_PUBLIC_MAPTILER_KEY;
const OSM = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

export function tileChain(base: Base, dark: boolean): Provider[] {
  const plan: Provider[] = [
    ...(KEY ? [{ id: "mt", name: "MapTiler", url: `https://api.maptiler.com/maps/${dark ? "dataviz-dark" : "streets-v2"}/256/{z}/{x}/{y}.png?key=${KEY}`, attr: `&copy; MapTiler ${OSM}` }] : []),
    {
      id: dark ? "carto-d" : "carto-l", name: "CARTO",
      url: (dark ? process.env.NEXT_PUBLIC_TILE_DARK : process.env.NEXT_PUBLIC_TILE_LIGHT) ??
        `https://{s}.basemaps.cartocdn.com/${dark ? "dark_all" : "light_all"}/{z}/{x}/{y}{r}.png`,
      attr: `${OSM} &copy; <a href="https://carto.com/attributions">CARTO</a>`,
    },
    { id: "osm", name: "OpenStreetMap", url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", attr: OSM },
  ];
  const sat: Provider[] = [
    ...(KEY ? [{ id: "mt-s", name: "MapTiler satellite", url: `https://api.maptiler.com/tiles/satellite-v2/{z}/{x}/{y}.jpg?key=${KEY}`, attr: `&copy; MapTiler ${OSM}` }] : []),
    {
      id: "esri", name: "Esri satellite",
      url: process.env.NEXT_PUBLIC_TILE_SAT ?? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      attr: "Imagerie &copy; Esri",
    },
  ];
  return base === "sat" ? [...sat, ...plan] : plan;
}
