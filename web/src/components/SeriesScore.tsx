import { Link } from "react-router-dom";
import type { SeriesListRow } from "../types/api";
import { toOrgRosterId } from "../utils/roster";

type SeriesScoreProps = {
  series: Pick<SeriesListRow, "teamA" | "teamB" | "teamAWins" | "teamBWins">;
};

export default function SeriesScore({ series }: SeriesScoreProps) {
  const sides = [
    { team: series.teamA!, wins: series.teamAWins, won: series.teamAWins > series.teamBWins },
    { team: series.teamB!, wins: series.teamBWins, won: series.teamBWins > series.teamAWins }
  ];
  return (
    <div className="series-score">
      {sides.map(({ team, wins, won }) => (
        <div key={team} className={won ? "won" : ""}>
          <Link to={`/rosters/${encodeURIComponent(toOrgRosterId(team))}`}>{team}</Link>
          <span>{wins}</span>
        </div>
      ))}
    </div>
  );
}
