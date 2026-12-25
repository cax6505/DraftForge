"use client";

import dynamic from "next/dynamic";

/** Loaded after the page, because the demo brings the whole player pool with it. */
export const HomeClient = dynamic(() => import("@/components/auction/HeroDemo").then((module) => module.HeroDemo), { ssr: false, loading: () => <div aria-hidden="true" className="mt-16 h-[827px] sm:h-[828px]" /> });
