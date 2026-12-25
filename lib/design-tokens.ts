/** The ten franchises. On-screen colours live in app/globals.css under [data-team]; motion lives in lib/motion.ts. */
export const IPL_TEAMS = [
  { id: "CSK", name: "Chennai Super Kings", short: "CSK", color: "#FBBF24", secondaryColor: "#D97706", textOnColor: "#1e1e1e" },
  { id: "MI", name: "Mumbai Indians", short: "MI", color: "#0284C7", secondaryColor: "#0369A1", textOnColor: "#ffffff" },
  { id: "RCB", name: "Royal Challengers Bengaluru", short: "RCB", color: "#DC2626", secondaryColor: "#F59E0B", textOnColor: "#ffffff" },
  { id: "KKR", name: "Kolkata Knight Riders", short: "KKR", color: "#7C3AED", secondaryColor: "#F59E0B", textOnColor: "#ffffff" },
  { id: "DC", name: "Delhi Capitals", short: "DC", color: "#2563EB", secondaryColor: "#DC2626", textOnColor: "#ffffff" },
  { id: "PBKS", name: "Punjab Kings", short: "PBKS", color: "#EF4444", secondaryColor: "#9CA3AF", textOnColor: "#ffffff" },
  { id: "RR", name: "Rajasthan Royals", short: "RR", color: "#EC4899", secondaryColor: "#3B82F6", textOnColor: "#ffffff" },
  { id: "SRH", name: "Sunrisers Hyderabad", short: "SRH", color: "#F97316", secondaryColor: "#1E293B", textOnColor: "#ffffff" },
  { id: "GT", name: "Gujarat Titans", short: "GT", color: "#1E293B", secondaryColor: "#06B6D4", textOnColor: "#ffffff" },
  { id: "LSG", name: "Lucknow Super Giants", short: "LSG", color: "#06B6D4", secondaryColor: "#E11D48", textOnColor: "#ffffff" },
] as const;

/** Poster colour for each auction type, borrowed from the franchise palette. */
export const MODE_TINT = { mega_auction: "DC", quick_draft: "RCB", legends: "KKR" } as const;

export type TeamId = typeof IPL_TEAMS[number]["id"];

export function getTeam(teamId?: string | null) {
  if (!teamId) return null;
  return IPL_TEAMS.find((t) => t.id === teamId) || null;
}
