import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Instrument_Sans, JetBrains_Mono } from "next/font/google";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { Toaster } from "@/components/ui/toast";
import "./globals.css";

const instrument = Instrument_Sans({ variable: "--font-instrument", subsets: ["latin"], display: "swap" });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], display: "swap" });
const barlow = Barlow_Condensed({ variable: "--font-barlow", subsets: ["latin"], display: "swap", weight: ["600", "700", "800"] });

export const metadata: Metadata = {
  title: { default: "DraftForge | IPL auction simulator", template: "%s | DraftForge" },
  description: "Run a full IPL-style player auction. Bid against AI franchises on your own, or live with up to ten friends.",
};
export const viewport: Viewport = { themeColor: "#070b14", viewportFit: "cover" };

/** Applies a saved light theme before first paint, so the page never flashes dark. */
const themeScript = `try{if(localStorage.getItem("draftforge:theme")==="light")document.documentElement.dataset.theme="light"}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${instrument.variable} ${jetbrains.variable} ${barlow.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="flex flex-col">
        <a href="#content" className="sr-only z-50 rounded-sm bg-gold px-4 py-2 font-semibold text-on-gold focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Skip to content</a>
        <Navbar />
        <div id="content" className="flex-1">{children}</div>
        <Footer />
        <Toaster />
      </body>
    </html>
  );
}
