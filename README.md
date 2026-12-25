# DraftForge

An IPL auction simulator. Take over a franchise and build a squad under the hammer, alone against AI franchises or live with up to nine friends.

- **Solo auctions** run entirely in the browser against up to nine AI franchises, each with its own purse, plan and style. No account or database needed. Pause, skip ahead or resume later.
- **Live rooms** hold ten managers plus spectators. Share a code, pick franchises and bid. The database owns the clock and the money, so nobody can bid late, overspend or end a lot early.
- **Three auctions**: the full mega auction (362 players), a quick draft (160) and all-time greats (181).
- **Real players**: 471 in all, including every IPL 2027 squad, with prices, auction history and career numbers.
- **Results**: every squad is graded on its strongest legal XI, with standings, biggest buys, steals against real prices, sharing and CSV export.

## Run it

You need Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Solo auctions, the player directory and the guide work straight away.

### Add multiplayer

1. Create a [Supabase](https://supabase.com/) project.
2. Add three values to `.env.local`. The first two are the project URL and anon (or publishable) key. The third is under **Connect > Session pooler**, with your database password filled in.

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_DB_URL=postgresql://postgres.your-project:password@your-region.pooler.supabase.com:5432/postgres
```

3. Run `npm run db:update` (needs `psql`), then restart the app. Run it again whenever the schema or players change. It is safe to repeat and keeps existing rooms.

`SUPABASE_DB_URL` gives full access to the database. Never commit it, and never give it a `NEXT_PUBLIC_` name. Without `psql`, paste `supabase/schema.sql` and then `supabase/seed.sql` into Supabase's SQL editor instead.

**Automatic updates.** Add `SUPABASE_DB_URL` as a repository secret on GitHub (Settings > Secrets and variables > Actions). From then on, `.github/workflows/update-database.yml` updates the database whenever a change under `supabase/` reaches `main`. Use the Session pooler string, because GitHub's machines can't reach Supabase's direct address.

`/api/health` reports `"multiplayer": "ready"` once it can reach the database and finds the schema.

> The numbered SQL files and `seed-*` scripts directly under `scripts/` are the old setup. Don't run them on a current database: some of them delete rooms or restore open write access.

## How it fits together

| Path | What it does |
| --- | --- |
| `lib/auction-engine.ts` | The rules: bid ladder, squad limits, purse reserve, modes |
| `lib/players.ts`, `lib/data/players.json` | Player pool and lot order |
| `lib/solo/` | AI franchises and the pacing of a solo auction |
| `lib/results.ts` | Best XI and squad grades |
| `lib/room-api.ts` | Typed calls to the database functions |
| `supabase/schema.sql` | Tables, access rules and the functions that run live auctions |
| `components/auction/` | `RoomProvider` and `SoloProvider` produce the same state, so one set of screens serves both |
| `docs/DESIGN.md` | Design system |

Players come up set by set, and the order inside each set is drawn at random. The app never shows who is next.

In a live room, browsers can only read tables. Every change goes through a database function that checks a private seat token, locks the room and uses the server's clock. Browsers follow along over Supabase Realtime, and fall back to polling when that connection is down.

## Commands

| Command | |
| --- | --- |
| `npm run lint`, `npm run typecheck`, `npm test` | Checks. The tests include full simulated auctions |
| `npm run test:db` | Tests a real database. Set `TEST_SUPABASE_URL` and `TEST_SUPABASE_ANON_KEY`, and use a scratch project because it creates rooms |
| `npm run data:build` | Rebuilds `players.json` from its sources (Python 3, no packages) |
| `npm run data:photos` | Rebuilds the player cut-outs and their credits (macOS 14, Xcode tools and `cwebp`) |
| `npm run data:seed` | Rewrites `supabase/seed.sql`. Run it after changing players or rules |
| `npm run db:update` | Applies the schema and seed to your Supabase database |

## Player data

Squads, prices and personal details are adapted from [Wikipedia](https://en.wikipedia.org/wiki/List_of_2027_Indian_Premier_League_personnel_changes) (CC BY-SA 4.0). Career numbers are computed from [Cricsheet](https://cricsheet.org/) ball-by-ball records (ODC-By) of every IPL match from 2008 to 2026. Older auction prices come from `Ipl players dataset/`.

The build stops if the squads don't match the official total for every franchise. Two things to know: base prices marked "estimated" have no official source, and match counts leave out games abandoned before a ball was bowled.

Player photos come from Wikimedia Commons under free licences, are cut out from their backgrounds, and are credited one by one at `/credits`. 199 of the 471 players have one. The rest appear as a team shirt with their name, because no freely licensed photo of them was found.

DraftForge is a fan project, not affiliated with the BCCI, the IPL or any franchise.

## Contributing

Contributions are welcome! If you'd like to improve the simulator or add new features:

1. Fork the project repository.
2. Create your feature branch (`git checkout -b feature/AmazingFeature`).
3. Commit your changes (`git commit -m 'feat: Add some AmazingFeature'`).
4. Push to the branch (`git push origin feature/AmazingFeature`).
5. Open a Pull Request.

---

## License

Distributed under the **MIT License**. See `LICENSE` for more information.

<div align="center">
  <sub>Built with ❤️ for Cricket & Tech Enthusiasts.</sub>
</div>
