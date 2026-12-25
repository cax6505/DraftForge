import type { Metadata } from "next";
import { ClientDashboard } from "@/components/players/ClientDashboard";
import { PageHeader } from "@/components/ui/primitives";
import { PLAYERS } from "@/lib/players";

export const metadata: Metadata = { title: "Players", description: "Every IPL 2027 squad, recently released players and retired greats, with career numbers and price history." };

export default function PlayersPage() {
  const squads = PLAYERS.filter((player) => player.team).length;
  return (
    <main className="page">
      <PageHeader title="Players" description={`${PLAYERS.length} players: all ${squads} in the IPL 2027 squads, plus recent releases and retired greats. Star the ones you want and the auction will flag them for you.`} />
      <ClientDashboard />
    </main>
  );
}
