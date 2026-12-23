export type Service = "electricity" | "water";
export type Status = "available" | "unavailable" | "uncertain" | "unknown";

export type ServiceState = {
  status: Status;
  yesCount: number;
  noCount: number;
  lastReportAt: string | null; // ISO 8601, UTC
  myVote: boolean | null;
};

export type Zone = {
  id: string;
  slug: string;
  name: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
  electricity: ServiceState;
  water: ServiceState;
};

export type NewZone = { name: string; city: string; latitude: number; longitude: number };
export type SimilarZone = { zone: Zone; score: number; reason: string };

export type PostKind = "news" | "ad" | "info";
export type Contact = { phone: string | null; whatsapp: string | null };
export type Post = {
  id: string; author: string; zoneId: string | null; kind: PostKind; title: string | null; text: string; image: string | null;
  contact: Contact | null; createdAt: string; likes: number; liked: boolean; example?: boolean;
};
export type NewPost = { kind: PostKind; title: string | null; text: string; zoneId: string | null; image: string | null; contact: Contact | null };
export type PostPage = { items: Post[]; nextCursor: string | null };
