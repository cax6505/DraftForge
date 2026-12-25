"use client";

import { useSyncExternalStore } from "react";
import { CircleAlert, CircleCheck, Info } from "lucide-react";

type Tone = "info" | "success" | "error";
interface Toast { id: number; message: string; tone: Tone }

let toasts: Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const EMPTY: Toast[] = [];
const set = (value: Toast[]) => { toasts = value; listeners.forEach((listener) => listener()); };

/** Call from anywhere in the browser. Repeating the message on screen restarts it instead of stacking. */
export function toast(message: string, tone: Tone = "info") {
  const id = nextId++;
  set([...toasts.filter((entry) => entry.message !== message).slice(-2), { id, message, tone }]);
  window.setTimeout(() => set(toasts.filter((entry) => entry.id !== id)), tone === "error" ? 5000 : 3000);
}

const ICON = { info: Info, success: CircleCheck, error: CircleAlert };

export function Toaster() {
  const items = useSyncExternalStore((listener) => { listeners.add(listener); return () => listeners.delete(listener); }, () => toasts, () => EMPTY);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 top-20 z-50 flex flex-col items-center gap-2">
      {items.map(({ id, message, tone }) => {
        const Icon = ICON[tone];
        return <div key={id} className="flex max-w-md animate-rise items-center gap-2.5 rounded-md bg-stage px-4 py-3 text-sm font-medium text-on-stage shadow-floating"><Icon aria-hidden="true" className={tone === "error" ? "size-4 shrink-0 text-[#ff9a9d]" : "size-4 shrink-0 text-gold"} />{message}</div>;
      })}
    </div>
  );
}
