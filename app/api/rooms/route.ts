import { DEFAULT_PURSE, DEFAULT_TIMER, getMode } from "@/lib/auction-engine";
import { createRoom, listRooms } from "@/lib/room-api";
import { respond } from "@/lib/room-route";

export const dynamic = "force-dynamic";

/** Public rooms people can join or watch. */
export const GET = () => respond(async () => ({ rooms: await listRooms() }));

/** Creates a room and returns the host's private seat token. */
export const POST = (request: Request) => respond(async () => {
  const body = await request.json();
  return createRoom(String(body.name ?? ""), String(body.team ?? ""), { mode: getMode(body.mode).id, timer: Number(body.timer) || DEFAULT_TIMER, purse: Number(body.purse) || DEFAULT_PURSE, isPrivate: Boolean(body.isPrivate) });
});
