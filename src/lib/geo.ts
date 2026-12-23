import type { Zone } from "@/types";

/* Contours de quartier CALCULÉS (en attendant les limites officielles) :
   pour chaque ville, chaque quartier reçoit sa cellule de Voronoï (tous les points plus proches de lui que de ses voisins),
   limitée à un rayon maximal. Pas de chevauchement, pas de trou. Périmètre et superficie sont calculés sur la cellule. */
export type Shape = { ring: [number, number][]; perimeterM: number; areaM2: number };
type P = [number, number];

const RE = 6371000;
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

// Garde la partie du polygone convexe où dx·x + dy·y <= c.
function clipHalf(poly: P[], dx: number, dy: number, c: number): P[] {
  const out: P[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const da = dx * a[0] + dy * a[1] - c, db = dx * b[0] + dy * b[1] - c;
    if (da <= 0) out.push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
      const t = da / (da - db);
      out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    }
  }
  return out;
}

export function zoneShapes(zones: Zone[]): Map<string, Shape> {
  const out = new Map<string, Shape>();
  const groups = new Map<string, Zone[]>();
  for (const z of zones) if (z.latitude != null && z.longitude != null) groups.set(z.city, [...(groups.get(z.city) ?? []), z]);
  for (const g of groups.values()) {
    const lat0 = g.reduce((a, z) => a + z.latitude!, 0) / g.length;
    const lng0 = g.reduce((a, z) => a + z.longitude!, 0) / g.length;
    const k = Math.cos(rad(lat0));
    const proj = (z: Zone): P => [rad(z.longitude! - lng0) * RE * k, rad(z.latitude! - lat0) * RE];
    const back = ([x, y]: P): [number, number] => [lat0 + deg(y / RE), lng0 + deg(x / (RE * k))];
    const R = g.length === 1 ? 2500 : 1200; // rayon maximal (m)
    for (const z of g) {
      const s = proj(z);
      let poly: P[] = Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * 2 * Math.PI; return [s[0] + R * Math.cos(a), s[1] + R * Math.sin(a)] as P; });
      for (const o of g) {
        if (o === z) continue;
        const n = proj(o), dx = n[0] - s[0], dy = n[1] - s[1];
        if (Math.hypot(dx, dy) > 2 * R) continue;
        poly = clipHalf(poly, dx, dy, (dx * (s[0] + n[0]) + dy * (s[1] + n[1])) / 2);
      }
      let per = 0, ar = 0;
      poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; per += Math.hypot(q[0] - p[0], q[1] - p[1]); ar += p[0] * q[1] - q[0] * p[1]; });
      out.set(z.id, { ring: poly.map(back), perimeterM: per, areaM2: Math.abs(ar) / 2 });
    }
  }
  return out;
}

export const fmtKm = (m: number) => `${(m / 1000).toFixed(1).replace(".", ",")} km`;
export const fmtArea = (m2: number) => `${(m2 / 1e6).toFixed(2).replace(".", ",")} km²`;
