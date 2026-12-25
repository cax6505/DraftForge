"use client";

import { useState, type FormEvent } from "react";
import { Copy } from "lucide-react";
import { useAuction } from "@/components/auction/AuctionContext";
import { copyInvite } from "@/components/auction/AuctionHeader";
import { Chat } from "@/components/auction/AuctionTabs";
import { TimerPicker } from "@/components/auction/SetupFields";
import { Button } from "@/components/ui/button";
import { TeamPicker } from "@/components/ui/FranchiseCard";
import { Field, Input } from "@/components/ui/input";
import { ArenaHeader } from "@/components/ui/ArenaHeader";
import { Card, Chip } from "@/components/ui/primitives";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { TeamLogo } from "@/components/ui/TeamLogo";
import { IPL_TEAMS } from "@/lib/design-tokens";
import { faceOf } from "@/lib/photos";
import { formatPrice } from "@/lib/format-price";
import { api, RoomError, type Seat } from "@/lib/room-api";
import { NAME_KEY, saveSeat, useStored, writeStored } from "@/lib/session";

function JoinCard() {
  const { code, teams } = useAuction(), saved = useStored(NAME_KEY);
  const [typed, setTyped] = useState<string | null>(null), [team, setTeam] = useState<string | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  const name = typed ?? saved ?? "";
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return setError("Enter your name first.");
    if (!team) return setError("Pick a franchise first.");
    setBusy(true); setError(null);
    try { const seat = await api<Seat>(`/api/rooms/${code}/join`, { name, team }); writeStored(NAME_KEY, name.trim()); saveSeat(seat); }
    catch (problem) { setError(problem instanceof RoomError ? problem.message : "Something went wrong. Try again."); }
    setBusy(false);
  };
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="headline mb-5 text-3xl">Take a seat</h2>
      <form onSubmit={submit} className="space-y-5">
        <Field label="Your name"><Input value={name} maxLength={24} autoComplete="nickname" onChange={(event) => setTyped(event.target.value)} /></Field>
        <TeamPicker value={team} onChange={setTeam} taken={Object.fromEntries(teams.map((entry) => [entry.id, entry.manager]))} />
        {error && <p role="alert" className="text-sm text-signal">{error}</p>}
        <Button type="submit" size="lg" className="w-full" loading={busy}>Join auction</Button>
      </form>
    </Card>
  );
}

function HostControls() {
  const { teams, timer, isPrivate, start, updateRoom } = useAuction(), [starting, setStarting] = useState(false);
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="headline mb-5 text-3xl">You&apos;re the host</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <TimerPicker value={timer} onChange={(value) => void updateRoom?.({ timer: value })} />
        <SegmentedControl label="Who can find this room" value={isPrivate ? "private" : "public"} onChange={(value) => void updateRoom?.({ isPrivate: value === "private" })} options={[{ value: "private", label: "Invite only" }, { value: "public", label: "Anyone" }]} />
      </div>
      <Button size="lg" className="mt-6 w-full" loading={starting} onClick={async () => { setStarting(true); await start?.(); setStarting(false); }}>Start the auction</Button>
      <p className="mt-2.5 text-center text-[13px] text-soft">{teams.length === 1 ? "You're the only one here. You can start alone, but there will be nobody to bid against." : `${teams.length} franchises are ready. Nobody can join after you start.`}</p>
    </Card>
  );
}

export function AuctionLobby() {
  const { code, mode, teams, me, isHost, startingPurse, timer } = useAuction();
  return (
    <main>
      <ArenaHeader title="Auction lobby" team={me} players={[faceOf(me ?? teams[0]?.id)]} description={`${mode.label}. ${formatPrice(startingPurse)} purse, ${timer}-second timer, squads of ${mode.squadMin} to ${mode.squadMax}.`} action={code && <Button variant="stage" size="lg" onClick={() => copyInvite(code)}><span className="font-mono text-2xl tracking-widest">{code}</span><Copy />Invite</Button>} />
      <div className="page grid items-start gap-5 pt-6 pb-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(320px,1fr)]">
        <div className="space-y-5">
          {!me && <JoinCard />}
          {isHost && <HostControls />}
          {me && !isHost && <Card className="p-6"><h2 className="headline text-3xl">You&apos;re in</h2><p className="mt-2 text-soft">The auction begins as soon as {teams.find((team) => team.isHost)?.manager ?? "the host"} starts it.</p></Card>}
          <Card className="p-5 sm:p-6"><h2 className="headline mb-3 text-3xl">Room chat</h2><div className="h-72"><Chat /></div></Card>
        </div>
        <Card className="p-5 sm:p-6">
          <h2 className="headline mb-3 text-3xl">{teams.length} of 10 seats filled</h2>
          <ul>{[...teams, ...IPL_TEAMS.filter((team) => !teams.some((entry) => entry.id === team.id))].map((team) => (
            <li key={team.id} className="flex h-13 items-center gap-3 border-t border-line first:border-0">
              <TeamLogo teamId={team.id} size="md" className={"manager" in team ? "" : "opacity-35"} />
              {"manager" in team ? <><span className="min-w-0 flex-1 truncate font-semibold">{team.manager}{team.id === me && <span className="font-normal text-faint"> (you)</span>}</span>{team.isHost && <Chip tone="gold">Host</Chip>}{!team.online && <Chip>Away</Chip>}</> : <span className="text-faint">Open</span>}
            </li>
          ))}</ul>
        </Card>
      </div>
    </main>
  );
}
