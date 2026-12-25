"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/primitives";

/** Keeps a rendering fault in the auction from taking the page down. The auction itself lives in the database or localStorage. */
export class AuctionErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error("Auction screen failed", error, info.componentStack); }
  render() {
    if (!this.state.failed) return this.props.children;
    return <main className="page"><EmptyState className="py-24" title="This screen hit a problem" detail="Your auction is safe. Reload to pick up where it is now." action={<><Button onClick={() => window.location.reload()}>Reload</Button><Link href="/" className={buttonVariants({ variant: "secondary" })}>Go home</Link></>} /></main>;
  }
}
