import type { NewPost, NewZone, Post, PostPage, Service, SimilarZone, Zone } from "@/types";
import { getAnonId } from "./anon";
import { mockApi, mockPosts } from "./mock-api";

// Une seule couche d'accès aux données. Pour brancher le vrai backend : NEXT_PUBLIC_API_MODE=live
// Contrat : section 13 du dossier (GET /api/zones, POST /api/reports, POST /api/zones).
const LIVE = process.env.NEXT_PUBLIC_API_MODE === "live";
const BASE = process.env.NEXT_PUBLIC_API_BASE ?? "";

export class ApiError extends Error {
  constructor(public status: number, public body: { items?: SimilarZone[] } | null) { super("api"); }
}

async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(BASE + path, {
    ...init,
    headers: { "Content-Type": "application/json", "X-Anonymous-Id": getAnonId(), ...init?.headers },
  });
  if (!r.ok) throw new ApiError(r.status, await r.json().catch(() => null));
  return r.json() as Promise<T>;
}

export const api = {
  listZones: (): Promise<Zone[]> =>
    LIVE ? http<{ items: Zone[] }>("/api/zones?limit=200").then((r) => r.items) : mockApi.listZones(),
  vote: (zoneId: string, service: Service, isAvailable: boolean): Promise<Zone> =>
    LIVE
      ? http<{ zone: Zone }>("/api/reports", { method: "POST", body: JSON.stringify({ zoneId, service, isAvailable }) }).then((r) => r.zone)
      : mockApi.vote(zoneId, service, isAvailable).catch((e) => { throw new ApiError(e.status, null); }),
  // 409 + { items } si doublon probable. force=true pour confirmer « c'est un autre quartier » (proposition au backend : ?force=1).
  createZone: (z: NewZone, force = false): Promise<Zone> =>
    LIVE
      ? http<Zone>("/api/zones" + (force ? "?force=1" : ""), { method: "POST", body: JSON.stringify(z) })
      : mockApi.createZone(z, force).catch((e) => { throw new ApiError(e.status, e.body ?? null); }),
  // Fil d'actualités (proposition de contrat) : GET /api/posts?cursor&limit -> { items, nextCursor } ; POST /api/posts ; POST /api/posts/:id/like { like }
  // Les photos : à envoyer vers un stockage (ex. Supabase Storage) et ne transmettre que l'URL.
  listPosts: (cursor: string | null): Promise<PostPage> =>
    LIVE ? http<PostPage>(`/api/posts?limit=6${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`) : mockPosts.listPosts(cursor),
  createPost: (p: NewPost): Promise<Post> =>
    LIVE ? http<Post>("/api/posts", { method: "POST", body: JSON.stringify(p) }) : mockPosts.createPost(p),
  likePost: (id: string, like: boolean): Promise<void> =>
    LIVE ? http<unknown>(`/api/posts/${id}/like`, { method: "POST", body: JSON.stringify({ like }) }).then(() => undefined) : mockPosts.likePost(id, like),
};
