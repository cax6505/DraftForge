import type { Metadata } from "next";
import { ArenaHeader } from "@/components/ui/ArenaHeader";
import { PlayerFace } from "@/components/ui/PlayerPhoto";
import credits from "@/lib/data/photo-credits.json";
import { getPlayer } from "@/lib/players";

export const metadata: Metadata = { title: "Photo credits", description: "Photographers and licences for every player photo used in DraftForge." };

interface Credit { name: string; artist: string; license: string; licenseUrl: string; source: string }

export default function CreditsPage() {
  const list = Object.entries(credits as Record<string, Credit>).sort(([, a], [, b]) => a.name.localeCompare(b.name));
  return (
    <main>
      <ArenaHeader title="Photo credits" description="Player photos come from Wikimedia Commons under free licences. Each one was cut out from its background and cropped. Cut-outs of share-alike photos carry the same licence as the original." />
      <ul className="page grid gap-x-8 pt-6 sm:grid-cols-2 lg:grid-cols-3">
        {list.map(([id, credit]) => {
          const player = getPlayer(id);
          return player && (
            <li key={id} className="flex min-w-0 items-center gap-3 border-b border-line py-3">
              <PlayerFace player={player} team={player.team} size="md" />
              <p className="min-w-0 text-sm"><a href={credit.source} target="_blank" rel="noreferrer" className="block truncate text-base font-semibold underline-offset-2 hover:underline">{credit.name}</a><span className="block truncate text-soft">{credit.artist}</span>{credit.licenseUrl ? <a href={credit.licenseUrl} target="_blank" rel="license noreferrer" className="text-faint underline underline-offset-2">{credit.license}</a> : <span className="text-faint">{credit.license}</span>}</p>
            </li>
          );
        })}
      </ul>
      <p className="page pt-8 text-sm text-soft">Players without a freely licensed photo are shown as a team shirt. The players pictured have not endorsed this project.</p>
    </main>
  );
}
