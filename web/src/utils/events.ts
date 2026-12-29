import type { EventSummary } from "../types/api";

export function isInternationalEvent(eventName: string, internationalEvents: string[] = []) {
  const normalized = eventName.trim().toLowerCase();
  return internationalEvents.some((event) => event.trim().toLowerCase() === normalized);
}

export function sortEventsLanLast(events: string[], internationalEvents: string[] = []) {
  const nonLan: string[] = [];
  const lan: string[] = [];

  for (const eventName of events) {
    if (isInternationalEvent(eventName, internationalEvents)) {
      lan.push(eventName);
    } else {
      nonLan.push(eventName);
    }
  }

  return [...nonLan, ...lan];
}

type NamedEvent = Pick<EventSummary, "name" | "split">;

/** "Paris Major" + "Open 6" reads "Paris Open 6". LANs and one-off events already have the full name. */
export function eventTitle({ name, split }: NamedEvent) {
  const place = split.replace(/ Major$/, "");
  return name.startsWith(place) ? name : `${place} ${name}`;
}

/** The list is newest first, so the first match is the season's last event. */
export function lastRegionalEvent(events: EventSummary[], season: string) {
  return events.find((event) => event.season === season && event.mode === "3s" && event.scope === "regional");
}

/** "17–19 Apr 2026", or "30 Jan – 1 Feb 2026" across months. */
export function formatDateRange(start: string, end: string) {
  const formatter = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  // Postgres writes "2026-04-17 17:06:52+00". The date part is enough, and every browser can read it.
  return formatter.formatRange(new Date(start.slice(0, 10)), new Date(end.slice(0, 10)));
}

/** "2021-22 / Fall / Regional Event 2" reads "2021-22, Fall Regional Event 2". */
export function recordContext(context: string) {
  const isDebut = context.startsWith("First event: ");
  const [season, split, name] = context.replace("First event: ", "").split(" / ");
  const label = name ? `${season}, ${eventTitle({ name, split })}` : season;
  return isDebut ? `Since ${label}` : label;
}

const PLAYOFF_STAGES = ["Playoffs", "Double Elim"];
const PLAYOFF_ROUNDS: Array<{ rounds: string[]; title: string }> = [
  { rounds: ["R1"], title: "Round 1" },
  { rounds: ["UR1"], title: "Upper round 1" },
  { rounds: ["LR1"], title: "Lower round 1" },
  { rounds: ["LR2"], title: "Lower round 2" },
  { rounds: ["UQF"], title: "Upper quarter-finals" },
  { rounds: ["QF"], title: "Quarter-finals" },
  { rounds: ["LR3"], title: "Lower round 3" },
  { rounds: ["LQF"], title: "Lower quarter-finals" },
  { rounds: ["USF"], title: "Upper semi-finals" },
  { rounds: ["LSF"], title: "Lower semi-finals" },
  { rounds: ["SF"], title: "Semi-finals" },
  { rounds: ["UF"], title: "Upper final" },
  { rounds: ["LF"], title: "Lower final" },
  { rounds: ["GF", "GF 1", "GF 2"], title: "Final" }
];

/** Playoff rounds in playing order, without the empty ones. */
export function groupPlayoffRounds<T extends { stage: string | null; round: string | null }>(series: T[]) {
  const playoffs = series.filter(({ stage }) => PLAYOFF_STAGES.includes(stage ?? ""));
  return PLAYOFF_ROUNDS
    .map(({ rounds, title }) => ({
      title,
      series: playoffs
        .filter(({ round }) => rounds.includes(round ?? ""))
        .sort((a, b) => a.round!.localeCompare(b.round!))
    }))
    .filter((group) => group.series.length > 0);
}
