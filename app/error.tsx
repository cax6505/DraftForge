"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/primitives";

export default function ErrorPage({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return <main className="page"><EmptyState className="py-24" title="Something broke" detail="This page failed to load. Trying again usually fixes it." action={<Button onClick={() => unstable_retry()}>Try again</Button>} /></main>;
}
