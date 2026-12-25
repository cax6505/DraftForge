import type { Metadata } from "next";
import { AuctionErrorBoundary } from "@/components/auction/ErrorBoundary";
import { SoloGame } from "@/components/auction/SoloGame";

export const metadata: Metadata = { title: "Play solo", description: "Run a full player auction against up to nine AI franchises. No account and nothing to install." };

export default function SoloPage() {
  return <AuctionErrorBoundary><SoloGame /></AuctionErrorBoundary>;
}
