import { joinRoom } from "@/lib/room-api";
import { respond } from "@/lib/room-route";

/** Claims a franchise and returns that seat's private token. */
export const POST = (request: Request, { params }: { params: Promise<{ code: string }> }) => respond(async () => {
  const body = await request.json();
  return joinRoom((await params).code, String(body.name ?? ""), String(body.team ?? ""));
});
