import Link from "next/link";

export function Footer() {
  return (
    <footer className="site-chrome mt-20 border-t border-line">
      <div className="page flex flex-wrap items-start justify-between gap-x-12 gap-y-5 py-8 text-sm text-soft">
        <p className="max-w-xl">DraftForge is a fan-made auction simulator. It is not affiliated with the BCCI, the IPL or any franchise. Squads and prices adapted from <a className="underline underline-offset-2 hover:text-ink" href="https://en.wikipedia.org/wiki/Indian_Premier_League" rel="noreferrer" target="_blank">Wikipedia</a> under <a className="underline underline-offset-2 hover:text-ink" href="https://creativecommons.org/licenses/by-sa/4.0/" rel="noreferrer" target="_blank">CC BY-SA 4.0</a>. Career numbers from <a className="underline underline-offset-2 hover:text-ink" href="https://cricsheet.org/" rel="noreferrer" target="_blank">Cricsheet</a> (ODC-By). Team names and logos belong to their franchises. Stadium photo: <a className="underline underline-offset-2 hover:text-ink" href="https://commons.wikimedia.org/wiki/File:IPL_2014_RR_vs_RCB_11th_May_2014_(14179698641).jpg" rel="noreferrer" target="_blank">Ramesh NG</a>, <a className="underline underline-offset-2 hover:text-ink" href="https://creativecommons.org/licenses/by-sa/2.0/" rel="license noreferrer" target="_blank">CC BY-SA 2.0</a>, cropped.</p>
        <nav aria-label="Footer" className="flex gap-5 font-semibold"><Link href="/solo" className="hover:text-ink">Play solo</Link><Link href="/rooms" className="hover:text-ink">Rooms</Link><Link href="/players" className="hover:text-ink">Players</Link><Link href="/guide" className="hover:text-ink">Guide</Link></nav>
      </div>
    </footer>
  );
}
