import { Hono } from "hono";
import { cors } from "hono/cors";
import { bodyLimit } from "hono/body-limit";
import { pool } from "./src/db";
import { handleCompare, handleCompareHistory } from "./src/routes/compare";
import { handleFeatured } from "./src/routes/featured";
import { handleFeedbackSubmit } from "./src/routes/feedback";
import { handleInsights } from "./src/routes/insights";
import { handleMeta, handleMetaColumns } from "./src/routes/meta";
import { handlePlayers, handlePlayerProfile, handlePlayerResults, handlePlayerSeason } from "./src/routes/players";
import { handleRosterProfile, handleRosterResults, handleRosterSeason } from "./src/routes/rosters";
import { handleSearch } from "./src/routes/search";
import { handleSeriesDetail, handleSeriesList, handleSeriesMeta } from "./src/routes/series";
import { handleStandings } from "./src/routes/standings";
import { handleStatsTop } from "./src/routes/stats";
import { handleEventDetail, handleEventsList } from "./src/routes/events";
import { FEEDBACK_SUBMIT_LIMIT, createRateLimiter } from "./src/middleware/rate-limit";

// The public API. Vercel serves it from api/index.ts; server/index.ts adds local-only routes.
export const app = new Hono();

const feedbackSubmitRateLimit = createRateLimiter(FEEDBACK_SUBMIT_LIMIT).middleware;

app.use("*", cors({
  origin: "*",
  allowMethods: ["GET", "POST", "PATCH", "OPTIONS"],
  allowHeaders: ["Content-Type", "ngrok-skip-browser-warning"]
}));

// 32 KB body limit on feedback writes (matches previous readJsonBody cap)
export const feedbackBodyLimit = bodyLimit({
  maxSize: 32 * 1024,
  onError: (c) => c.json({ error: "Payload too large" }, 413)
});

app.get("/api/health", (c) => c.json({ ok: true, time: new Date().toISOString() }));

// Wakes the database when a visitor arrives. Neon suspends it after 5 idle minutes, and the first
// read afterwards is slow. Reading the whole table also puts it back in Postgres's cache.
app.get("/api/wake", async (c) => {
  await pool.query('SELECT SUM("Score_All Zones") FROM stats');
  c.header("Cache-Control", "public, max-age=0, s-maxage=240");
  return c.json({ ok: true });
});

app.get("/api/meta/columns", (c) => handleMetaColumns(c));
app.get("/api/meta", (c) => handleMeta(c));
app.get("/api/series/meta", (c) => handleSeriesMeta(c));
app.get("/api/series", (c) => handleSeriesList(c));
app.get("/api/series/:seriesId", (c) => handleSeriesDetail(c, c.req.param("seriesId")));
app.get("/api/search", (c) => handleSearch(c));
app.get("/api/players", (c) => handlePlayers(c));
app.get("/api/players/:playerId", (c) => handlePlayerProfile(c, c.req.param("playerId")));
app.get("/api/players/:playerId/season", (c) => handlePlayerSeason(c, c.req.param("playerId")));
app.get("/api/players/:playerId/results", (c) => handlePlayerResults(c, c.req.param("playerId")));
app.get("/api/rosters/:rosterId", (c) => handleRosterProfile(c, c.req.param("rosterId")));
app.get("/api/rosters/:rosterId/season", (c) => handleRosterSeason(c, c.req.param("rosterId")));
app.get("/api/rosters/:rosterId/results", (c) => handleRosterResults(c, c.req.param("rosterId")));
app.get("/api/compare/history", (c) => handleCompareHistory(c));
app.get("/api/compare", (c) => handleCompare(c));
app.get("/api/stats/top", (c) => handleStatsTop(c));
app.get("/api/featured", (c) => handleFeatured(c));
app.get("/api/standings", (c) => handleStandings(c));
app.get("/api/insights", (c) => handleInsights(c));
app.get("/api/events", (c) => handleEventsList(c));
app.get("/api/events/:eventName", (c) => handleEventDetail(c, c.req.param("eventName")));
app.post("/api/feedback", feedbackSubmitRateLimit, feedbackBodyLimit, (c) => handleFeedbackSubmit(c));

const apiMethodRules: Array<{ pattern: RegExp; methods: Set<string> }> = [
  { pattern: /^\/api\/health$/, methods: new Set(["GET"]) },
  { pattern: /^\/api\/wake$/, methods: new Set(["GET"]) },
  { pattern: /^\/api\/meta\/columns$/, methods: new Set(["GET"]) },
  { pattern: /^\/api\/meta$/, methods: new Set(["GET"]) },
  { pattern: /^\/api\/series\/meta$/, methods: new Set(["GET"]) },
  { pattern: /^\/api\/series$/, methods: new Set(["GET"]) },
  { pattern: /^\/api\/series\/[^/]+$/, methods: new Set(["GET"]) },
  { pattern: /^\/api\/search$/, methods: new Set(["GET"]) },
  { pattern: /^\/api\/players$/, methods: new Set(["GET"]) },
  { pattern: /^\/api\/players\/[^/]+$/, methods: new Set(["GET"]) },
  { pattern: /^\/api\/players\/[^/]+\/season$/, methods: new Set(["GET"]) },
  { pattern: /^\/api\/players\/[^/]+\/results$/, methods: new Set(["GET"]) },
  { pattern: /^\/api\/rosters\/[^/]+$/, methods: new Set(["GET"]) },
  { pattern: /^\/api\/rosters\/[^/]+\/season$/, methods: new Set(["GET"]) },
  { pattern: /^\/api\/rosters\/[^/]+\/results$/, methods: new Set(["GET"]) },
  { pattern: /^\/api\/compare\/history$/, methods: new Set(["GET"]) },
  { pattern: /^\/api\/compare$/, methods: new Set(["GET"]) },
  { pattern: /^\/api\/stats\/top$/, methods: new Set(["GET"]) },
  { pattern: /^\/api\/featured$/, methods: new Set(["GET"]) },
  { pattern: /^\/api\/standings$/, methods: new Set(["GET"]) },
  { pattern: /^\/api\/insights$/, methods: new Set(["GET"]) },
  { pattern: /^\/api\/events$/, methods: new Set(["GET"]) },
  { pattern: /^\/api\/events\/[^/]+$/, methods: new Set(["GET"]) },
  { pattern: /^\/api\/feedback$/, methods: new Set(["GET", "POST"]) },
  { pattern: /^\/api\/feedback\/[^/]+$/, methods: new Set(["PATCH"]) }
];

app.notFound((c) => {
  const path = c.req.path;
  const method = c.req.method.toUpperCase();
  const matchedRule = apiMethodRules.find((rule) => rule.pattern.test(path));
  if (matchedRule && !matchedRule.methods.has(method)) {
    return c.json({ error: "Method not allowed" }, 405);
  }
  return c.json({ error: "Not found" }, 404);
});
app.onError((err, c) => {
  console.error(err);
  return c.json({ error: "Internal server error" }, 500);
});
