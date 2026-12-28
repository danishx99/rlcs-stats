// Saves the API responses that the site's default pages request, so visitors never wait for the database.
// Runs in the Vercel build. The browser looks here first and calls the API when a file is missing.
import { mkdir, rm, writeFile } from "node:fs/promises";
import { app } from "../server/app";
import { pool } from "../server/src/db";
import { getAllStatOptions } from "../server/src/utils/stats";
import { formatSql, loadSql } from "../server/src/utils/sql";
import { playerKeyExpr } from "../server/src/utils/roster";
import type { MetaColumnsResponse, MetaResponse, PlayerResultsResponse, RosterProfile, SeriesListResponse } from "../web/src/types/api";
import { staticDataPath, type SearchIndex } from "../web/src/api/static-data";
import { toOrgRosterId } from "../web/src/utils/roster";
import { buildSeriesListParams, buildSeriesMetaParams, DEFAULT_SERIES_FILTERS } from "../web/src/utils/series-filters";

const PUBLIC_DIR = "web/public";
const CONCURRENCY = 6;
const TRACK = { gameMode: "3s", scope: "regional", tier: "none" };

type Params = Record<string, string | number | undefined>;
let saved = 0;

async function save<T>(path: string, params: Params = {}): Promise<T> {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") query.set(key, String(value));
  }
  const response = await app.request(`${path}?${query}`);
  const body = await response.text();
  if (!response.ok) throw new Error(`${path}?${query} returned ${response.status}: ${body}`);
  await writeFile(PUBLIC_DIR + staticDataPath(path, query), body);
  saved += 1;
  return JSON.parse(body) as T;
}

async function forEach<T>(items: T[], work: (item: T) => Promise<void>) {
  const queue = [...items];
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    for (let item = queue.shift(); item !== undefined; item = queue.shift()) await work(item);
  }));
}

async function step(name: string, work: () => Promise<void>) {
  const start = Date.now();
  const before = saved;
  await work();
  console.log(`${name}: ${saved - before} files in ${((Date.now() - start) / 1000).toFixed(1)}s`);
}

async function savePlayers() {
  const { rows } = await pool.query<{ id: string }>('SELECT "Unique ID" AS id FROM players UNION SELECT "Unique ID" FROM stats');
  await forEach(rows, async ({ id }) => {
    await save(`/api/players/${id}`);
    const results = await save<PlayerResultsResponse>(`/api/players/${id}/results`);
    for (const season of results.seasons) await save(`/api/players/${id}/results`, { season });
    for (const mode of ["avg", "total"]) {
      await save(`/api/players/${id}/season`, { ...TRACK, mode });
      for (const gameMode of ["1s", "2s", "3s"]) await save(`/api/players/${id}/season`, { mode, gameMode });
    }
  });
}

async function saveTeams() {
  const { rows } = await pool.query<{ team: string }>("SELECT DISTINCT team FROM series_roster");
  await forEach(rows, async ({ team }) => {
    const path = `/api/rosters/${encodeURIComponent(toOrgRosterId(team))}`;
    const response = await app.request(`${path}?gameMode=3s`);
    if (response.status === 404) return; // no organisation profile, so the page has no default view
    const { roster } = await save<{ roster: RosterProfile }>(path, { gameMode: "3s" });
    for (const season of roster.seasonsCompeted ?? []) await save(`${path}/results`, { season, gameMode: "3s" });
  });
}

async function saveEvents(index: SearchIndex) {
  await forEach(index.events, async ({ id, label, meta }) => {
    const filters = {
      season: meta?.season ?? undefined,
      split: meta?.split ?? undefined,
      gameMode: meta?.mode ?? undefined,
      scope: meta?.scope ?? undefined,
      tier: meta?.tier ?? undefined
    };
    await save(`/api/events/${id}`, { teamsLimit: 256 });
    await save("/api/series", { ...filters, event: label });
    await save("/api/meta", filters);
    // The event page asks once more before it fills in the season and split.
    await save("/api/meta", { ...filters, season: undefined, split: undefined });
    for (const mode of ["avg", "total"]) {
      for (const metric of ["rating", "goals", "demos", "saves", "assists"]) {
        await save("/api/stats/top", { ...filters, event: label, metric, mode, limit: 10 });
      }
    }
  });
}

async function saveHomeAndStats() {
  const meta = await save<MetaResponse>("/api/meta", TRACK);
  for (const gameMode of ["1s", "2s", "3s"]) await save("/api/meta", { gameMode });
  await save("/api/insights", { ...TRACK, limit: 6 });
  await save("/api/events");
  await forEach(meta.seasons, async (season) => {
    await save("/api/standings", { season });
    for (const metric of ["rating", "goals", "saves", "demos", "shots", "assists"]) {
      await save("/api/stats/top", { ...TRACK, season, metric, type: "player", mode: "avg", minGames: 25, limit: 6 });
    }
  });
  const { categories } = await save<MetaColumnsResponse>("/api/meta/columns");
  await forEach(categories.flatMap((category) => category.stats), async ({ key }) => {
    const base = { ...TRACK, metric: key, type: "player", ssaOnly: "1", limit: 10 };
    await save("/api/stats/top", { ...base, mode: "total" });
    await save("/api/stats/top", { ...base, mode: "avg", minGames: 25 });
  });
}

async function saveSeries() {
  const views = [
    DEFAULT_SERIES_FILTERS,
    { ...DEFAULT_SERIES_FILTERS, includeLans: true },
    { ...DEFAULT_SERIES_FILTERS, mode: "2s" },
    { ...DEFAULT_SERIES_FILTERS, mode: "1s" }
  ];
  const ids = new Set<string>();
  for (const view of views) {
    await save("/api/series/meta", buildSeriesMetaParams(view));
    const { rows } = await save<SeriesListResponse>("/api/series", buildSeriesListParams(view));
    for (const row of rows) ids.add(row.seriesId);
  }
  await forEach([...ids], async (id) => {
    await save(`/api/series/${id}`);
  });
}

/** Every searchable item, in the order that the /api/search SQL returns them. */
async function saveSearchIndex(): Promise<SearchIndex> {
  const run = (file: string, extra: Record<string, string> = {}) =>
    pool.query(
      formatSql(loadSql(`../server/sql/search/${file}.sql`, import.meta.url), { likeParam: "$1", limitParam: "$2", ...extra }),
      ["%", 100_000]
    );
  const [players, teams, rosters, events, playerNames, rosterNames, statOptions] = await Promise.all([
    run("players", { playerKeyExpr: playerKeyExpr("s") }),
    run("teams", { where: "" }),
    run("rosters"),
    run("events", { where: "" }),
    pool.query<{ id: string; aka: string | null }>('SELECT "Unique ID" AS id, aka FROM players'),
    pool.query<{ id: string; label: string; logo_url: string | null }>(`
      SELECT sr.roster_id AS id, sr.team AS label, MIN(tp."Logo Link") AS logo_url
      FROM series_roster sr
      LEFT JOIN team_profiles tp ON UPPER(tp."Team Name") = UPPER(sr.team)
      GROUP BY sr.roster_id, sr.team
      ORDER BY sr.roster_id, COUNT(DISTINCT sr.series_id) DESC, sr.team
    `),
    getAllStatOptions()
  ]);
  const akaById = new Map(playerNames.rows.map((row) => [row.id, row.aka]));
  const startersByRoster = new Map(rosters.rows.map((row) => [row.id, row.starters ?? []]));

  const index: SearchIndex = {
    players: players.rows.map((row) => ({
      id: row.id,
      label: row.label,
      type: "player",
      meta: { photoUrl: row.photo_url, country: row.country, realName: row.real_name },
      names: [row.label, row.real_name, akaById.get(row.id)].filter(Boolean)
    })),
    teams: teams.rows.map((row) => ({
      id: row.id,
      label: row.label,
      type: "team",
      meta: { photoUrl: row.logo_url, starters: row.starters ?? [] }
    })),
    rosters: rosterNames.rows.map((row) => ({
      id: row.id,
      label: row.label,
      type: "roster",
      meta: { photoUrl: row.logo_url, starters: startersByRoster.get(row.id) }
    })),
    stats: statOptions.map((option) => ({ id: option.key, label: option.label, type: "stat" })),
    events: events.rows.map((row) => ({
      id: row.event_id,
      label: row.label,
      type: "event",
      meta: { season: row.season, split: row.split, mode: row.mode, scope: row.scope, tier: row.tier }
    }))
  };
  await writeFile(`${PUBLIC_DIR}/data/search-index.json`, JSON.stringify(index));
  saved += 1;
  return index;
}

await rm(`${PUBLIC_DIR}/data`, { recursive: true, force: true });
await mkdir(`${PUBLIC_DIR}/data`, { recursive: true });

let index!: SearchIndex;
await step("Search index", async () => { index = await saveSearchIndex(); });
await step("Home and stats", saveHomeAndStats);
await step("Events", () => saveEvents(index));
await step("Series", saveSeries);
await step("Teams", saveTeams);
await step("Players", savePlayers);
await pool.end();
console.log(`Saved ${saved} files`);
