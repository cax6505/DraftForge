import type { Metadata } from "next";
import { AuctionErrorBoundary } from "@/components/auction/ErrorBoundary";
import { SoloGame } from "@/components/auction/SoloGame";
import { isModeId } from "@/lib/auction-engine";

export const metadata: Metadata = { title: "Play solo", description: "Run a full player auction against up to nine AI franchises. No account and nothing to install." };

export default async function SoloPage({ searchParams }: PageProps<"/solo">) {
  const { mode } = await searchParams;
  return <AuctionErrorBoundary><SoloGame startMode={isModeId(mode) ? mode : "quick_draft"} /></AuctionErrorBoundary>;
}
