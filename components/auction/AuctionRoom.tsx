"use client";

import { useState } from "react";
import { ActivePlayerCard } from "@/components/auction/ActivePlayerCard";
import { AuctionHeader } from "@/components/auction/AuctionHeader";
import { AuctionSounds, StatusBanner } from "@/components/auction/AuctionOverlays";
import { AuctionTabs } from "@/components/auction/AuctionTabs";
import { BidControls, BidSlab } from "@/components/auction/BidControls";
import SquadDrawer from "@/components/auction/MySquadDrawer";
import { TeamsScoreboard } from "@/components/auction/TeamsScoreboard";

/** The live auction screen. Fills the viewport on wide screens; stacks and scrolls on phones. */
export function AuctionRoom() {
  const [squad, setSquad] = useState<string | null>(null);
  return (
    <div data-immersive className="flex min-h-dvh flex-col pb-40 lg:h-dvh lg:pb-0">
      <AuctionHeader /><StatusBanner /><AuctionSounds />
      <div className="grid flex-1 gap-3 p-4 lg:min-h-0 lg:grid-cols-[216px_minmax(0,1fr)_320px] lg:gap-4 lg:p-5 xl:grid-cols-[232px_minmax(0,1fr)_380px]">
        <div className="order-3 min-w-0 lg:order-none lg:flex lg:min-h-0 lg:flex-col"><TeamsScoreboard onOpen={setSquad} /></div>
        <main className="flex min-w-0 flex-col gap-3 lg:min-h-0 lg:gap-4 lg:overflow-y-auto [&>section]:lg:shrink-0 [&>section:first-child]:lg:grow"><ActivePlayerCard /><BidSlab /><BidControls /></main>
        <div className="order-4 min-w-0 lg:order-none lg:flex lg:min-h-0 lg:flex-col [&>aside]:lg:flex-1"><AuctionTabs /></div>
      </div>
      <SquadDrawer teamId={squad} onClose={() => setSquad(null)} />
    </div>
  );
}
