"use client";

import { useAuction } from "@/components/auction/AuctionContext";
import { Dialog } from "@/components/ui/dialog";
import { PlayerFace } from "@/components/ui/PlayerPhoto";
import { PriceTag, Stat } from "@/components/ui/primitives";
import { RoleIcon } from "@/components/ui/RoleIcon";
import { TeamLogo } from "@/components/ui/TeamLogo";
import { getTeam } from "@/lib/design-tokens";
import { formatPrice } from "@/lib/format-price";
import { ROLE_PLURAL, ROLES, type Player, type Role } from "@/lib/players";
import { teamReport, type TeamReport } from "@/lib/results";

/** Players grouped by role with the price paid. Also used on the results page. */
export function SquadList({ report, xi }: { report: TeamReport; xi?: Player[] }) {
  if (!report.squad.length) return <p className="py-6 text-center text-soft">No players yet.</p>;
  return (
    <div className="space-y-4">
      {ROLES.filter((role) => report.roles[role]).map((role) => (
        <section key={role}>
          <h3 className="flex items-center gap-2 pb-1 font-semibold"><RoleIcon role={role} className="size-4 text-faint" />{ROLE_PLURAL[role]}<span className="font-normal text-faint">{report.roles[role]}</span></h3>
          <ul>{report.squad.filter(({ player }) => player.role === role).map(({ player, price }) => <li key={player.id} className="flex items-center gap-3 border-t border-line py-1.5"><PlayerFace player={player} team={report.teamId} size="sm" /><span className="min-w-0 flex-1 truncate">{player.name}{player.overseas && <span className="ml-2 text-[13px] text-faint">Overseas</span>}{xi?.includes(player) && <span className="ml-2 text-[13px] font-semibold text-pitch">XI</span>}</span><PriceTag amountCr={price} className="text-lg" /></li>)}</ul>
        </section>
      ))}
    </div>
  );
}

/** How a full squad usually splits. Guidance for the empty slots, not a rule. */
function slotPlan(squadMax: number): Record<Role, number> {
  const BAT = Math.round(squadMax * 0.25), WK = Math.max(2, Math.round(squadMax * 0.12)), AR = Math.round(squadMax * 0.25);
  return { BAT, WK, AR, BOWL: squadMax - BAT - WK - AR };
}

/** The squad as places to fill, so gaps are obvious at a glance. */
export function SquadBoard({ teamId }: { teamId: string }) {
  const { sales, mode, teams } = useAuction(), team = teams.find((entry) => entry.id === teamId), report = teamReport(teamId, sales, mode), plan = slotPlan(mode.squadMax);
  if (!team) return null;
  const needed = Math.max(0, mode.squadMin - team.squadCount);
  return (
    <div className="space-y-4">
      <p className="text-[13px] text-soft">{needed ? `${needed} more to reach the ${mode.squadMin}-player minimum.` : "Minimum squad reached."}</p>
      {ROLES.map((role) => {
        const bought = report.squad.filter(({ player }) => player.role === role);
        return (
          <section key={role}>
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold"><RoleIcon role={role} className="size-4 text-faint" />{ROLE_PLURAL[role]}<span className="font-normal text-faint tabular-nums">{bought.length}/{plan[role]}</span></h3>
            <ul className="grid grid-cols-6 gap-x-2 gap-y-2.5">
              {bought.map(({ player, price }) => <li key={player.id} title={`${player.name}, ${formatPrice(price)}`} className="min-w-0 animate-rise text-center"><PlayerFace player={player} team={teamId} size="md" className="mx-auto size-11" /><span className="mt-1 block truncate text-xs leading-tight">{player.name.split(" ").at(-1)}</span></li>)}
              {Array.from({ length: Math.max(0, plan[role] - bought.length) }, (_, index) => <li key={index} aria-hidden="true"><span className="mx-auto block size-11 rounded-full border border-dashed border-line-strong" /></li>)}
            </ul>
          </section>
        );
      })}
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
