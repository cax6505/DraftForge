import { callRoom, fetchRoom, RoomError } from "@/lib/room-api";
import { respond } from "@/lib/room-route";

/**
 * Asks the database to close the current lot if its time is up. Browsers call the database
 * directly; this is for a scheduled job that keeps unattended rooms moving.
 */
export const POST = (_request: Request, { params }: { params: Promise<{ code: string }> }) => respond(async () => {
  const state = await fetchRoom((await params).code);
  if (!state) throw new RoomError("room_not_found");
  return callRoom("advance_auction", { p_room_id: state.room.id, p_player_id: state.room.current_player_id });
});
