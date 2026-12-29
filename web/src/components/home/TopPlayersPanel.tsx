import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api";
import { useAsyncResource } from "../../hooks/useAsyncResource";
import { useTeamLogos } from "../../hooks/useTeamLogos";
import { formatStat } from "../../utils/format";
import { imageUrl } from "../../utils/normalize";
import PanelState from "../ui/PanelState";
import SkeletonBlock from "../ui/SkeletonBlock";
import { REGIONAL_3V3 } from "./track";

const METRICS = [
  { key: "rating", label: "Rating" },
  { key: "goals", label: "Goals" },
  { key: "assists", label: "Assists" },
  { key: "saves", label: "Saves" },
  { key: "shots", label: "Shots" },
  { key: "demos", label: "Demos" }
];
const PLAYER_COUNT = 6;
const MIN_GAMES = 25;
const PHOTO_PX = 512;

export default function TopPlayersPanel({ season }: { season: string }) {
  const [metric, setMetric] = useState("rating");
  const { data, error } = useAsyncResource(async () => {
    if (!season) return null;
    return api.statsTop({ ...REGIONAL_3V3, season, metric, type: "player", mode: "avg", minGames: MIN_GAMES, limit: PLAYER_COUNT });
  }, [season, metric]);
  const logos = useTeamLogos(data?.rows.map((row) => row.teams[0]) ?? []);

  return (
    <section className="panel top-players">
      <div className="panel-header">
        <h2>Top players, {season}</h2>
        <div className="tabs" role="group" aria-label="Stat">
          {METRICS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              className={`tab${key === metric ? " active" : ""}`}
              aria-pressed={key === metric}
              onClick={() => setMetric(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {error && <PanelState state="error" message="Failed to load the top players." />}
      <div className="player-cards">
        {!data && !error && Array.from({ length: PLAYER_COUNT }, (_, index) => <SkeletonBlock key={index} height={270} />)}
        {data?.rows.map((row) => {
          const photo = imageUrl(row.photoUrl, { size: PHOTO_PX });
          const hasPhoto = photo && !photo.includes("default");
          const team = row.teams[0] ?? "";
          const logo = logos.get(team.toUpperCase());
          return (
            <Link key={row.id} className="player-card" to={`/players/${encodeURIComponent(row.id)}`}>
              {hasPhoto
                ? <img className="player-card-photo" src={photo} alt="" />
                : <span className="player-card-photo">{logo ? <img src={logo} alt="" /> : row.label[0]}</span>}
              <strong>{row.label}</strong>
              <small>{team}</small>
              <span className="player-card-value">{formatStat(row.value, data.metric.format, "avg")}</span>
            </Link>
          );
        })}
      </div>
      <p className="panel-note">
        Regional 3v3, {metric === "rating" ? "average rating" : "average per game"}, at least {MIN_GAMES} games.
      </p>
    </section>
  );
}
