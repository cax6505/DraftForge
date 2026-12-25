"use client";

import { useEffect, useMemo, useReducer, type ReactNode } from "react";
import { AuctionContextProvider, type AuctionActions, type AuctionView } from "@/components/auction/AuctionContext";
import { toast } from "@/components/ui/toast";
import { getMode } from "@/lib/auction-engine";
import { getPlayer } from "@/lib/players";
import { SOLO_KEY, writeStored } from "@/lib/session";
import { useShortlist } from "@/lib/shortlist";
import type { SoloState } from "@/lib/solo/engine";
import { nextEvent, openTable, tableReducer } from "@/lib/solo/table";

interface Props { initial: SoloState; onRestart: () => void; children: ReactNode; /** The home page demo: nothing is saved, and it resumes by itself when the tab returns. */ demo?: boolean }

/** Runs an auction against AI franchises entirely in the browser, saving as it goes. */
export function SoloProvider({ initial, onRestart, children, demo = false }: Props) {
  const me = initial.teams.find((team) => team.isUser)!.id;
  const [table, dispatch] = useReducer(tableReducer, null, () => openTable(initial, me, Date.now()));
  const shortlist = useShortlist();
  const { solo } = table;

  useEffect(() => {
    const event = nextEvent(table, Date.now(), Math.random());
    if (!event) return;
    const timer = window.setTimeout(() => dispatch({ type: event.type, now: Date.now() }), event.wait);
    return () => window.clearTimeout(timer);
  }, [table]);

  useEffect(() => { if (!demo) writeStored(SOLO_KEY, JSON.stringify(solo)); }, [solo, demo]);

  // A hidden tab should not keep spending the room's money.
  useEffect(() => {
    const hide = () => { if (document.visibilityState === "hidden") dispatch({ type: "pause", now: Date.now() }); else if (demo) dispatch({ type: "resume", now: Date.now() }); };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, [demo]);

  const actions = useMemo<AuctionActions>(() => ({
    placeBid: (amount) => dispatch({ type: "bid", amount, now: Date.now() }),
    pass: () => dispatch({ type: "pass", now: Date.now() }),
    setPaused: (paused) => dispatch({ type: paused ? "pause" : "resume", now: Date.now() }),
    setSpeed: (speed) => dispatch({ type: "speed", speed, now: Date.now() }),
    end: () => dispatch({ type: "end", now: Date.now() }),
    skip: (to) => {
      if (to === "shortlist" && !solo.queue.slice(1).some((lot) => shortlist.includes(lot.playerId))) { toast("None of the players still to come are on your shortlist."); return; }
      dispatch({ type: "skip", to, shortlist, now: Date.now() });
    },
    restart: onRestart,
  }), [onRestart, shortlist, solo.queue]);

  const view = useMemo<AuctionView>(() => {
    const player = getPlayer(solo.queue[0]?.playerId), mode = getMode(solo.mode);
    return {
      kind: "solo", status: solo.finished ? "completed" : table.paused ? "paused" : "live", connection: "local", code: null, mode, timer: solo.timer, startingPurse: solo.startingPurse, isPrivate: true, me: demo ? null : me, isHost: true,
      // Nobody plays the user franchise in the demo, so it is left out.
      teams: solo.teams.filter((team) => !demo || !team.isUser).map((team) => ({ id: team.id, manager: team.manager, isHost: team.isUser, isBot: !team.isUser, online: true, purse: team.purse, squadCount: team.players.length, overseasCount: team.overseas })),
      lot: player && !solo.finished ? { player, set: solo.queue[0].set, number: solo.lotNumber, total: solo.totalLots, round: solo.round } : null,
      bid: solo.bid, leader: solo.leader, bids: solo.bids.map((bid, index) => ({ key: `${solo.lotNumber}-${index}`, ...bid })),
      startsAt: table.paused || solo.finished ? null : table.startsAt, endsAt: table.paused || solo.finished ? null : table.endsAt,
      sales: solo.sales, last: solo.last, passed: table.passed, pending: false, speed: table.speed, chat: [],
    };
  }, [solo, table.paused, table.passed, table.speed, table.startsAt, table.endsAt, me, demo]);

  const value = useMemo(() => ({ ...view, ...actions }), [view, actions]);
  return <AuctionContextProvider value={value}>{children}</AuctionContextProvider>;
}

