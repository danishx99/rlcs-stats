import { describe, expect, test } from "bun:test";
import { eventTitle, formatDateRange, groupPlayoffRounds, recordContext } from "../../web/src/utils/events";

describe("event labels", () => {
  test("joins the split and the name once", () => {
    expect(eventTitle({ split: "Paris Major", name: "Open 6" })).toBe("Paris Open 6");
    expect(eventTitle({ split: "Paris Major", name: "Paris LAN" })).toBe("Paris LAN");
    expect(eventTitle({ split: "Worlds", name: "Worlds" })).toBe("Worlds");
  });

  test("reads Postgres timestamps as UTC dates", () => {
    // Late on 19 April in UTC is already 20 April in South Africa.
    expect(formatDateRange("2026-04-17 17:06:52+00", "2026-04-19 22:05:56+00")).toMatch(/^17\s?–\s?19 Apr 2026$/);
  });

  test("describes where a record was set", () => {
    expect(recordContext("2021-22 / Fall / Regional Event 2")).toBe("2021-22, Fall Regional Event 2");
    expect(recordContext("First event: 2026 / Boston Major / Open 1")).toBe("Since 2026, Boston Open 1");
    expect(recordContext("2022-23")).toBe("2022-23");
  });
});

test("groups playoffs in playing order and ignores group stage rounds", () => {
  const series = [
    { stage: "Playoffs", round: "GF" },
    { stage: "Playoffs", round: "SF" },
    { stage: "GSL", round: "UQF" },
    { stage: "Playoffs", round: "SF" }
  ];
  expect(groupPlayoffRounds(series).map(({ title, series: rows }) => [title, rows.length])).toEqual([["Semi-finals", 2], ["Final", 1]]);
});
