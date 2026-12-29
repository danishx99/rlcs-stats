import type { SeriesListRow } from "../types/api";
import { groupPlayoffRounds } from "../utils/events";
import SeriesScore from "./SeriesScore";

type PlayoffRoundsProps = {
  series: SeriesListRow[];
  /** Show only this many rounds, counted back from the final. */
  last?: number;
};

export default function PlayoffRounds({ series, last = Infinity }: PlayoffRoundsProps) {
  return (
    <div className="playoff-rounds">
      {groupPlayoffRounds(series).slice(-last).map(({ title, series: rows }) => (
        <div key={title} className={title === "Final" ? "final" : ""}>
          <h3>{title}</h3>
          <div>{rows.map((row) => <SeriesScore key={row.seriesId} series={row} />)}</div>
        </div>
      ))}
    </div>
  );
}
