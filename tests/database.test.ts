/**
 * Runs against a real database that has supabase/schema.sql and seed.sql applied:
 *   TEST_SUPABASE_URL=... TEST_SUPABASE_ANON_KEY=... npm run test:db
 * It creates its own rooms and leaves them behind, so use a scratch project.
 */
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { createClient } from "@supabase/supabase-js";
import { MODES, nextBid } from "@/lib/auction-engine";
import { buildLots, getPlayer } from "@/lib/players";

const url = process.env.TEST_SUPABASE_URL;
const db = createClient(url ?? "http://localhost", process.env.TEST_SUPABASE_ANON_KEY ?? "anon", { auth: { persistSession: false } });
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function rpc(name: string, args: Record<string, unknown>): Promise<any> {
  const { data, error } = await db.rpc(name, args);
  if (error) throw new Error(`${name}: ${error.message}`);
  return data;
}
const create = (extra = {}) => rpc("create_room", { p_name: "Host", p_team: "CSK", p_mode: "mega_auction", p_timer: 5, p_purse: 120, p_private: false, ...extra });
const join = (code: string, team: string, name: string) => rpc("join_room", { p_code: code, p_name: name, p_team: team });
const state = (code: string) => rpc("room_state", { p_code: code });

test("database", { skip: !url && "TEST_SUPABASE_URL not set", concurrency: true }, async (t) => {
  before(async () => { await state("AAAAAA"); });

  await Promise.all([
    t.test("rules and lots match the app", async () => {
      const { data: modes } = await db.from("auction_modes").select("*");
      for (const mode of Object.values(MODES)) {
        assert.deepEqual(modes!.find((row) => row.id === mode.id), { id: mode.id, squad_min: mode.squadMin, squad_max: mode.squadMax, overseas_max: mode.overseasMax });
        const { data: lots } = await db.from("auction_lots").select("player_id").eq("mode", mode.id).order("lot_no");
        assert.deepEqual(lots!.map((lot) => lot.player_id), buildLots(mode.id).map((lot) => lot.playerId));
      }
      for (const bid of [0, 0.3, 0.95, 1, 1.9, 2, 4.75, 5, 9.5, 10, 24]) assert.equal(await rpc("next_bid", { p_current: bid, p_base: 0.3 }), nextBid(bid, 0.3), `ladder at ${bid}`);
    }),

    t.test("visitors cannot write tables, read tokens or call internal functions", async () => {
      const room = await create();
      await db.from("rooms").update({ status: "completed" }).eq("id", room.roomId);
      await db.from("room_franchises").update({ purse_remaining_cr: 999 }).eq("room_id", room.roomId);
      const after = await state(room.code);
      assert.equal(after.room.status, "waiting"); assert.equal(after.franchises[0].purse_remaining_cr, 120);
      assert.ok((await db.from("rooms").insert({ status: "waiting" })).error);
      assert.ok((await db.from("rooms").delete().eq("id", room.roomId)).error);
      assert.ok((await db.from("franchise_tokens").select("*")).error);
      assert.ok((await db.rpc("issue_token", { p_franchise_id: after.franchises[0].id })).error);
      assert.ok((await db.rpc("open_next_lot", { p_room_id: room.roomId, p_delay: "1 second" })).error);
    }),

    t.test("joining: one manager per team, custom purse, no name hijack", async () => {
      const room = await create({ p_purse: 150 });
      const claims = await Promise.all(["A", "B", "C", "D"].map((name) => join(room.code, "MI", name)));
      assert.equal(claims.filter((claim) => claim.ok).length, 1, "simultaneous claims: one winner");
      assert.equal((await join(room.code, "CSK", "Host")).reason, "team_taken", "knowing the host's name is not enough");
      assert.equal((await join("ZZZZZZ", "MI", "A")).reason, "room_not_found");
      assert.equal((await join(room.code, "RR", "   ")).reason, "name_required");
      assert.ok((await state(room.code)).franchises.every((f: { purse_remaining_cr: number }) => f.purse_remaining_cr === 150));
    }),

    t.test("a full lot: races, limits, hammer, next lot, pause and end", async () => {
      const host = await create(), rival = await join(host.code, "MI", "Rival"), id = host.roomId;
      const bid = (token: string, player: string, amount: number) => rpc("place_bid", { p_room_id: id, p_token: token, p_player_id: player, p_amount: amount });
            assert.equal((await rpc("start_auction", { p_room_id: id, p_token: rival.token })).reason, "not_host");
      assert.equal((await rpc("start_auction", { p_room_id: id, p_token: host.token })).ok, true);
      const marquee = buildLots("mega_auction").filter((lot) => lot.set === "M1").map((lot) => lot.playerId);
      const first: string = (await state(host.code)).room.current_player_id, base = getPlayer(first)!.base, unsoldYet = marquee.filter((player) => player !== first);
      assert.ok(marquee.includes(first), "the first set opens the auction");
      assert.equal((await bid(host.token, first, base)).reason, "not_open_yet");
      assert.equal((await join(host.code, "RR", "Late")).reason, "already_started");
      await sleep(3100);
      assert.equal((await rpc("advance_auction", { p_room_id: id, p_player_id: first })).reason, "timer_running", "nobody can end a lot early");
      assert.equal((await bid("not-a-token", first, base)).reason, "not_your_team");
      assert.equal((await bid(host.token, first, base - 0.05)).reason, "too_low");
      assert.equal((await bid(host.token, unsoldYet[0], base)).reason, "lot_changed");
      const race = await Promise.all([bid(host.token, first, base), bid(rival.token, first, base), bid(host.token, first, base), bid(rival.token, first, base)]);
      assert.equal(race.filter((r) => r.ok).length, 1, "same amount at the same moment: one winner");
      const leader = (await state(host.code)).room.current_highest_bidder_id, other = leader === "CSK" ? rival : host, lead = leader === "CSK" ? host : rival;
      assert.equal((await bid(lead.token, first, base + 1)).reason, "already_leading");
      assert.equal((await bid(other.token, first, 118)).reason, "reserve");
      assert.equal((await bid(other.token, first, 121)).reason, "insufficient_purse");
      assert.equal((await bid(other.token, first, 10)).ok, true);
      await sleep(5100);
      assert.equal((await bid(lead.token, first, 11)).reason, "hammer_down");
      const advances = await Promise.all([1, 2, 3].map(() => rpc("advance_auction", { p_room_id: id, p_player_id: first })));
      assert.equal(advances.filter((r) => r.ok).length, 1, "simultaneous advances sell the player once");
      let now = await state(host.code);
      const buyer = now.franchises.find((f: { team_id: string }) => f.team_id === other.team);
      assert.equal(buyer.purse_remaining_cr, 110); assert.equal(buyer.squad_count, 1);
      assert.deepEqual(now.sales, [{ player_id: first, team_id: other.team, price: 10, round: 1 }]);
      const second: string = now.room.current_player_id;
      assert.ok(unsoldYet.includes(second), "the next player comes from the same set"); assert.equal(now.room.current_bid_cr, 0); assert.deepEqual(now.bids, []);
      assert.equal((await rpc("set_paused", { p_room_id: id, p_token: rival.token, p_paused: true })).reason, "not_host");
      assert.equal((await rpc("set_paused", { p_room_id: id, p_token: host.token, p_paused: true })).ok, true);
      assert.equal((await bid(other.token, second, 2)).reason, "not_live");
      assert.equal((await rpc("set_paused", { p_room_id: id, p_token: host.token, p_paused: false })).ok, true);
      assert.equal((await rpc("end_auction", { p_room_id: id, p_token: host.token })).ok, true);
      now = await state(host.code); assert.equal(now.room.status, "completed"); assert.equal(now.room.current_player_id, null);
    }),
  ]);
});
