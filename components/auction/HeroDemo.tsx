"use client";

import { useState } from "react";
import { Pause, Play } from "lucide-react";
import { ActivePlayerCard } from "@/components/auction/ActivePlayerCard";
import { useAuction } from "@/components/auction/AuctionContext";
import { BidSlab } from "@/components/auction/BidControls";
import { SoloProvider } from "@/components/auction/SoloProvider";
import { TeamsScoreboard } from "@/components/auction/TeamsScoreboard";
import { Button } from "@/components/ui/button";
import { createSolo } from "@/lib/solo/engine";

function Stage() {
  const { status, setPaused } = useAuction(), paused = status === "paused";
  return (
    <section aria-label="Live demo auction" className="page mt-16">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4"><div><h2 className="headline text-4xl sm:text-6xl">Watch one live</h2><p className="mt-3 text-soft">Ten AI franchises are bidding against each other in your browser right now.</p></div><Button variant="secondary" onClick={() => setPaused(!paused)}>{paused ? <Play /> : <Pause />}{paused ? "Resume" : "Pause"}</Button></div>
      <div inert className="mt-7 overflow-hidden bg-arena max-sm:-mx-4 sm:rounded-lg"><TeamsScoreboard onOpen={() => {}} /><ActivePlayerCard className="h-[480px] sm:h-[520px]" /><BidSlab trail /></div>
    </section>
  );
}

/** The real solo engine running a real auction, not a recording. */
export function HeroDemo() {
  const [initial] = useState(() => {
    const solo = createSolo({ teamId: "CSK", name: "Demo", mode: "mega_auction", opponents: 9, purse: 120, timer: 5 });
    // Nobody is playing here, so the AI runs all ten.
    return { ...solo, teams: solo.teams.map((team) => ({ ...team, isUser: false })) };
  });
  return <SoloProvider demo initial={initial} onRestart={() => {}}><Stage /></SoloProvider>;
}
