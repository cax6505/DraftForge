import type { Metadata } from "next";
import { RoomsHub } from "@/components/auction/RoomsHub";

export const metadata: Metadata = { title: "Play with friends", description: "Host a live auction for up to ten managers, or join one with a room code." };

export default function RoomsPage() {
  return <RoomsHub />;
}
