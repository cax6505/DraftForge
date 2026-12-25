"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAuction } from "@/components/auction/AuctionContext";
import { SquadBoard } from "@/components/auction/MySquadDrawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PriceTag } from "@/components/ui/primitives";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { TeamLogo } from "@/components/ui/TeamLogo";
import { getTeam } from "@/lib/design-tokens";
import { getPlayer } from "@/lib/players";
import { cn } from "@/lib/utils";

function BidHistory() {
  const { bids, me } = useAuction();
  return (
    <section aria-label="Bids on this player" className="flex h-56 shrink-0 flex-col border-b border-line lg:h-[36%] short:h-[32%]">
      <h2 className="flex items-baseline justify-between px-4 pt-3 pb-2 font-semibold">Bids{bids.length > 0 && <span className="text-[13px] font-normal text-faint">{bids.length} on this player</span>}</h2>
      {bids.length ? (
        <ol className="min-h-0 flex-1 overflow-y-auto">
          {[...bids].reverse().map((bid, index) => (
            <li key={bid.key} data-team={bid.teamId} className={cn("flex items-center gap-3 px-4", index === 0 ? "animate-rise bg-team py-2.5 text-team-on" : "border-b border-line py-1.5")}>
              <TeamLogo teamId={bid.teamId} size="sm" onTeam={index === 0} className={cn(index === 0 ? "size-10" : "size-7")} />
              <span className={cn("w-14 font-display leading-none font-extrabold", index === 0 ? "text-2xl" : "text-lg")}>{bid.teamId}</span>
              <span className={cn("flex-1 truncate text-[13px]", index > 0 && "text-faint")}>{bid.teamId === me ? "You" : index === 0 ? getTeam(bid.teamId)?.name : ""}</span>
              <PriceTag amountCr={bid.amount} className={index === 0 ? "text-2xl" : "text-lg text-soft"} />
            </li>
          ))}
        </ol>
      ) : <p className="px-4 text-soft">No bids yet.</p>}
    </section>
  );
}

function Sales() {
  const { sales } = useAuction();
  if (!sales.length) return <p className="text-soft">Nobody has been sold yet.</p>;
  return (
    <ul>
      {sales.slice(-40).reverse().map((sale) => {
        const player = getPlayer(sale.playerId);
        return player && <li key={sale.playerId} className="flex items-center gap-3 border-b border-line py-2 last:border-0"><TeamLogo teamId={sale.teamId} size="sm" className="size-9" /><span className="min-w-0 flex-1"><span className="block truncate leading-tight font-medium">{player.name}</span><span className="text-[13px] text-faint">{sale.teamId}</span></span><PriceTag amountCr={sale.price} className="text-xl" /></li>;
      })}
    </ul>
  );
}

export function Chat() {
  const { chat, sendChat, connection } = useAuction(), [text, setText] = useState(""), end = useRef<HTMLDivElement>(null);
  useEffect(() => { const list = end.current?.parentElement; if (list) list.scrollTop = list.scrollHeight; }, [chat.length]);
  const submit = (event: FormEvent) => { event.preventDefault(); if (!text.trim()) return; sendChat?.(text.trim()); setText(""); };
  return (
    <div className="flex h-full min-h-64 flex-col">
      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto pb-3" aria-live="polite">
        {!chat.length && <p className="py-2 text-soft">{connection === "live" ? "No messages yet. Say hello." : "Chat needs the live connection, which is not available right now."}</p>}
        {chat.map((message) => <p key={message.id} data-team={message.teamId ?? undefined} className="min-w-0 break-words">{message.teamId && <span className="mr-1.5 rounded-[4px] bg-team px-1.5 py-0.5 font-display text-sm font-bold text-team-on">{message.teamId}</span>}<span className="mr-2 font-semibold">{message.name}</span>{message.text}</p>)}
        <div ref={end} />
      </div>
      <form onSubmit={submit} className="flex gap-2"><Input aria-label="Message" value={text} maxLength={240} disabled={connection !== "live"} onChange={(event) => setText(event.target.value)} placeholder="Message the room" /><Button type="submit" variant="secondary" disabled={connection !== "live" || !text.trim()}>Send</Button></form>
    </div>
  );
}

type Tab = "squad" | "sales" | "chat";

export function AuctionTabs() {
  const { me, kind } = useAuction(), [tab, setTab] = useState<Tab>(me ? "squad" : "sales");
  const options: { value: Tab; label: string }[] = me ? [{ value: "squad", label: "My squad" }] : [];
  options.push({ value: "sales", label: "Sales" });
  if (kind === "room") options.push({ value: "chat", label: "Chat" });
  return (
    <aside className="flex flex-col bg-surface lg:min-h-0 lg:border-l lg:border-line">
      <BidHistory />
      <div className="px-4 pt-3"><SegmentedControl label="Auction panel" hideLabel options={options} value={tab} onChange={setTab} /></div>
      <div className="min-h-64 flex-1 px-4 pt-3 pb-4 lg:min-h-0 lg:overflow-y-auto">{tab === "squad" && me ? <SquadBoard teamId={me} /> : tab === "chat" ? <Chat /> : <Sales />}</div>
    </aside>
  );
}
