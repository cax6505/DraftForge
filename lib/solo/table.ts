/** Turns the pure solo engine into a paced auction: who acts next, and when. */
import { botBid, endSolo, hammer, placeBid, resolveLot, simulateToEnd, willingBots, type SoloState } from "@/lib/solo/engine";

export interface Table { solo: SoloState; me: string; paused: boolean; passed: boolean; speed: 1 | 2; startsAt: number; endsAt: number }
export type TableEvent = { now: number } & (
  | { type: "bid"; amount?: number } | { type: "bot" } | { type: "hammer" } | { type: "pass" } | { type: "pause" } | { type: "resume" } | { type: "end" }
  | { type: "speed"; speed: 1 | 2 } | { type: "skip"; to: "lot" | "set" | "shortlist" | "end"; shortlist?: string[] }
);

export const openTable = (solo: SoloState, me: string, now: number): Table => pace({ solo, me, paused: false, passed: false, speed: 1, startsAt: now, endsAt: now }, now, 2500);

/** Sets the clock after something happened. When no AI wants to continue and the user is done, the hammer comes down early. */
function pace(table: Table, now: number, intermission = 0): Table {
  const startsAt = now + intermission / table.speed;
  const settled = !willingBots(table.solo).length && (table.passed || table.solo.leader === table.me);
  return { ...table, startsAt, endsAt: startsAt + (settled ? (table.passed ? 700 : 2400) : table.solo.timer * 1000) / table.speed };
}

const nextLot = (table: Table, solo: SoloState, now: number, quick = false) => pace({ ...table, solo, passed: false }, now, quick ? 900 : 2200);

export function tableReducer(table: Table, event: TableEvent): Table {
  const { solo, me } = table, { now } = event;
  switch (event.type) {
    case "bid": {
      if (table.paused || now < table.startsAt) return table;
      const next = placeBid(solo, me, event.amount);
      return next === solo ? table : pace({ ...table, solo: next, passed: false }, now);
    }
    case "bot": { const next = botBid(solo); return next === solo ? table : pace({ ...table, solo: next }, now); }
    case "hammer": return nextLot(table, hammer(solo), now, table.passed);
    case "pass": return pace({ ...table, passed: true }, now, Math.max(0, table.startsAt - now));
    case "pause": return { ...table, paused: true };
    case "resume": return pace({ ...table, paused: false }, now);
    case "speed": return pace({ ...table, speed: event.speed }, now);
    case "end": return { ...table, solo: endSolo(solo), paused: false };
    case "skip": {
      if (event.to === "end") return { ...table, solo: simulateToEnd(solo), paused: false };
      const from = solo.queue[0]?.set, wanted = new Set(event.shortlist);
      let next = resolveLot(solo);
      while (!next.finished && (event.to === "set" ? next.queue[0].set === from : event.to === "shortlist" && !wanted.has(next.queue[0].playerId))) next = resolveLot(next);
      return nextLot({ ...table, paused: false }, next, now, true);
    }
  }
}

/** The next automatic event and how long to wait for it. `chance` is a random number from 0 to 1. */
export function nextEvent(table: Table, now: number, chance: number): { type: "bot" | "hammer"; wait: number } | null {
  if (table.paused || table.solo.finished) return null;
  if (!willingBots(table.solo).length) return { type: "hammer", wait: Math.max(0, table.endsAt - now) };
  const thinking = table.passed ? 220 + chance * 260 : Math.min(3400, table.solo.timer * 1000 * (0.12 + chance * 0.32));
  return { type: "bot", wait: Math.max(0, table.startsAt - now) + thinking / table.speed };
}

