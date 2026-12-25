import { fetchRoom, RoomError } from "@/lib/room-api";
import { respond } from "@/lib/room-route";

/** Checks that a room code exists before the browser navigates to it. */
export const GET = (_request: Request, { params }: { params: Promise<{ code: string }> }) => respond(async () => {
  const state = await fetchRoom((await params).code);
  if (!state) throw new RoomError("room_not_found");
  return { code: state.room.room_code, status: state.room.status, mode: state.room.auction_mode, teams: state.franchises.map((entry) => entry.team_id) };
});
