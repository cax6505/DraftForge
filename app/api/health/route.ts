import { NextResponse } from "next/server";
import { callRoom, RoomError } from "@/lib/room-api";

export const dynamic = "force-dynamic";

/** Makes a real round trip to the database. `multiplayer` is "ready", "unreachable" or "not_configured". */
export async function GET() {
  const multiplayer = await callRoom("next_bid", { p_current: 0, p_base: 1 }).then(() => "ready", (error) => (error instanceof RoomError ? error.reason : "unreachable"));
  return NextResponse.json({ app: "ok", multiplayer, checkedAt: new Date().toISOString() }, { status: multiplayer === "ready" ? 200 : 503 });
}
