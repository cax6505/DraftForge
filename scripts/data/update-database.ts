/**
 * Brings a Supabase database up to date: npm run db:update
 *
 * Applies supabase/schema.sql and supabase/seed.sql, both safe to repeat, then checks the result.
 * Needs psql, and SUPABASE_DB_URL in .env.local or the environment. The password goes to psql
 * through the environment, so it never shows up in the process list or in this script's output.
 */
import { spawnSync } from "node:child_process";
import { config } from "dotenv";
import { MODES } from "@/lib/auction-engine";
import { buildLots, PLAYERS } from "@/lib/players";

config({ path: ".env.local", quiet: true });

function stop(message: string): never { console.error(`\n${message}`); process.exit(1); }

const raw = process.env.SUPABASE_DB_URL;
if (!raw) stop("SUPABASE_DB_URL is not set. In Supabase, open Connect, copy the Session pooler string and add it to .env.local.");
let url: URL, password: string;
try { url = new URL(raw); password = decodeURIComponent(url.password); }
catch { stop("SUPABASE_DB_URL is not a valid connection string. If the password contains symbols such as @ # / or %, URL-encode them."); }
if (!["postgres:", "postgresql:"].includes(url.protocol)) stop("SUPABASE_DB_URL must start with postgresql://. It is the database string, not the project's https address.");
if (/YOUR-PASSWORD/i.test(password)) stop("Replace [YOUR-PASSWORD] in SUPABASE_DB_URL with your database password.");

// Catches the app pointing at one project while the update goes to another.
const local = ["localhost", "127.0.0.1"].includes(url.hostname);
const appProject = process.env.NEXT_PUBLIC_SUPABASE_URL?.match(/^https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1];
const databaseProject = url.username.match(/^postgres\.([a-z0-9]+)$/)?.[1] ?? url.hostname.match(/^db\.([a-z0-9]+)\.supabase\.co$/)?.[1];
if (appProject && databaseProject && appProject !== databaseProject) stop(`NEXT_PUBLIC_SUPABASE_URL is project ${appProject}, but SUPABASE_DB_URL is project ${databaseProject}. Make them match.`);

const env = { ...process.env, PGHOST: url.hostname, PGPORT: url.port || "5432", PGUSER: decodeURIComponent(url.username), PGPASSWORD: password, PGDATABASE: url.pathname.slice(1) || "postgres", PGSSLMODE: local ? "prefer" : "require", PGCONNECT_TIMEOUT: "15", PGOPTIONS: "-c client_min_messages=warning" };
function psql(...args: string[]): string {
  const run = spawnSync("psql", ["-X", "-q", "-A", "-t", "-v", "ON_ERROR_STOP=1", ...args], { env, encoding: "utf8" });
  if (run.error) stop("psql is not installed. On a Mac: brew install libpq && brew link --force libpq");
  if (run.status !== 0) stop(`The update stopped:\n${run.stderr.trim()}`);
  return run.stdout.trim();
}

console.log("Connecting...");
psql("-c", "select 1");
const live = psql("-c", "select case when to_regclass('public.rooms') is null then 0 else 1 end") === "1" ? Number(psql("-c", "select count(*) from rooms where status = 'active' and updated_at > now() - interval '5 minutes'")) : 0;
if (live && !process.argv.includes("--force")) stop(`${live} ${live === 1 ? "auction is" : "auctions are"} being played right now, and changing the lots could disturb ${live === 1 ? "it" : "them"}. Try again later, or add --force: npm run db:update -- --force`);

console.log("Applying schema...");
psql("--single-transaction", "-f", "supabase/schema.sql");
console.log("Applying players and lots...");
psql("-f", "supabase/seed.sql");

const found = psql("-c", "select mode || ':' || count(*) from auction_lots group by mode order by mode").split("\n").join(" ");
const expected = Object.values(MODES).map((mode) => `${mode.id}:${buildLots(mode.id).length}`).sort().join(" ");
if (found !== expected) stop(`The lots in the database (${found}) do not match the app (${expected}). Run npm run data:seed, then try again.`);
console.log(`Database is up to date: ${PLAYERS.length} players, lots ${found}.`);
