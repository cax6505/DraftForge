"use client";

import { useAuction } from "@/components/auction/AuctionContext";
import { Dialog } from "@/components/ui/dialog";
import { PriceTag, Stat } from "@/components/ui/primitives";
import { RoleIcon } from "@/components/ui/RoleIcon";
import { TeamLogo } from "@/components/ui/TeamLogo";
import { getTeam } from "@/lib/design-tokens";
import { ROLE_PLURAL, ROLES, type Player } from "@/lib/players";
import { teamReport, type TeamReport } from "@/lib/results";

/** Players grouped by role with the price paid. Also used on the results page. */
export function SquadList({ report, xi }: { report: TeamReport; xi?: Player[] }) {
  if (!report.squad.length) return <p className="py-6 text-center text-soft">No players yet.</p>;
  return (
    <div className="space-y-4">
      {ROLES.filter((role) => report.roles[role]).map((role) => (
        <section key={role}>
          <h3 className="flex items-center gap-2 pb-1 font-semibold"><RoleIcon role={role} className="size-4 text-faint" />{ROLE_PLURAL[role]}<span className="font-normal text-faint">{report.roles[role]}</span></h3>
          <ul>{report.squad.filter(({ player }) => player.role === role).map(({ player, price }) => <li key={player.id} className="flex items-baseline justify-between gap-3 border-t border-line py-1.5"><span className="min-w-0 truncate">{player.name}{player.overseas && <span className="ml-2 text-[13px] text-faint">Overseas</span>}{xi?.includes(player) && <span className="ml-2 text-[13px] font-semibold text-pitch">XI</span>}</span><PriceTag amountCr={price} className="text-lg" /></li>)}</ul>
        </section>
      ))}
    </div>
  );
}

export function SquadSummary({ teamId }: { teamId: string }) {
  const { sales, mode, teams } = useAuction(), team = teams.find((entry) => entry.id === teamId), report = teamReport(teamId, sales, mode);
  if (!team) return null;
  const needed = Math.max(0, mode.squadMin - team.squadCount);
  return (
    <>
      <dl className="mb-3 grid grid-cols-3 gap-3 rounded-md bg-sunken p-4"><Stat label="Purse left" value={<PriceTag amountCr={team.purse} />} /><Stat label="Squad" value={`${team.squadCount}/${mode.squadMax}`} /><Stat label="Overseas" value={`${team.overseasCount}/${mode.overseasMax}`} /></dl>
      <p className="mb-4 text-[13px] text-soft">{needed ? `${needed} more to reach the ${mode.squadMin}-player minimum.` : "Minimum squad reached."}</p>
      <SquadList report={report} />
    </>
  );
}

export default function SquadDrawer({ teamId, onClose }: { teamId: string | null; onClose: () => void }) {
  const { teams } = useAuction(), manager = teams.find((team) => team.id === teamId)?.manager;
  return <Dialog variant="drawer" open={teamId !== null} onClose={onClose} title={`${getTeam(teamId)?.name ?? "Franchise"} squad`} header={teamId && <div className="flex items-center gap-3"><TeamLogo teamId={teamId} size="lg" /><div><h2 className="font-display text-2xl leading-none font-bold">{getTeam(teamId)?.name}</h2><p className="mt-1 text-[13px] text-faint">{manager}</p></div></div>}>{teamId && <SquadSummary teamId={teamId} />}</Dialog>;
}
