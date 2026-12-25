"use client";

import { useMemo, useState, type FormEvent } from "react";
import { AuctionScreen } from "@/components/auction/RoomScreen";
import { ModePicker, PursePicker, TimerPicker } from "@/components/auction/SetupFields";
import { SoloProvider } from "@/components/auction/SoloProvider";
import { Button } from "@/components/ui/button";
import { TeamPicker } from "@/components/ui/FranchiseCard";
import { Field, Input } from "@/components/ui/input";
import { ArenaHeader } from "@/components/ui/ArenaHeader";
import { Card } from "@/components/ui/primitives";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { TeamLogo } from "@/components/ui/TeamLogo";
import { getTeam } from "@/lib/design-tokens";
import { DEFAULT_PURSE, DEFAULT_TIMER, getMode, type ModeId } from "@/lib/auction-engine";
import { faceOf, MODE_POSTER } from "@/lib/photos";
import { getPlayer } from "@/lib/players";
import { NAME_KEY, SOLO_KEY, useStored, writeStored } from "@/lib/session";
import { createSolo, type SoloState } from "@/lib/solo/engine";

/** Ignores saves from older versions, or ones naming players no longer in the dataset. */
function parseSave(json: string | null): SoloState | null {
  try {
    const save = json ? (JSON.parse(json) as SoloState) : null;
    return save?.version === 2 && save.teams.some((team) => team.isUser) && [...save.queue, ...save.sales].every((entry) => getPlayer(entry.playerId)) ? save : null;
  } catch { return null; }
}

function Setup({ onPlay, startMode }: { onPlay: (state: SoloState) => void; startMode: ModeId }) {
  const savedName = useStored(NAME_KEY), saveJson = useStored(SOLO_KEY), save = useMemo(() => parseSave(saveJson), [saveJson]);
  const [typed, setTyped] = useState<string | null>(null), [team, setTeam] = useState<string | null>(null), [mode, setMode] = useState<ModeId>(startMode);
  const [opponents, setOpponents] = useState(9), [purse, setPurse] = useState(DEFAULT_PURSE), [timer, setTimer] = useState(DEFAULT_TIMER), [error, setError] = useState(false);
  const mine = save?.teams.find((entry) => entry.isUser);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!team) return setError(true);
    const name = (typed ?? savedName ?? "").trim() || "You";
    if (name !== "You") writeStored(NAME_KEY, name);
    onPlay(createSolo({ teamId: team, name, mode, opponents, purse, timer }));
  };

  return (
    <main>
      <ArenaHeader title={getTeam(team)?.name ?? "Solo auction"} team={team ?? MODE_POSTER[mode].team} players={[faceOf(team) ?? MODE_POSTER[mode].player]} description="You against AI franchises, each with its own purse, plan and temperament. Your auction is saved in this browser as you play." />
      <div className="page max-w-5xl pt-6 pb-10">
      {save && mine && (
        <Card data-team={mine.id} className="mb-5 flex flex-wrap items-center gap-4 bg-team-soft p-4">
          <TeamLogo teamId={mine.id} size="lg" />
          <p className="min-w-0 flex-1"><span className="block font-semibold">{save.finished ? "Your last auction has finished" : `Unfinished ${getMode(save.mode).label.toLowerCase()}`}</span><span className="text-sm text-soft">{save.finished ? `${mine.players.length} players bought` : `Lot ${save.lotNumber} of ${save.totalLots}, ${mine.players.length} players bought`}</span></p>
          <Button variant={save.finished ? "secondary" : "primary"} onClick={() => onPlay(save)}>{save.finished ? "See results" : "Resume"}</Button>
        </Card>
      )}
      <Card className="p-5 sm:p-7">
        <form onSubmit={submit} className="space-y-7">
          <TeamPicker value={team} onChange={(id) => { setTeam(id); setError(false); }} />
          {error && <p role="alert" className="-mt-5 text-sm text-signal">Pick a franchise to continue.</p>}
          <ModePicker value={mode} onChange={setMode} />
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <Field label="Your name" hint="Optional"><Input value={typed ?? savedName ?? ""} maxLength={24} autoComplete="nickname" onChange={(event) => setTyped(event.target.value)} /></Field>
            <SegmentedControl label="AI opponents" value={opponents} onChange={setOpponents} options={[3, 5, 7, 9].map((count) => ({ value: count, label: String(count) }))} />
            <PursePicker value={purse} onChange={setPurse} />
            <TimerPicker value={timer} onChange={setTimer} />
          </div>
          <Button type="submit" size="lg" className="w-full">Start auction</Button>
          {save && !save.finished && <p className="-mt-4 text-center text-[13px] text-faint">Starting a new auction replaces the unfinished one.</p>}
        </form>
      </Card>
      </div>
    </main>
  );
}

export function SoloGame({ startMode }: { startMode: ModeId }) {
  const [game, setGame] = useState<{ state: SoloState; id: number } | null>(null);
  const play = (state: SoloState) => { setGame((current) => ({ state, id: (current?.id ?? 0) + 1 })); window.scrollTo(0, 0); };
  if (!game) return <Setup onPlay={play} startMode={startMode} />;
  return <SoloProvider key={game.id} initial={game.state} onRestart={() => setGame(null)}><AuctionScreen /></SoloProvider>;
}
