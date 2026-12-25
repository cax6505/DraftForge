"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu } from "@base-ui/react/menu";
import { Copy, FastForward, Gavel, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useAuction } from "@/components/auction/AuctionContext";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { toast } from "@/components/ui/toast";
import { SOUND_KEY, useStored, writeStored } from "@/lib/session";
import { cn } from "@/lib/utils";

const CONNECTION = { live: ["bg-pitch", "Live"], polling: ["bg-gold", "Live, slower updates"], offline: ["bg-signal", "Reconnecting"], local: ["bg-pitch", "Solo"] } as const;

export async function copyInvite(code: string) {
  const link = `${window.location.origin}/rooms/${code}`;
  try {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ title: "Join my auction", url: link });
    else { await navigator.clipboard.writeText(link); toast("Invite link copied.", "success"); }
  } catch (error) { if (!(error instanceof DOMException && error.name === "AbortError")) toast(`Share this code: ${code}`); }
}

const item = "flex w-full cursor-pointer items-center rounded-sm px-3 py-2.5 text-sm font-medium outline-none data-highlighted:bg-sunken";

export function AuctionHeader() {
  const { kind, code, mode, status, connection, isHost, setPaused, skip, speed, setSpeed, end } = useAuction();
  const muted = useStored(SOUND_KEY) === "off", paused = status === "paused";
  const [confirm, setConfirm] = useState<"end" | "simulate" | null>(null);
  const [dot, label] = CONNECTION[connection];
  return (
    <header className="border-b border-line bg-surface">
      <div className="flex h-14 items-center gap-2 px-4 lg:px-5">
        <Link href="/" aria-label="DraftForge home" className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-stage text-gold"><Gavel className="size-4" /></Link>
        <p className="ml-1 min-w-0 truncate font-display text-xl leading-none font-bold">{mode.label}</p>
        <p className="hidden items-center gap-1.5 text-[13px] text-soft sm:flex" role="status"><span className={cn("size-2 rounded-full", dot)} />{label}</p>
        <div className="ml-auto flex items-center gap-1">
          {code && <Button variant="secondary" size="sm" onClick={() => copyInvite(code)} aria-label={`Room code ${code}. Copy invite link`}><span className="font-mono">{code}</span><Copy /></Button>}
          {setSpeed && <Button variant="ghost" size="sm" aria-pressed={speed === 2} aria-label="Double speed" onClick={() => setSpeed(speed === 1 ? 2 : 1)} className={cn("font-mono", speed === 2 && "bg-gold-tint text-gold-ink hover:bg-gold-tint")}>{speed}x</Button>}
          <Button variant="ghost" size="icon-sm" aria-pressed={!muted} aria-label="Sound" onClick={() => writeStored(SOUND_KEY, muted ? null : "off")}>{muted ? <VolumeX /> : <Volume2 />}</Button>
          <ThemeToggle className="hidden sm:inline-flex" />
          {isHost && <Button variant="ghost" size="icon-sm" aria-label={paused ? "Resume auction" : "Pause auction"} onClick={() => setPaused(!paused)}>{paused ? <Play /> : <Pause />}</Button>}
          {isHost && (
            <Menu.Root>
              <Menu.Trigger className={buttonVariants({ variant: "secondary", size: "sm" })}>{skip ? <><FastForward /><span className="hidden sm:inline">Skip</span></> : "End"}</Menu.Trigger>
              <Menu.Portal><Menu.Positioner sideOffset={6} align="end" className="z-40"><Menu.Popup className="w-64 rounded-md border border-line bg-surface p-1.5 shadow-floating outline-none">
                {skip && <><Menu.Item className={item} onClick={() => skip("lot")}>Skip this player</Menu.Item><Menu.Item className={item} onClick={() => skip("set")}>Skip to the next set</Menu.Item><Menu.Item className={item} onClick={() => skip("shortlist")}>Skip to my next shortlisted player</Menu.Item><Menu.Item className={item} onClick={() => setConfirm("simulate")}>Simulate the rest</Menu.Item><Menu.Separator className="my-1.5 h-px bg-line" /></>}
                <Menu.Item className={cn(item, "text-signal")} onClick={() => setConfirm("end")}>End auction now</Menu.Item>
              </Menu.Popup></Menu.Positioner></Menu.Portal>
            </Menu.Root>
          )}
        </div>
      </div>
      <ConfirmDialog open={confirm === "end"} onClose={() => setConfirm(null)} onConfirm={end} danger title="End the auction?" detail={kind === "room" ? "This ends it for everyone in the room. Players not yet sold stay unsold." : "Players not yet sold stay unsold, and squads are graded as they stand."} confirmLabel="End auction" />
      <ConfirmDialog open={confirm === "simulate"} onClose={() => setConfirm(null)} onConfirm={() => skip?.("end")} title="Simulate the rest?" detail="The AI franchises bid for every player still to come. You won't buy anyone else." confirmLabel="Simulate" />
    </header>
  );
}
