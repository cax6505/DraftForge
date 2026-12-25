/** The back of a franchise shirt with the player's name and initials. Takes its colour from the nearest data-team. */
export function Shirt({ name, className }: { name: string; className?: string }) {
  const parts = name.split(" "), last = parts.at(-1)!.toUpperCase(), initials = ((parts[0]?.[0] ?? "") + (parts.length > 1 ? last[0] : "")).toUpperCase();
  return (
    <svg viewBox="0 0 640 640" aria-hidden="true" className={className}>
      <path d="M232 150c22 26 52 38 88 38s66-12 88-38l104 38c40 15 66 42 80 84l44 142-104 44-28-68v250H136V390l-28 68L4 414l44-142c14-42 40-69 80-84Z" fill="var(--team)" />
      <path d="M232 150c22 26 52 38 88 38s66-12 88-38l22 8c-24 40-62 60-110 60s-86-20-110-60Z" fill="#fff" fillOpacity=".85" />
      <path d="M48 272 4 414l104 44 18-44-92-40ZM592 272l44 142-104 44-18-44 92-40Z" fill="#fff" fillOpacity=".28" />
      <path d="M136 390c12-60 10-110-2-160M504 390c-12-60-10-110 2-160" stroke="#000" strokeOpacity=".22" strokeWidth="6" fill="none" />
      <text x="320" y="292" textAnchor="middle" fill="var(--team-on)" fontFamily="var(--font-barlow)" fontWeight="700" fontSize={Math.min(58, 460 / Math.max(6, last.length))} letterSpacing="3">{last}</text>
      <text x="320" y="520" textAnchor="middle" fill="var(--team-on)" fontFamily="var(--font-barlow)" fontWeight="800" fontSize="238">{initials}</text>
    </svg>
  );
}
