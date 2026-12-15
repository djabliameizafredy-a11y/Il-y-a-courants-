"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { NewZone, Service, Zone } from "@/types";
import { api } from "@/lib/api";
import { applyVote } from "@/lib/status";

export type Mode = "light" | "dark" | "auto";
type Ctx = {
  zones: Zone[] | null; error: boolean; refresh: () => Promise<void>;
  vote: (z: Zone, s: Service, v: boolean) => Promise<"ok" | "limit" | "error">;
  addZone: (n: NewZone, force?: boolean) => Promise<Zone>;
  mode: Mode; setMode: (m: Mode) => void; dark: boolean;
  toast: string; say: (t: string) => void;
  mine: string | null; setMine: (id: string | null) => void;
};
const C = createContext<Ctx>(null!);
export const useApp = () => useContext(C);

export function AppProvider({ children }: { children: ReactNode }) {
  const [zones, setZones] = useState<Zone[] | null>(null);
  const [error, setError] = useState(false);
  const [mode, setModeState] = useState<Mode>("light");
  const [sys, setSys] = useState(false);
  const [toast, setToast] = useState("");
  const [mine, setMineState] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try { setZones(await api.listZones()); setError(false); } catch { setError(true); }
  }, []);

  // Actualisation toutes les 45 s tant que l'onglet est visible, et au retour sur l'app.
  useEffect(() => {
    refresh();
    const tick = () => document.visibilityState === "visible" && refresh();
    const id = setInterval(tick, 45000);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", tick); };
  }, [refresh]);

  useEffect(() => {
    const m = matchMedia("(prefers-color-scheme: dark)");
    setSys(m.matches);
    const f = () => setSys(m.matches);
    m.addEventListener("change", f);
    try { const s = localStorage.getItem("yac_theme") as Mode | null; if (s) setModeState(s); setMineState(localStorage.getItem("yac_mine")); } catch {}
    return () => m.removeEventListener("change", f);
  }, []);

  const dark = mode === "dark" || (mode === "auto" && sys);
  useEffect(() => {
    const d = document.documentElement;
    if (mode === "auto") d.removeAttribute("data-theme"); else d.setAttribute("data-theme", mode);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0a0a0a" : "#fffcf5");
  }, [mode, dark]);
  const setMode = (m: Mode) => { setModeState(m); try { localStorage.setItem("yac_theme", m); } catch {} };

  const setMine = (id: string | null) => { setMineState(id); try { id ? localStorage.setItem("yac_mine", id) : localStorage.removeItem("yac_mine"); } catch {} };

  const say = useCallback((t: string) => { setToast(t); setTimeout(() => setToast(""), 2300); }, []);

  const vote: Ctx["vote"] = async (z, service, v) => {
    setZones((cur) => cur && cur.map((x) => (x.id === z.id ? applyVote(x, service, v) : x)));
    try {
      const upd = await api.vote(z.id, service, v);
      setZones((cur) => cur && cur.map((x) => (x.id === upd.id ? upd : x)));
      return "ok";
    } catch (e: unknown) {
      await refresh();
      return (e as { status?: number })?.status === 429 ? "limit" : "error";
    }
  };
  const addZone: Ctx["addZone"] = async (n, force) => {
    const z = await api.createZone(n, force);
    setZones((cur) => [...(cur ?? []), z]);
    return z;
  };

  const value = useMemo(() => ({ zones, error, refresh, vote, addZone, mode, setMode, dark, toast, say, mine, setMine }), [zones, error, mode, dark, toast, mine]); // eslint-disable-line react-hooks/exhaustive-deps
  return <C.Provider value={value}>{children}</C.Provider>;
}
