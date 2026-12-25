import type { Metadata } from "next";
import { ClientDashboard } from "@/components/players/ClientDashboard";
import { ArenaHeader } from "@/components/ui/ArenaHeader";
import { getTeam } from "@/lib/design-tokens";
import { getPlayer, PLAYERS } from "@/lib/players";

export const metadata: Metadata = { title: "Players", description: "Every IPL 2027 squad, recently released players and retired greats, with career numbers and price history." };

export default async function PlayersPage({ searchParams }: PageProps<"/players">) {
  const { squad } = await searchParams;
  const squads = PLAYERS.filter((player) => player.team).length;
  return (
    <main>
      <ArenaHeader title="Players" team="MI" players={["shubman-gill", "hardik-pandya", "yashasvi-jaiswal"].map((id) => getPlayer(id))} description={`${PLAYERS.length} players: all ${squads} in the IPL 2027 squads, plus recent releases and retired greats. Star the ones you want and the auction will flag them for you.`} />
      <div className="page pt-6"><ClientDashboard squad={getTeam(typeof squad === "string" ? squad : null)?.id ?? null} /></div>
    </main>
  );
}
