import type { Contact, NewPost, NewZone, Post, PostKind, PostPage, Service, Zone } from "@/types";
import { computeStatus, norm, slugify } from "./status";

// Données de DÉMONSTRATION (exemples à Lomé). Jamais en production.
type Svc = { y: number; n: number; ts: number | null; my: boolean | null };
type Row = { id: string; slug: string; name: string; city: string; lat: number; lng: number; electricity: Svc; water: Svc };
const S = (y: number, n: number, min: number | null): Svc => ({ y, n, ts: min == null ? null : Date.now() - min * 60000, my: null });
const R = (name: string, city: string, lat: number, lng: number, e: Svc, w: Svc): Row => {
  const slug = slugify(name, city);
  return { id: slug, slug, name, city, lat, lng, electricity: e, water: w };
};

// Coordonnées APPROXIMATIVES (à remplacer par les données officielles).
const rows: Row[] = [
  R("Adidogomé", "Lomé", 6.1764, 1.1789, S(12, 41, 3), S(20, 8, 45)),
  R("Agoè Assiyéyé", "Lomé", 6.2306, 1.225, S(98, 12, 4), S(3, 2, 90)),
  R("Agoè Atchanvé", "Lomé", 6.2402, 1.2121, S(2, 1, 15), S(0, 0, null)),
  R("Agoè Cacavéli", "Lomé", 6.2205, 1.2346, S(0, 0, null), S(0, 0, null)),
  R("Bè", "Lomé", 6.136, 1.24, S(60, 60, 6), S(14, 30, 12)),
  R("Tokoin", "Lomé", 6.15, 1.2152, S(31, 9, 2), S(25, 4, 20)),
  R("Kodjoviakopé", "Lomé", 6.133, 1.193, S(5, 22, 9), S(11, 10, 30)),
  R("Aflao-Gakli", "Lomé", 6.128, 1.205, S(9, 3, 11), S(4, 6, 40)),
  R("Nyékonakpoè", "Lomé", 6.139, 1.21, S(14, 2, 7), S(9, 1, 25)),
  R("Hanoukopé", "Lomé", 6.145, 1.222, S(3, 9, 14), S(6, 6, 33)),
  R("Akodésséwa", "Lomé", 6.132, 1.2255, S(18, 4, 5), S(10, 2, 18)),
  R("Bè-Kpota", "Lomé", 6.147, 1.252, S(7, 12, 21), S(2, 9, 55)),
  R("Hédzranawoé", "Lomé", 6.158, 1.236, S(22, 5, 8), S(16, 3, 15)),
  R("Djidjolé", "Lomé", 6.17, 1.205, S(4, 15, 10), S(7, 5, 28)),
  R("Amoutivé", "Lomé", 6.168, 1.226, S(26, 6, 3), S(12, 2, 9)),
  R("Togblékopé", "Lomé", 6.19, 1.19, S(1, 2, 60), S(0, 0, null)),
  R("Baguida", "Lomé", 6.107, 1.307, S(0, 0, null), S(0, 0, null)),
  R("Centre-ville", "Aného", 6.2299, 1.5913, S(5, 2, 30), S(3, 1, 70)),
  R("Centre-ville", "Tsévié", 6.4259, 1.2133, S(11, 3, 12), S(8, 2, 22)),
  R("Centre-ville", "Kpalimé", 6.9, 0.6333, S(6, 14, 18), S(5, 5, 35)),
  R("Centre-ville", "Atakpamé", 7.5333, 1.1333, S(0, 0, null), S(0, 0, null)),
  R("Centre-ville", "Sokodé", 8.9833, 1.1333, S(9, 2, 25), S(4, 3, 50)),
  R("Centre-ville", "Kara", 9.5511, 1.1861, S(17, 4, 9), S(13, 2, 16)),
  R("Centre-ville", "Dapaong", 10.8625, 0.2076, S(2, 8, 41), S(0, 0, null)),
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

/* Fil d'actualités de DÉMONSTRATION : un fil sans fin (les 6 exemples tournent en boucle, marqués « exemple »). */
type Seed = { author: string; zoneId: string | null; kind: PostKind; title?: string; text: string; image?: string; contact?: Contact };
const POOL: Seed[] = [
  {
    author: "Solaire Pro", zoneId: null, kind: "ad", title: "Énergie solaire pour tous : -10 %", image: "/pub-solaire.jpg",
    text: "Promotion exceptionnelle : -10 % sur tous nos kits et panneaux solaires.\n\nKits solaires complets à partir de 675 000 FCFA au lieu de 750 000 FCFA. Installation rapide et professionnelle incluse. Garantie 25 ans sur les panneaux.\n\nAutonomie énergétique 24h/24, économies immédiates, matériel haute performance certifié, service après-vente et maintenance.\n\nOffre limitée : demande ton devis gratuit.",
    contact: { phone: "+221 33 800 00 00", whatsapp: "+229 90 00 00 00" },
  },
  { author: "Voisin 4821", zoneId: "adidogome-lome", kind: "news", text: "Courant revenu depuis ce matin. Merci à ceux qui ont voté !" },
  { author: "Voisin 1307", zoneId: "be-lome", kind: "news", text: "Coupure d’eau depuis hier soir, quelqu’un a des nouvelles ?" },
  { author: "Voisin 5590", zoneId: "tokoin-lome", kind: "info", title: "Astuce coupures", text: "Recharge tes appareils pendant que le courant est là, et garde une lampe à portée de main." },
  { author: "Voisin 2264", zoneId: "kodjoviakope-lome", kind: "news", text: "Le château d’eau est de nouveau alimenté dans le quartier." },
  { author: "Voisin 7713", zoneId: "agoe-assiyeye-lome", kind: "info", title: "Quartier manquant ?", text: "Ton quartier manque sur la carte ? Ajoute-le depuis le bouton Ajouter de l’accueil." },
];
const T0 = Date.now();
const liked = new Set<string>();
const mine: Post[] = [];
const make = (i: number): Post => {
  const sd = POOL[i % POOL.length];
  const id = `ex${i}`;
  return { id, author: sd.author, zoneId: sd.zoneId, kind: sd.kind, title: sd.title ?? null, text: sd.text, image: sd.image ?? null, contact: sd.contact ?? null, createdAt: new Date(T0 - (i + 1) * 53 * 60000).toISOString(), likes: (i * 7) % 23 + (liked.has(id) ? 1 : 0), liked: liked.has(id), example: true };
};
export const mockPosts = {
  listPosts: (cursor: string | null): Promise<PostPage> => {
    const n = cursor ? Number(cursor) : 0;
    const items = [...(n === 0 ? mine : []), ...Array.from({ length: 6 }, (_, k) => make(n + k))];
    return wait({ items, nextCursor: String(n + 6) });
  },
  createPost: async (p: NewPost): Promise<Post> => {
    const post: Post = { id: `u${Date.now()}`, author: "Toi", zoneId: p.zoneId, kind: p.kind, title: p.title, text: p.text, image: p.image, contact: p.contact, createdAt: new Date().toISOString(), likes: 0, liked: false };
    mine.unshift(post);
    return wait(post);
  },
  likePost: async (id: string, like: boolean): Promise<void> => {
    const m = mine.find((x) => x.id === id);
    if (m) { m.liked = like; m.likes += like ? 1 : -1; } else if (like) liked.add(id); else liked.delete(id);
  },
};
