"use client";

import Link from "next/link";
import { useAuction } from "@/components/auction/AuctionContext";
import { AuctionLobby } from "@/components/auction/AuctionLobby";
import { AuctionResults } from "@/components/auction/AuctionResults";
import { AuctionRoom } from "@/components/auction/AuctionRoom";
import { RoomProvider, type RoomFallbackProps } from "@/components/auction/RoomProvider";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState, Skeleton } from "@/components/ui/primitives";

/** One address for the whole auction: the screen follows the room's status, so nobody is ever redirected mid-lot. */
export function AuctionScreen() {
  const { status } = useAuction();
  return status === "waiting" ? <AuctionLobby /> : status === "completed" ? <AuctionResults /> : <AuctionRoom />;
}

function RoomFallback({ code, phase, retry }: RoomFallbackProps) {
  if (phase === "loading") return <main className="page py-10" aria-busy="true"><p className="sr-only" role="status">Loading room</p><Skeleton className="h-14 w-72" /><div className="mt-8 grid gap-5 lg:grid-cols-[1.35fr_1fr]"><Skeleton className="h-96" /><Skeleton className="h-96" /></div></main>;
  if (phase === "missing") return <main className="page"><EmptyState className="py-24" title="No room with that code" detail={`${code} may have been mistyped, or the room was removed.`} action={<Link href="/rooms" className={buttonVariants()}>Find a room</Link>} /></main>;
  return <main className="page"><EmptyState className="py-24" title="Can't reach the auction server" detail="Multiplayer needs the database, and it isn't responding. Solo auctions run in your browser and still work." action={<><Button variant="secondary" onClick={retry}>Try again</Button><Link href="/solo" className={buttonVariants()}>Play solo</Link></>} /></main>;
}

export function RoomScreen({ code }: { code: string }) {
  return <RoomProvider key={code} code={code} fallback={RoomFallback}><AuctionScreen /></RoomProvider>;
}
