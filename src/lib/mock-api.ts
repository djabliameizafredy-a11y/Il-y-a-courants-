import type { NewZone, Service, Zone } from "@/types";
import { computeStatus, norm, slugify } from "./status";

// Données de DÉMONSTRATION (exemples à Lomé). Jamais en production.
type Svc = { y: number; n: number; ts: number | null; my: boolean | null };
type Row = { id: string; slug: string; name: string; city: string; lat: number; lng: number; electricity: Svc; water: Svc };
const S = (y: number, n: number, min: number | null): Svc => ({ y, n, ts: min == null ? null : Date.now() - min * 60000, my: null });
const R = (name: string, lat: number, lng: number, e: Svc, w: Svc): Row => {
  const slug = slugify(name, "Lomé");
  return { id: slug, slug, name, city: "Lomé", lat, lng, electricity: e, water: w };
};

const rows: Row[] = [
  R("Adidogomé", 6.1764, 1.1789, S(12, 41, 3), S(20, 8, 45)),
  R("Agoè Assiyéyé", 6.2306, 1.225, S(98, 12, 4), S(3, 2, 90)),
  R("Agoè Atchanvé", 6.2402, 1.2121, S(2, 1, 15), S(0, 0, null)),
  R("Agoè Cacavéli", 6.2205, 1.2346, S(0, 0, null), S(0, 0, null)),
  R("Bè", 6.136, 1.24, S(60, 60, 6), S(14, 30, 12)),
  R("Tokoin", 6.15, 1.2152, S(31, 9, 2), S(25, 4, 20)),
  R("Kodjoviakopé", 6.133, 1.193, S(5, 22, 9), S(11, 10, 30)),
];

const state = (s: Svc) => ({
  status: computeStatus(s.y, s.n), yesCount: s.y, noCount: s.n,
  lastReportAt: s.ts ? new Date(s.ts).toISOString() : null, myVote: s.my,
});
const toZone = (r: Row): Zone => ({
  id: r.id, slug: r.slug, name: r.name, city: r.city, latitude: r.lat, longitude: r.lng,
  electricity: state(r.electricity), water: state(r.water),
});
const wait = <T,>(v: T) => new Promise<T>((res) => setTimeout(() => res(v), 120));

export const mockApi = {
  listZones: () => wait(rows.map(toZone)),
  vote: async (zoneId: string, service: Service, v: boolean): Promise<Zone> => {
    const r = rows.find((x) => x.id === zoneId);
    if (!r) throw { status: 404 };
    const s = r[service];
    if (s.my !== null) s[s.my ? "y" : "n"]--;
    s[v ? "y" : "n"]++; s.my = v; s.ts = Date.now();
    return wait(toZone(r));
  },
  createZone: async (z: NewZone, force = false): Promise<Zone> => {
    const n = norm(z.name);
    const dups = rows.filter((r) => norm(r.name) === n || (n.length > 3 && (norm(r.name).includes(n) || n.includes(norm(r.name)))));
    if (dups.length && !force) throw { status: 409, body: { items: dups.map((r) => ({ zone: toZone(r), score: 1, reason: "name" })) } };
    const slug = slugify(z.name, z.city) + (rows.some((r) => r.slug === slugify(z.name, z.city)) ? "-" + (rows.length + 1) : "");
    const row: Row = { id: slug, slug, name: z.name.trim(), city: z.city.trim(), lat: z.latitude, lng: z.longitude, electricity: S(0, 0, null), water: S(0, 0, null) };
    rows.push(row);
    return wait(toZone(row));
  },
};
