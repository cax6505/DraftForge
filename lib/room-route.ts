import { NextResponse } from "next/server";
import { RoomError } from "@/lib/room-api";

const STATUS: Record<string, number> = { unreachable: 503, not_configured: 503, room_not_found: 404, name_required: 400, unknown_team: 400, unknown_mode: 400 };

/** Runs a room call and turns RoomError into a JSON response with a sensible status. */
export async function respond(run: () => Promise<unknown>) {
  try { return NextResponse.json(await run()); }
  catch (error) {
    if (error instanceof RoomError) return NextResponse.json({ error: error.message, reason: error.reason }, { status: STATUS[error.reason] ?? 409 });
    if (error instanceof SyntaxError) return NextResponse.json({ error: "The request was not valid JSON." }, { status: 400 });
    console.error(error);
    return NextResponse.json({ error: "Something went wrong. Try again." }, { status: 500 });
  }
}
