"use client";

import { useSyncExternalStore } from "react";
import type { Seat } from "@/lib/room-api";

/** localStorage as a React store: safe during server rendering, shared between tabs, and quiet when storage is blocked. */
const EVENT = "draftforge-storage";
export function readStored(key: string): string | null { try { return localStorage.getItem(key); } catch { return null; } }
export function writeStored(key: string, value: string | null) {
  try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch { /* private mode or full: the app keeps working without it */ }
  window.dispatchEvent(new Event(EVENT));
}
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback); window.addEventListener(EVENT, callback);
  return () => { window.removeEventListener("storage", callback); window.removeEventListener(EVENT, callback); };
}
export const useStored = (key: string) => useSyncExternalStore(subscribe, () => readStored(key), () => null);

export const NAME_KEY = "draftforge:name";
export const SOUND_KEY = "draftforge:sound";
export const SOLO_KEY = "draftforge:solo";
const seatKey = (code: string) => `draftforge:seat:${code.toUpperCase()}`;
export const saveSeat = (seat: Seat) => writeStored(seatKey(seat.code), JSON.stringify(seat));
export const clearSeat = (code: string) => writeStored(seatKey(code), null);
export const useSeatJson = (code: string) => useStored(seatKey(code));
export function parseSeat(json: string | null): Seat | null { try { return json ? (JSON.parse(json) as Seat) : null; } catch { return null; } }
