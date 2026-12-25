"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Gavel, Menu, X } from "lucide-react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Button, buttonVariants } from "@/components/ui/button";

const LINKS = [{ href: "/rooms", label: "Play with friends" }, { href: "/players", label: "Players" }, { href: "/guide", label: "Guide" }];

export function Navbar() {
  const pathname = usePathname(), [open, setOpen] = useState(false);
  const current = (href: string) => (pathname.startsWith(href) ? "page" as const : undefined);
  return (
    <header className="site-chrome sticky top-0 z-30 border-b border-line bg-canvas">
      <div className="page flex h-16 items-center gap-6">
        <Link href="/" className="flex items-center gap-2.5 font-display text-2xl font-extrabold tracking-tight" onClick={() => setOpen(false)}><span className="flex size-9 items-center justify-center rounded-sm bg-stage text-gold"><Gavel aria-hidden="true" className="size-4.5" /></span><span>Draft<span className="text-gold-ink">Forge</span></span></Link>
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">{LINKS.map((link) => <Link key={link.href} href={link.href} aria-current={current(link.href)} className="rounded-sm px-3 py-2 text-sm font-semibold text-soft transition-colors hover:text-ink aria-[current=page]:bg-sunken aria-[current=page]:text-ink">{link.label}</Link>)}</nav>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <Link href="/solo" className={buttonVariants({ size: "sm" })}>Play solo</Link>
          <Button variant="ghost" size="icon-sm" className="md:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</Button>
        </div>
      </div>
      {open && <nav aria-label="Main" className="page flex flex-col border-t border-line py-2 md:hidden">{LINKS.map((link) => <Link key={link.href} href={link.href} aria-current={current(link.href)} onClick={() => setOpen(false)} className="rounded-sm px-3 py-3 font-semibold aria-[current=page]:bg-sunken">{link.label}</Link>)}</nav>}
    </header>
  );
}
