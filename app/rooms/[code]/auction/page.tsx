import { redirect } from "next/navigation";

/** Old address. The room page now shows the lobby, the auction or the results as needed. */
export default async function OldRoomPage({ params }: { params: Promise<{ code: string }> }) {
  redirect(`/rooms/${(await params).code}`);
}
