"use client";

import dynamic from "next/dynamic";

/** Loaded after the page, because the demo brings the whole player pool with it. */
export const HomeClient = dynamic(() => import("@/components/auction/HeroDemo").then((module) => module.HeroDemo), { ssr: false, loading: () => <div aria-hidden="true" className="h-[592px] bg-arena sm:h-[708px]" /> });
