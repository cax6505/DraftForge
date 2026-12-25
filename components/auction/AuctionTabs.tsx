"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAuction } from "@/components/auction/AuctionContext";
import { SquadSummary } from "@/components/auction/MySquadDrawer";
import { UpcomingQueue } from "@/components/auction/UpcomingQueue";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PriceTag } from "@/components/ui/primitives";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { TeamLogo } from "@/components/ui/TeamLogo";
import { getPlayer } from "@/lib/players";
import { cn } from "@/lib/utils";

function Activity() {
  const { bids, sales } = useAuction();
  return (
    <div className="space-y-5">
      <section>
        <h3 className="mb-1 font-semibold">This lot</h3>
        {bids.length ? <ol>{[...bids].reverse().map((bid, index) => <li key={bid.key} className={cn("flex items-center gap-3 border-b border-line py-2 last:border-0", index === 0 && "animate-flash rounded-sm")}><TeamLogo teamId={bid.teamId} size="sm" /><span className={cn("flex-1 text-[13px]", index === 0 ? "font-semibold" : "text-faint")}>{index === 0 ? "Leads" : "Outbid"}</span><PriceTag amountCr={bid.amount} className={cn("text-xl", index > 0 && "text-soft")} /></li>)}</ol> : <p className="py-2 text-soft">Waiting for the first bid.</p>}
      </section>
      {sales.length > 0 && <section><h3 className="mb-1 font-semibold">Recent sales</h3><ul>{sales.slice(-12).reverse().map((sale) => <li key={sale.playerId} className="flex items-center gap-3 border-b border-line py-2 last:border-0"><TeamLogo teamId={sale.teamId} size="sm" /><span className="min-w-0 flex-1 truncate">{getPlayer(sale.playerId)?.name}</span><PriceTag amountCr={sale.price} className="text-lg" /></li>)}</ul></section>}
    </div>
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
        {chat.map((message) => <div key={message.id} className="flex items-start gap-2.5">{message.teamId && <TeamLogo teamId={message.teamId} size="sm" />}<p className="min-w-0 break-words"><span className="mr-2 font-semibold">{message.name}</span>{message.text}</p></div>)}
        <div ref={end} />
      </div>
      <form onSubmit={submit} className="flex gap-2"><Input aria-label="Message" value={text} maxLength={240} disabled={connection !== "live"} onChange={(event) => setText(event.target.value)} placeholder="Message the room" /><Button type="submit" variant="secondary" disabled={connection !== "live" || !text.trim()}>Send</Button></form>
    </div>
  );
}

type Tab = "bids" | "next" | "squad" | "chat";

export function AuctionTabs() {
  const { me, kind } = useAuction(), [tab, setTab] = useState<Tab>("bids");
  const options: { value: Tab; label: string }[] = [{ value: "bids", label: "Bids" }, { value: "next", label: "Next up" }];
  if (me) options.push({ value: "squad", label: "My squad" });
  if (kind === "room") options.push({ value: "chat", label: "Chat" });
  return (
    <aside className="panel flex flex-col p-3 lg:min-h-0">
      <SegmentedControl label="Auction panel" hideLabel options={options} value={tab} onChange={setTab} />
      <div className="min-h-0 flex-1 px-1 pt-4 lg:overflow-y-auto">{tab === "bids" ? <Activity /> : tab === "next" ? <UpcomingQueue /> : tab === "squad" && me ? <SquadSummary teamId={me} /> : <Chat />}</div>
    </aside>
  );
}
