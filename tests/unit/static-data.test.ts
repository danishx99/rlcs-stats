import { expect, test } from "bun:test";
import { searchIndex, staticDataPath, type SearchIndex } from "../../web/src/api/static-data";
import { imagePath } from "../../web/src/utils/image-path";

const index: SearchIndex = {
  players: [{ id: "P1", label: "Snowyy", type: "player", names: ["Snowyy", "Cherry"] }],
  teams: [{ id: "org:LIMITLESS", label: "Limitless", type: "team" }],
  rosters: [
    { id: "r1", label: "LIMITLESS", type: "roster" },
    { id: "r1", label: "LIMIT TWO", type: "roster" }
  ],
  stats: [{ id: "goals", label: "Goals", type: "stat" }],
  events: [
    { id: "e1", label: "Open 1", type: "event", meta: { season: "2026", mode: "3s" } },
    { id: "e2", label: "Open 1", type: "event", meta: { season: "2025", mode: "3s" } }
  ]
};

test("static file name does not depend on parameter order", () => {
  const a = staticDataPath("/api/standings", new URLSearchParams({ season: "2026", limit: "5" }));
  const b = staticDataPath("/api/standings", new URLSearchParams({ limit: "5", season: "2026" }));
  expect(a).toBe(b);
  expect(a).toMatch(/^\/data\/[\w.-]+\.json$/);
});

test("search finds players by alias", () => {
  expect(searchIndex(index, { q: "cherry" }).players.map((player) => player.id)).toEqual(["P1"]);
});

test("search lists a roster once, under the name that matched", () => {
  expect(searchIndex(index, { q: "limit" }).rosters.map((roster) => roster.label)).toEqual(["LIMITLESS"]);
  expect(searchIndex(index, { q: "two" }).rosters.map((roster) => roster.label)).toEqual(["LIMIT TWO"]);
});

test("search applies filters to events", () => {
  expect(searchIndex(index, { q: "open", season: "2026" }).events.map((event) => event.id)).toEqual(["e1"]);
});

test("image paths pick the next size up and keep equal names apart", () => {
  expect(imagePath("https://a.test/x/Logo One.png", 80)).toMatch(/^\/images\/logo-one-[0-9a-f]+-128\.webp$/);
  expect(imagePath("https://a.test/x/logo.png")).not.toBe(imagePath("https://b.test/x/logo.png"));
});
