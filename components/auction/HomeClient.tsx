"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/primitives";

/** Loaded after the page, because the demo brings the whole player pool with it. */
export const HomeClient = dynamic(() => import("@/components/auction/HeroDemo").then((module) => module.HeroDemo), { ssr: false, loading: () => <div className="space-y-3 pb-11"><Skeleton className="h-[340px] rounded-lg" /><Skeleton className="h-[176px] rounded-lg" /></div> });
