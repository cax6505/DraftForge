"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Download, Share2 } from "lucide-react";
import { useAuction } from "@/components/auction/AuctionContext";
import { SquadList } from "@/components/auction/MySquadDrawer";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, EmptyState, PageHeader, PriceTag, Stat } from "@/components/ui/primitives";
import { RoleIcon } from "@/components/ui/RoleIcon";
import { TeamLogo } from "@/components/ui/TeamLogo";
import { toast } from "@/components/ui/toast";
import { getTeam } from "@/lib/design-tokens";
import { formatPrice } from "@/lib/format-price";
import { getPlayer, ROLE_LABEL } from "@/lib/players";
import { rankTeams, type TeamReport } from "@/lib/results";
import { cn } from "@/lib/utils";

const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;

function BestXI({ report }: { report: TeamReport }) {
  return <ol className="grid gap-x-8 sm:grid-cols-2">{report.xi.map((player, index) => <li key={player.id} className="flex items-center gap-3 border-b border-line py-2"><span className="figure w-6 text-lg text-faint">{index + 1}</span><RoleIcon role={player.role} labelled className="size-4 text-faint" /><span className="min-w-0 flex-1 truncate font-semibold">{player.name}</span>{player.overseas && <span className="text-[13px] text-faint">Overseas</span>}</li>)}</ol>;
}

export function AuctionResults() {
  const { sales, teams, mode, me, kind, code, restart } = useAuction();
  const ranked = useMemo(() => rankTeams(teams.map((team) => team.id), sales, mode), [teams, sales, mode]);
  const [open, setOpen] = useState<string | null>(null);
  const selected = ranked.find((report) => report.teamId === (open ?? me)) ?? ranked[0];
  const place = ranked.findIndex((report) => report.teamId === me) + 1, winner = ranked[0];
  const manager = (id: string) => teams.find((team) => team.id === id)?.manager ?? id;
  const again = kind === "solo" ? <Button onClick={restart}>New auction</Button> : <Link href="/rooms" className={buttonVariants()}>New auction</Link>;

  if (!sales.length || !winner) return <main className="page"><EmptyState className="py-24" title="No players were sold" detail="The auction ended before the first hammer fell." action={again} /></main>;

  const top = [...sales].sort((a, b) => b.price - a.price).slice(0, 5);
  // Compares what was paid here with the player's most recent real price.
  const steals = sales.flatMap((sale) => { const player = getPlayer(sale.playerId); return player?.price && !player.legend ? [{ ...sale, player, saved: player.price - sale.price, real: player.price }] : []; }).filter((sale) => sale.saved > 0).sort((a, b) => b.saved - a.saved).slice(0, 5);

  const share = async () => {
    const text = [`DraftForge ${mode.label.toLowerCase()} results`, ...ranked.slice(0, 5).map((report, index) => `${index + 1}. ${report.teamId} (${manager(report.teamId)}) ${report.score}/100, grade ${report.grade}`), `Record buy: ${getPlayer(top[0].playerId)?.name}, ${formatPrice(top[0].price)} to ${top[0].teamId}`, code ? `${window.location.origin}/rooms/${code}` : ""].filter(Boolean).join("\n");
    try { if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast("Results copied.", "success"); } }
    catch (error) { if (!(error instanceof DOMException && error.name === "AbortError")) toast("Your browser blocked copying.", "error"); }
  };
  const download = () => {
    const rows = [["Franchise", "Manager", "Player", "Role", "Country", "Price (Cr)"], ...sales.map((sale) => { const player = getPlayer(sale.playerId); return [sale.teamId, manager(sale.teamId), player?.name ?? "", player ? ROLE_LABEL[player.role] : "", player?.country ?? "", String(sale.price)]; })];
    // Manager names are typed by users; a leading = + - @ would run as a formula in a spreadsheet.
    const cell = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replaceAll('"', '""')}"`;
    const link = document.createElement("a"), url = URL.createObjectURL(new Blob([`\ufeff${rows.map((row) => row.map(cell).join(",")).join("\r\n")}`], { type: "text/csv" }));
    link.href = url; link.download = "draftforge-auction.csv"; link.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <main className="page pb-10">
      <PageHeader title={place === 1 ? "You won the auction" : place ? `You finished ${ordinal(place)}` : "Final standings"} description={`${sales.length} players sold for ${formatPrice(sales.reduce((sum, sale) => sum + sale.price, 0))}. Scores rate each squad's strongest legal XI, with penalties for gaps.`} action={<div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={share}><Share2 />Share</Button><Button variant="secondary" onClick={download}><Download />CSV</Button>{again}</div>} />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(320px,2fr)_minmax(0,3fr)]">
        <ol className="space-y-2" aria-label="Standings">
          {ranked.map((report, index) => (
            <li key={report.teamId}>
              <button type="button" data-team={report.teamId} aria-pressed={selected.teamId === report.teamId} onClick={() => setOpen(report.teamId)} className={cn("flex w-full items-center gap-4 rounded-md border-2 p-3 text-left transition-colors", index === 0 ? "bg-team py-5 text-team-on" : "bg-surface", selected.teamId === report.teamId ? "border-gold" : index === 0 ? "border-team" : "border-line hover:border-line-strong")}>
                <span className={cn("figure w-7 text-center", index === 0 ? "text-5xl" : "text-2xl text-faint")}>{index + 1}</span>
                {index > 0 && <TeamLogo teamId={report.teamId} />}
                <span className="min-w-0 flex-1"><span className={cn("block truncate font-display leading-none font-bold", index === 0 ? "text-3xl" : "text-xl")}>{getTeam(report.teamId)?.name}</span><span className={cn("mt-1 block truncate text-[13px]", index > 0 && "text-faint")}>{report.teamId === me ? "You" : manager(report.teamId)}, {report.squad.length} players{!report.complete && ", incomplete"}</span></span>
                <span className="text-right"><span className={cn("figure block", index === 0 ? "text-5xl" : "text-3xl")}>{report.score}</span><span className="text-[13px] font-semibold">Grade {report.grade}</span></span>
              </button>
            </li>
          ))}
        </ol>
        <div className="space-y-5">
          <Card className="p-5 sm:p-6">
            <div className="flex items-center gap-3"><TeamLogo teamId={selected.teamId} size="lg" /><h2 className="headline text-3xl sm:text-4xl">{getTeam(selected.teamId)?.name}</h2></div>
            <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4"><Stat label="Score" value={`${selected.score}/100`} /><Stat label="Spent" value={<PriceTag amountCr={selected.spent} />} /><Stat label="Squad" value={selected.squad.length} /><Stat label="Overseas" value={selected.overseas} /></dl>
            {(selected.strengths.length > 0 || selected.gaps.length > 0) && <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1.5 text-sm font-semibold">{selected.strengths.map((text) => <li key={text} className="text-pitch">{text}</li>)}{selected.gaps.map((text) => <li key={text} className="text-signal">{text}</li>)}</ul>}
            {selected.xi.length > 0 && <><h3 className="headline mt-7 mb-2 text-2xl">Best XI</h3><BestXI report={selected} /></>}
            <h3 className="headline mt-7 mb-3 text-2xl">Full squad</h3><SquadList report={selected} xi={selected.xi} />
          </Card>
          <div className="grid gap-5 sm:grid-cols-2">
            <Card className="p-5"><h2 className="headline mb-2 text-2xl">Biggest buys</h2><ol>{top.map((sale) => <li key={sale.playerId} className="flex items-center gap-3 border-t border-line py-2.5 first:border-0"><TeamLogo teamId={sale.teamId} size="sm" /><span className="min-w-0 flex-1 truncate font-semibold">{getPlayer(sale.playerId)?.name}</span><PriceTag amountCr={sale.price} className="text-xl" /></li>)}</ol></Card>
            {steals.length > 0 && <Card className="p-5"><h2 className="headline mb-2 text-2xl">Steals against real prices</h2><ol>{steals.map((sale) => <li key={sale.playerId} className="flex items-center gap-3 border-t border-line py-2.5 first:border-0"><TeamLogo teamId={sale.teamId} size="sm" /><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{sale.player.name}</span><span className="text-[13px] text-faint">Really cost {formatPrice(sale.real)}</span></span><PriceTag amountCr={sale.price} className="text-xl" /></li>)}</ol></Card>}
          </div>
        </div>
      </div>
    </main>
  );
}
