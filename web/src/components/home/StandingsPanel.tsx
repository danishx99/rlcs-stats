import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api";
import { useAsyncResource } from "../../hooks/useAsyncResource";
import { toOrgRosterId } from "../../utils/roster";
import TeamLogo from "../TeamLogo";
import PanelState from "../ui/PanelState";
import SkeletonRows from "../ui/SkeletonRows";

const VISIBLE_TEAMS = 8;

type StandingsPanelProps = {
  season: string;
  seasons: string[];
  onSeasonChange: (season: string) => void;
};

export default function StandingsPanel({ season, seasons, onSeasonChange }: StandingsPanelProps) {
  const [showAll, setShowAll] = useState(false);
  const { data, error } = useAsyncResource(async () => (season ? api.standings({ season }) : null), [season]);
  const rows = data?.rows ?? [];

  return (
    <section className="panel standings">
      <div className="panel-header">
        <h2>Standings</h2>
        <select aria-label="Season" value={season} onChange={(event) => onSeasonChange(event.target.value)}>
          {seasons.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
      </div>
      {error && <PanelState state="error" message="Failed to load standings." />}
      {!data && !error && <SkeletonRows rows={VISIBLE_TEAMS} rowHeight={34} />}
      <ol>
        {rows.slice(0, showAll ? rows.length : VISIBLE_TEAMS).map(({ rank, teamName, points, logoUrl }) => (
          <li key={teamName}>
            <Link to={`/rosters/${encodeURIComponent(toOrgRosterId(teamName))}`}>
              <span className="standings-rank">{rank}</span>
              <TeamLogo team={teamName} logoUrl={logoUrl} />
              <span>
                {teamName}
                <span className="standings-bar"><i style={{ width: `${(points / rows[0].points) * 100}%` }} /></span>
              </span>
              <span className="standings-points">{points.toLocaleString("en-US")}</span>
            </Link>
          </li>
        ))}
      </ol>
      {rows.length > VISIBLE_TEAMS && (
        <button type="button" className="text-button" onClick={() => setShowAll(!showAll)}>
          {showAll ? `Show top ${VISIBLE_TEAMS}` : `Show all ${rows.length} teams`}
        </button>
      )}
    </section>
  );
}
