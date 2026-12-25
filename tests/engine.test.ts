import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import credits from "@/lib/data/photo-credits.json";
import photoIds from "@/lib/data/photo-ids.json";
import { MODES, bidBlock, bidOptions, maxBid, nextBid, type ModeId } from "@/lib/auction-engine";
import { IPL_TEAMS } from "@/lib/design-tokens";
import { formatPrice } from "@/lib/format-price";
import { PLAYERS, buildLots, getPlayer, modePool, setLabel } from "@/lib/players";
import { bestXI, rankTeams } from "@/lib/results";
import { botBid, createSolo, currentPlayer, drawOrder, hammer, placeBid, simulateToEnd } from "@/lib/solo/engine";

const mega = MODES.mega_auction;

test("bid ladder opens at base and steps cleanly", () => {
  assert.equal(nextBid(0, 0.3), 0.3);
  assert.equal(nextBid(0.95, 0.3), 1);
  assert.equal(nextBid(1, 0.3), 1.1);
  assert.equal(nextBid(1.9, 0.3), 2);
  assert.equal(nextBid(2, 2), 2.25);
  assert.equal(nextBid(5, 2), 5.5);
  assert.equal(nextBid(10, 2), 11);
  assert.deepEqual(bidOptions(0, 2), [2, 2.25, 2.5]);
  for (let bid = 0.3, i = 0; i < 60; i++) { const next = nextBid(bid, 0.3); assert.ok(next > bid && Number.isInteger(Math.round(next * 1e6) / 1e4)); bid = next; }
});

test("purse reserve, squad and overseas limits", () => {
  const team = { purse: 120, squadCount: 0, overseasCount: 0 };
  assert.equal(maxBid(team, mega), 114.9);
  assert.equal(bidBlock(team, 115, false, mega), "reserve");
  assert.equal(bidBlock({ ...team, purse: 0 }, 0.3, false, mega), "insufficient_purse");
  assert.equal(bidBlock({ ...team, squadCount: 25 }, 1, false, mega), "squad_full");
  assert.equal(bidBlock({ ...team, overseasCount: 8 }, 1, true, mega), "overseas_full");
  assert.equal(bidBlock({ ...team, overseasCount: 8 }, 1, false, mega), null);
  assert.equal(bidBlock({ purse: 0.3, squadCount: 17, overseasCount: 0 }, 0.3, false, mega), null);
});

test("prices use lakh and crore", () => {
  assert.equal(formatPrice(0.3), "₹30 L"); assert.equal(formatPrice(1.25), "₹1.25 Cr"); assert.equal(formatPrice(0), "₹0 L"); assert.equal(formatPrice(0.999), "₹1 Cr");
});

test("player dataset is complete and has no duplicates", () => {
  assert.equal(new Set(PLAYERS.map((p) => p.id)).size, PLAYERS.length);
  assert.equal(new Set(PLAYERS.map((p) => p.name.toLowerCase())).size, PLAYERS.length);
  assert.equal(PLAYERS.filter((p) => p.team).length, 249, "official 2027 squad total");
  for (const team of IPL_TEAMS) {
    const squad = PLAYERS.filter((p) => p.team === team.id);
    assert.ok(squad.length >= 18 && squad.length <= 25, `${team.id} ${squad.length}`);
    assert.ok(squad.filter((p) => p.overseas).length <= 8, `${team.id} overseas`);
  }
  for (const p of PLAYERS) {
    assert.ok(["BAT", "WK", "AR", "BOWL"].includes(p.role) && p.base >= 0.2 && p.base <= 2 && p.rating > 0 && p.rating <= 100, p.name);
    assert.equal(p.overseas, p.country !== "India", p.name);
  }
});

for (const mode of Object.keys(MODES) as ModeId[]) {
  test(`${mode}: lots cover the pool exactly once`, () => {
    const lots = buildLots(mode);
    assert.equal(lots.length, modePool(mode).length);
    assert.equal(new Set(lots.map((l) => l.playerId)).size, lots.length);
    for (const lot of lots) assert.notEqual(setLabel(lot.set), lot.set);
  });

  test(`${mode}: AI auctions finish with legal squads`, () => {
    const rules = MODES[mode];
    for (const [seed, opponents] of [[1, 9], [7, 5], [42, 3], [99, 9]]) {
      const state = simulateToEnd(createSolo({ teamId: "CSK", name: "Me", mode, opponents, purse: 120, timer: 10, seed }));
      assert.equal(new Set(state.sales.map((s) => s.playerId)).size, state.sales.length);
      for (const team of state.teams) {
        const spent = team.players.reduce((sum, s) => sum + s.price, 0);
        assert.ok(Math.abs(120 - spent - team.purse) < 0.001 && team.purse >= 0, "purse adds up");
        assert.ok(team.players.length <= rules.squadMax && team.overseas <= rules.overseasMax);
        assert.equal(team.overseas, team.players.filter((s) => getPlayer(s.playerId)!.overseas).length);
        if (!team.isUser) assert.ok(team.players.length >= rules.squadMin, `${mode} seed ${seed} ${team.id}: ${team.players.length}`);
      }
      const ranked = rankTeams(state.teams.map((t) => t.id), state.sales, rules);
      if (process.env.VERBOSE) console.log(mode, seed, opponents, "scale", state.marketScale.toFixed(2), "top", [...state.sales].sort((a, b) => b.price - a.price).slice(0, 5).map((s) => `${getPlayer(s.playerId)!.name} ${s.price}`).join(", "), "|", ranked.map((r) => `${r.teamId}:${r.squad.length}p ${r.spent} ${r.grade}${r.score}`).join(" "));
    }
  });
}

test("solo bidding rejects illegal bids and settles sales", () => {
  let state = createSolo({ teamId: "MI", name: "Me", mode: "quick_draft", opponents: 4, purse: 100, timer: 10, seed: 3 });
  const player = currentPlayer(state)!;
  assert.equal(placeBid(state, "MI", player.base - 0.05), state);
  state = placeBid(state, "MI"); assert.equal(state.bid, player.base); assert.equal(state.leader, "MI");
  assert.equal(placeBid(state, "MI"), state, "cannot outbid yourself");
  const top = placeBid({ ...state, leader: null }, "MI", 60);
  assert.equal(botBid(top), top, "no AI chases 60 crore");
  const sold = hammer(top), me = sold.teams[0];
  assert.equal(me.purse, 40); assert.equal(me.players[0].playerId, player.id); assert.equal(sold.last?.teamId, "MI");
  assert.equal(top.teams[0].players.length, 0, "input state is not mutated");
});

test("lots are drawn at random inside each set, and sets keep their order", () => {
  const lots = buildLots("mega_auction"), sets = lots.map((lot) => lot.set), draws = [0, 1, 2].map(() => drawOrder(lots, Math.random));
  for (const draw of draws) {
    assert.deepEqual(draw.map((lot) => lot.set), sets);
    assert.deepEqual(draw.map((lot) => lot.playerId).sort(), lots.map((lot) => lot.playerId).sort());
  }
  assert.notDeepEqual(draws[0], draws[1]);
  assert.equal(new Set([1, 2, 3, 4, 5, 6].map((seed) => createSolo({ teamId: "CSK", name: "Me", mode: "mega_auction", opponents: 9, purse: 120, timer: 10, seed }).queue[0].playerId)).size > 1, true);
});

test("every photo belongs to a player and carries a credit", () => {
  assert.equal(new Set(photoIds).size, photoIds.length);
  for (const id of photoIds) {
    const credit = (credits as Record<string, { artist: string; license: string; source: string }>)[id];
    assert.ok(getPlayer(id), id); assert.ok(credit?.artist && credit.license && credit.source, `${id} has no credit`);
    for (const file of [`${id}.webp`, `${id}-s.webp`]) assert.ok(existsSync(`public/players/${file}`), file);
  }
});

test("best XI obeys selection rules", () => {
  const xi = bestXI(PLAYERS.filter((p) => p.team === "MI"));
  assert.equal(xi.length, 11); assert.ok(xi.filter((p) => p.overseas).length <= 4); assert.ok(xi.some((p) => p.role === "WK"));
});
