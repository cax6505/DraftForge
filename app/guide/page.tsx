import type { Metadata } from "next";
import { GuideClientContent } from "./GuideClientContent";
import { ArenaHeader } from "@/components/ui/ArenaHeader";
import { getPlayer } from "@/lib/players";

export const metadata: Metadata = { title: "Guide", description: "How bidding, purses, squad limits, unsold players and scoring work in DraftForge." };

const SECTIONS = [["bidding", "Bidding"], ["squad", "Squad rules"], ["unsold", "Unsold players"], ["solo", "Solo auctions"], ["scoring", "Scoring"], ["data", "Player data"]];

export default function GuidePage() {
  return (
    <main>
      <ArenaHeader title="How it works" team="GT" players={[getPlayer("arshdeep-singh")]} description="The whole rulebook takes about three minutes to read." />
      <div className="page pt-10">
      <div className="grid gap-10 lg:grid-cols-[200px_minmax(0,720px)]">
        <nav aria-label="On this page" className="lg:sticky lg:top-24 lg:self-start"><ul className="flex flex-wrap gap-x-5 gap-y-1 lg:flex-col">{SECTIONS.map(([id, label]) => <li key={id}><a href={`#${id}`} className="block py-1.5 font-semibold text-soft hover:text-ink">{label}</a></li>)}</ul></nav>
        <GuideClientContent />
      </div>
      </div>
    </main>
  );
}
