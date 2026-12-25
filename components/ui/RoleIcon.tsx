import type { Role } from "@/lib/players";
import { ROLE_LABEL } from "@/lib/players";

const bat = <path d="M14.2 4.2 19.8 9.8 10.4 19.2a2 2 0 0 1-2.8 0l-2.8-2.8a2 2 0 0 1 0-2.8ZM17 7l4-4" />;
const ball = <><circle cx="12" cy="12" r="8.5" /><path d="M8.6 4.4c2.4 4.8 2.4 10.4 0 15.2M15.4 4.4c-2.4 4.8-2.4 10.4 0 15.2" /></>;

/** Line icons for the four playing roles, drawn on the same 24px grid as the rest of the icon set. */
export function RoleIcon({ role, className = "size-4", labelled = false }: { role: Role; className?: string; labelled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} {...(labelled ? { role: "img", "aria-label": ROLE_LABEL[role] } : { "aria-hidden": true })}>
      {role === "BAT" && bat}
      {role === "BOWL" && ball}
      {role === "AR" && <><g transform="translate(1 -1.5) scale(.86)">{bat}</g><circle cx="17.5" cy="17.5" r="4" /></>}
      {role === "WK" && <path d="M7 21v-4.5L4.6 11.8a1.5 1.5 0 0 1 2.7-1.3L8.5 12.5V5a1.5 1.5 0 0 1 3 0v5V3.8a1.5 1.5 0 0 1 3 0V10V5a1.5 1.5 0 0 1 3 0v9a6 6 0 0 1-1.5 4V21ZM7 18h9" />}
    </svg>
  );
}
