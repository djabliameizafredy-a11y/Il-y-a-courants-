// Fournisseurs de fond de carte, dans l'ordre d'essai : si l'un ne répond pas, la carte bascule sur le suivant.
// Plan : OpenStreetMap (sans clé) puis CARTO. Avec une clé MapTiler (gratuite sur maptiler.com), MapTiler passe en premier.
// La clé se règle dans Paramètres, ou dans NEXT_PUBLIC_MAPTILER_KEY.
export type Base = "sat" | "plan";
export type Provider = { id: string; name: string; url: string; attr: string; inv?: boolean };

const OSM = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

export function tileChain(base: Base, dark: boolean, key: string): Provider[] {
  const mt = (kind: "plan" | "sat"): Provider[] =>
    !key ? [] : kind === "sat"
      ? [{ id: "mt-s", name: "MapTiler satellite", url: `https://api.maptiler.com/tiles/satellite-v2/{z}/{x}/{y}.jpg?key=${key}`, attr: `&copy; MapTiler ${OSM}` }]
      : [{ id: "mt", name: "MapTiler", url: `https://api.maptiler.com/maps/${dark ? "dataviz-dark" : "streets-v2"}/256/{z}/{x}/{y}.png?key=${key}`, attr: `&copy; MapTiler ${OSM}` }];
  // inv : le plan OSM est inversé par CSS en mode sombre.
  const osm: Provider = { id: "osm", name: "OpenStreetMap", url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", attr: OSM, inv: dark };
  const osmfr: Provider = { id: "osmfr", name: "OpenStreetMap FR", url: "https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png", attr: OSM, inv: dark };
  const carto: Provider = {
    id: dark ? "carto-d" : "carto-l", name: "CARTO",
    url: (dark ? process.env.NEXT_PUBLIC_TILE_DARK : process.env.NEXT_PUBLIC_TILE_LIGHT) ?? `https://{s}.basemaps.cartocdn.com/${dark ? "dark_all" : "light_all"}/{z}/{x}/{y}{r}.png`,
    attr: `${OSM} &copy; <a href="https://carto.com/attributions">CARTO</a>`,
  };
  const plan = [...mt("plan"), ...(dark ? [carto, osm, osmfr] : [osm, carto, osmfr])];
  const sat: Provider[] = [
    ...mt("sat"),
    { id: "esri", name: "Esri satellite", url: process.env.NEXT_PUBLIC_TILE_SAT ?? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", attr: "Imagerie &copy; Esri" },
  ];
  return base === "sat" ? [...sat, ...plan] : plan;
}
