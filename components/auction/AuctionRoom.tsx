"use client";

import { useEffect, useState } from "react";
import { ActivePlayerCard } from "@/components/auction/ActivePlayerCard";
import { AuctionHeader } from "@/components/auction/AuctionHeader";
import { AuctionSounds, StatusBanner } from "@/components/auction/AuctionOverlays";
import { AuctionTabs } from "@/components/auction/AuctionTabs";
import { BidControls, BidSlab } from "@/components/auction/BidControls";
import SquadDrawer from "@/components/auction/MySquadDrawer";
import { TeamsScoreboard } from "@/components/auction/TeamsScoreboard";
import { IPL_TEAMS } from "@/lib/design-tokens";

/**
 * The live auction screen: one arena with the numbers docked under it.
 * Fills the viewport on wide screens. On phones the stage, bid and controls fill the first screen and the rest scrolls.
 */
export function AuctionRoom() {
  const [squad, setSquad] = useState<string | null>(null);
  // Fetch the big logos up front, so a new leader's is on stage the moment they bid.
  useEffect(() => { for (const team of IPL_TEAMS) new Image().src = `/logos/${team.id.toLowerCase()}.svg`; }, []);
  return (
    <div data-immersive className="pb-[138px] lg:grid lg:h-dvh lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[auto_minmax(0,1fr)] lg:pb-0 xl:grid-cols-[minmax(0,1fr)_380px]">
      <AuctionSounds />
      <div className="flex h-[calc(100dvh-138px)] min-h-[460px] flex-col lg:contents">
        <div className="shrink-0 lg:col-span-2"><AuctionHeader /><StatusBanner /><TeamsScoreboard onOpen={setSquad} /></div>
        <main className="flex min-h-0 min-w-0 flex-1 flex-col"><ActivePlayerCard className="min-h-0 flex-1" /><BidSlab /><BidControls /></main>
      </div>
      <AuctionTabs />
      <SquadDrawer teamId={squad} onClose={() => setSquad(null)} />
    </div>
  );
}
