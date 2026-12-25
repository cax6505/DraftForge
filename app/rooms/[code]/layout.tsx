import type { Metadata } from "next";
import { AuctionErrorBoundary } from "@/components/auction/ErrorBoundary";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  return { title: `Room ${(await params).code.toUpperCase().slice(0, 6)}`, description: "Join this live player auction.", robots: { index: false } };
}

export default function RoomLayout({ children }: { children: React.ReactNode }) {
  return <AuctionErrorBoundary>{children}</AuctionErrorBoundary>;
}
