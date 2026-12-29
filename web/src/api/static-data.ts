import type { SearchParams } from ".";
import type { SearchResponse, SearchResult } from "../types/api";

// Shared by the browser and scripts/build-static-data.ts, so both agree on file names.

/** File that holds the prepared response for a GET request, e.g. /data/standings_3Fseason_3D2026.json */
export function staticDataPath(apiPath: string, params: URLSearchParams) {
  const sorted = new URLSearchParams(params);
  sorted.sort();
  const key = `${apiPath.replace(/^\/api\//, "")}?${sorted}`;
  return `/data/${encodeURIComponent(key).replace(/%/g, "_")}.json`;
}

export type SearchIndex = {
  players: Array<SearchResult & { names: string[] }>;
  teams: SearchResult[];
  /** One entry per name a roster has played under, most used name first. */
  rosters: SearchResult[];
  stats: SearchResult[];
  events: SearchResult[];
};

function uniqueById(items: SearchResult[]) {
  const seen = new Set<string>();
  return items.filter(({ id }) => !seen.has(id) && seen.add(id));
}

/** Same matching as the /api/search SQL. Only events use the filters: no page filters the other lists. */
export function searchIndex(index: SearchIndex, params: SearchParams): SearchResponse {
  const query = params.q.trim().toLowerCase();
  if (!query) return { players: [], teams: [], rosters: [], stats: [], events: [] };
  const limit = params.limit ?? 8;
  const matches = (...values: Array<string | null | undefined>) =>
    values.some((value) => value?.toLowerCase().includes(query));

  return {
    players: index.players.filter((player) => matches(...player.names)).slice(0, limit),
    teams: index.teams.filter((team) => matches(team.label)).slice(0, limit),
    rosters: uniqueById(index.rosters.filter((roster) => matches(roster.label))).slice(0, limit),
    stats: index.stats.filter((stat) => matches(`${stat.label} ${stat.id}`)).slice(0, limit),
    events: index.events
      .filter(({ label, meta }) =>
        matches([meta?.season, meta?.split, label, meta?.mode, meta?.scope, meta?.tier].join(" "))
        && (!params.season || meta?.season === params.season)
        && (!params.split || meta?.split === params.split)
        && (!params.gameMode || meta?.mode === params.gameMode)
        && (!params.scope || meta?.scope === params.scope)
        && (!params.tier || meta?.tier === params.tier)
      )
      .slice(0, limit)
  };
}
