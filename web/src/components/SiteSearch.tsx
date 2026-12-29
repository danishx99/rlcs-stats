import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import type { SearchResponse } from "../types/api";
import { imageUrl, DEFAULT_PLAYER_PHOTO } from "../utils/normalize";
import { eventTitle } from "../utils/events";
import TeamLogo from "./TeamLogo";

const SEARCH_DEBOUNCE_MS = 200;
const AVATAR_PX = 80;

type ResultLink = { key: string; to: string; label: string; detail?: string | null; image: ReactNode };

function toGroups({ players, teams, stats, events }: SearchResponse): Array<{ title: string; links: ResultLink[] }> {
  return [
    {
      title: "Players",
      links: players.slice(0, 5).map(({ id, label, meta }) => ({
        key: id,
        to: `/players/${encodeURIComponent(id)}`,
        label,
        detail: meta?.realName,
        image: <img src={imageUrl(meta?.photoUrl, { size: AVATAR_PX }) ?? DEFAULT_PLAYER_PHOTO} alt="" />
      }))
    },
    {
      title: "Teams",
      links: teams.slice(0, 5).map(({ id, label, meta }) => ({
        key: id,
        to: `/rosters/${encodeURIComponent(id)}`,
        label,
        detail: meta?.starters?.join(", "),
        image: <TeamLogo team={label} logoUrl={meta?.photoUrl} />
      }))
    },
    {
      title: "Events",
      links: (events ?? []).slice(0, 5).map(({ id, label, meta }) => ({
        key: id,
        to: `/events/${encodeURIComponent(id)}`,
        label: eventTitle({ name: label, split: meta?.split ?? "" }),
        detail: meta?.season,
        image: null
      }))
    },
    {
      title: "Stats",
      links: stats.slice(0, 4).map(({ id, label }) => ({
        key: id,
        to: `/stats/${encodeURIComponent(id)}`,
        label,
        image: null
      }))
    }
  ].filter((group) => group.links.length > 0);
}

export default function SiteSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setResults(null);
    setFailed(false);
    if (!query.trim()) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      // No game mode, so results include 1v1 and 2v2.
      api.search({ q: query }, { signal: controller.signal })
        .then((response) => { if (!controller.signal.aborted) setResults(response); })
        .catch((error) => {
          if (controller.signal.aborted) return;
          console.error(error);
          setFailed(true);
        });
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    function clearOnOutsideClick(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setQuery("");
    }
    document.addEventListener("mousedown", clearOnOutsideClick);
    return () => document.removeEventListener("mousedown", clearOnOutsideClick);
  }, []);

  const groups = results ? toGroups(results) : [];
  const status = failed
    ? "Search failed. Please try again."
    : !results
      ? "Searching..."
      : groups.length === 0 ? "No results found" : null;

  return (
    <div className="site-search" ref={rootRef} onKeyDown={(event) => { if (event.key === "Escape") setQuery(""); }}>
      <input
        type="search"
        placeholder="Find a player, team, event or stat"
        aria-label="Find a player, team, event or stat"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {query.trim() && (
        <div className="site-search-results">
          {status && <p>{status}</p>}
          {groups.map(({ title, links }) => (
            <div key={title}>
              <h3>{title}</h3>
              {links.map(({ key, to, label, detail, image }) => (
                <Link key={key} to={to} onClick={() => setQuery("")}>
                  {image}
                  <strong>{label}</strong>
                  {detail && <span>{detail}</span>}
                </Link>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
