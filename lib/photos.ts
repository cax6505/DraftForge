import photoIds from "@/lib/data/photo-ids.json";
import type { ModeId } from "@/lib/auction-engine";
import { getPlayer, PLAYERS, type Player } from "@/lib/players";

const PHOTOS = new Set<string>(photoIds);
export const hasPhoto = (id: string) => PHOTOS.has(id);

const FACES = new Map<string, Player>();
for (const player of PLAYERS) if (player.team && hasPhoto(player.id) && (FACES.get(player.team)?.rating ?? -1) < player.rating) FACES.set(player.team, player);
/** The franchise's highest-rated player with a photo. Stands in for a crest we have no right to use. */
export const faceOf = (teamId: string | null | undefined) => (teamId ? FACES.get(teamId) ?? null : null);

export const MODE_POSTER: Record<ModeId, { player: Player | null; team: string }> = {
  mega_auction: { player: getPlayer("rishabh-pant"), team: "DC" },
  quick_draft: { player: getPlayer("hardik-pandya"), team: "RCB" },
  legends: { player: getPlayer("legend-sachin-tendulkar"), team: "KKR" },
};
