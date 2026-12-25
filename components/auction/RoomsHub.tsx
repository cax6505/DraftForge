"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { ModePicker, PursePicker, TimerPicker } from "@/components/auction/SetupFields";
import { Button, buttonVariants } from "@/components/ui/button";
import { TeamPicker } from "@/components/ui/FranchiseCard";
import { Field, Input } from "@/components/ui/input";
import { ArenaHeader } from "@/components/ui/ArenaHeader";
import { Card, Chip, Skeleton } from "@/components/ui/primitives";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { TeamLogo } from "@/components/ui/TeamLogo";
import { DEFAULT_MODE, DEFAULT_PURSE, DEFAULT_TIMER, getMode, type ModeId } from "@/lib/auction-engine";
import { getPlayer } from "@/lib/players";
import { api, RoomError, type OpenRoom, type Seat } from "@/lib/room-api";
import { NAME_KEY, saveSeat, useStored, writeStored } from "@/lib/session";

const message = (error: unknown) => (error instanceof RoomError ? error.message : "Something went wrong. Try again.");
const down = (error: unknown) => error instanceof RoomError && ["unreachable", "not_configured"].includes(error.reason);

export function JoinByCode({ className }: { className?: string }) {
  const router = useRouter(), [code, setCode] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (code.length !== 6) return setError("Room codes have 6 characters.");
    setBusy(true); setError(null);
    try { await api(`/api/rooms/${code}`); router.push(`/rooms/${code}`); } catch (problem) { setError(message(problem)); setBusy(false); }
  };
  // Accepts a pasted invite link as well as the bare code.
  const change = (value: string) => { setError(null); setCode((value.match(/rooms\/([a-z0-9]{6})/i)?.[1] ?? value.replace(/[^a-z0-9]/gi, "").slice(0, 6)).toUpperCase()); };
  return (
    <form onSubmit={submit} className={className}>
      <Field label="Room code" error={error}><span className="flex gap-2"><Input value={code} onChange={(event) => change(event.target.value)} placeholder="6 characters" autoCapitalize="characters" autoComplete="off" spellCheck={false} className="min-w-0 font-mono uppercase placeholder:font-sans placeholder:normal-case" /><Button type="submit" variant="secondary" loading={busy}>Join</Button></span></Field>
    </form>
  );
}

function HostForm() {
  const router = useRouter(), saved = useStored(NAME_KEY);
  const [typed, setTyped] = useState<string | null>(null), [team, setTeam] = useState<string | null>(null), [mode, setMode] = useState<ModeId>(DEFAULT_MODE);
  const [purse, setPurse] = useState(DEFAULT_PURSE), [timer, setTimer] = useState(DEFAULT_TIMER), [access, setAccess] = useState<"private" | "public">("private"), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  const name = typed ?? saved ?? "";
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return setError("Enter your name first.");
    if (!team) return setError("Pick a franchise first.");
    setBusy(true); setError(null);
    try {
      const seat = await api<Seat>("/api/rooms", { name, team, mode, purse, timer, isPrivate: access === "private" });
      writeStored(NAME_KEY, name.trim()); saveSeat(seat); router.push(`/rooms/${seat.code}`);
    } catch (problem) { setError(message(problem)); setBusy(false); }
  };
  return (
    <Card className="p-5 sm:p-7">
      <h2 className="headline mb-6 text-3xl">Host an auction</h2>
      <form onSubmit={submit} className="space-y-6">
        <Field label="Your name"><Input value={name} maxLength={24} autoComplete="nickname" onChange={(event) => setTyped(event.target.value)} /></Field>
        <TeamPicker value={team} onChange={setTeam} />
        <ModePicker value={mode} onChange={setMode} />
        <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2"><PursePicker value={purse} onChange={setPurse} /><TimerPicker value={timer} onChange={setTimer} /></div>
        <SegmentedControl label="Who can find this room" value={access} onChange={setAccess} options={[{ value: "private", label: "Only people I invite" }, { value: "public", label: "Anyone" }]} />
        {error && <p role="alert" className="text-sm text-signal">{error}</p>}
        <Button type="submit" size="lg" className="w-full" loading={busy}>Create room</Button>
      </form>
    </Card>
  );
}

function OpenRooms() {
  const [state, setState] = useState<{ rooms: OpenRoom[] | null; error: string | null; offline: boolean }>({ rooms: null, error: null, offline: false }), [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try { setState({ rooms: (await api<{ rooms: OpenRoom[] }>("/api/rooms")).rooms, error: null, offline: false }); }
    catch (problem) { setState({ rooms: null, error: message(problem), offline: down(problem) }); }
  }, []);
  useEffect(() => {
    const first = window.setTimeout(load, 0), timer = window.setInterval(() => { if (document.visibilityState === "visible") void load(); }, 15000);
    return () => { window.clearTimeout(first); window.clearInterval(timer); };
  }, [load]);
  const { rooms, error, offline } = state;
  return (
    <Card className="p-5">
      <div className="mb-2 flex items-center justify-between"><h2 className="headline text-3xl">Open rooms</h2><Button variant="ghost" size="icon-sm" aria-label="Refresh open rooms" loading={busy} onClick={async () => { setBusy(true); await load(); setBusy(false); }}><RefreshCw /></Button></div>
      {error ? <div role="alert" className="py-3"><p className="text-soft">{error}</p>{offline && <Link href="/solo" className={buttonVariants({ className: "mt-4" })}>Play solo</Link>}</div>
        : !rooms ? <div className="space-y-2 pt-2"><Skeleton className="h-14" /><Skeleton className="h-14" /></div>
          : !rooms.length ? <p className="py-3 text-soft">No public rooms right now. Host one and choose &ldquo;Anyone&rdquo; to have it listed here.</p>
            : <ul>{rooms.map((room) => <li key={room.code} className="border-t border-line first:border-0"><Link href={`/rooms/${room.code}`} className="-mx-2 block rounded-sm px-2 py-3 hover:bg-sunken"><span className="flex items-center justify-between gap-3"><span className="truncate font-semibold">{room.host}&apos;s {getMode(room.mode).label.toLowerCase()}</span><Chip tone={room.status === "waiting" ? "success" : "neutral"}>{room.status === "waiting" ? `${10 - room.teams.length} seats open` : "Watch"}</Chip></span><span className="mt-2 flex flex-wrap gap-1">{room.teams.map((id) => <TeamLogo key={id} teamId={id} size="sm" />)}</span></Link></li>)}</ul>}
    </Card>
  );
}

export function RoomsHub() {
  return (
    <main>
      <ArenaHeader title="Play with friends" team="DC" players={["rishabh-pant", "ravindra-jadeja", "sanju-samson"].map((id) => getPlayer(id))} description="Up to ten managers bid live in one room. Share the code, pick a franchise each and start when everyone is in." />
      <div className="page grid pt-6 pb-10 items-start gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(320px,1fr)]"><HostForm /><div className="space-y-5 max-lg:order-first"><Card className="p-5"><h2 className="headline mb-4 text-3xl">Have a code?</h2><JoinByCode /></Card><OpenRooms /></div></div>
    </main>
  );
}
