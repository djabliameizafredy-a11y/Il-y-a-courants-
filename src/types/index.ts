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
