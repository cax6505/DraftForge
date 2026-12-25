import { useMemo, useSyncExternalStore } from "react";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("shortlist-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("shortlist-change", callback);
  };
}

function getSnapshot() { return localStorage.getItem("ipl_shortlist") || "[]"; }

export function useShortlist() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, () => "[]");
  return useMemo(() => {
    try { return JSON.parse(raw) as string[]; } catch { return []; }
  }, [raw]);
}

export function saveShortlist(ids: string[]) {
  localStorage.setItem("ipl_shortlist", JSON.stringify(ids));
  window.dispatchEvent(new Event("shortlist-change"));
}
