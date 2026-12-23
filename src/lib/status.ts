import type { Service, Status, Zone } from "@/types";

export const MIN_REPORTS = 3;

// Même règle que le serveur (section 7 du dossier). Côté serveur en production : ici sert au vote optimiste et au mode mock.
export function computeStatus(yes: number, no: number, min = MIN_REPORTS): Status {
  const t = yes + no;
  if (t === 0) return "unknown";
  if (t < min) return "uncertain";
  if (yes > no) return "available";
  if (no > yes) return "unavailable";
  return "uncertain";
}

export const norm = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/\s+/g, " ");

export const slugify = (name: string, city: string) =>
  norm(`${name} ${city}`).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const people = (n: number) => `${n} ${n > 1 ? "personnes" : "personne"}`;

export function ago(iso: string | null): string {
  if (!iso) return "aucun signalement récent";
  const m = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 1) return "à l’instant";
  if (m < 60) return `il y a ${m} min`;
  if (m < 1440) return `il y a ${Math.round(m / 60)} h`;
  return `il y a ${Math.round(m / 1440)} j`;
}

// Mise à jour optimiste d'un vote (corrigée ensuite par la réponse du serveur).
export function applyVote(z: Zone, service: Service, v: boolean): Zone {
  const s = z[service];
  if (s.myVote === v) return z;
  let y = s.yesCount, n = s.noCount;
  if (s.myVote === true) y--; else if (s.myVote === false) n--;
  if (v) y++; else n++;
  return { ...z, [service]: { status: computeStatus(y, n), yesCount: y, noCount: n, lastReportAt: new Date().toISOString(), myVote: v } };
}
