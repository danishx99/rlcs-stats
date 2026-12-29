import { Link } from "react-router-dom";
import { api } from "../../api";
import { useAsyncResource } from "../../hooks/useAsyncResource";
import { useTeamLogos } from "../../hooks/useTeamLogos";
import { eventTitle, formatDateRange, lastRegionalEvent } from "../../utils/events";
import PlayoffRounds from "../PlayoffRounds";
import PanelState from "../ui/PanelState";
import SkeletonBlock from "../ui/SkeletonBlock";
import { REGIONAL_3V3 } from "./track";

type LatestEventPanelProps = {
  season: string;
  isLatestSeason: boolean;
};

export default function LatestEventPanel({ season, isLatestSeason }: LatestEventPanelProps) {
  const { data, error } = useAsyncResource(async () => {
    if (!season) return null;
    const event = lastRegionalEvent((await api.events()).events, season)!;
    const { rows } = await api.seriesList({ ...REGIONAL_3V3, season, split: event.split, event: event.name });
    return { event, series: rows };
  }, [season]);
  const winner = data?.event.winner;
  const logo = useTeamLogos([winner]).get(winner?.toUpperCase() ?? "");
  const eventPath = data ? `/events/${encodeURIComponent(data.event.id)}` : "";

  return (
    <section className="panel latest-event">
      <div className="panel-header">
        <h2>{isLatestSeason ? "Latest event" : "Last event of the season"}</h2>
        {data && <Link className="text-link" to={eventPath}>Full results</Link>}
      </div>
      {error && <PanelState state="error" message="Failed to load the latest event." />}
      {!data && !error && <SkeletonBlock height={150} />}
      {data && (
        <div className="latest-event-body">
          <Link className="latest-event-winner" to={eventPath}>
            <span className="team-logo">{logo ? <img src={logo} alt="" /> : winner?.[0]}</span>
            <span>
              <small>{eventTitle(data.event)} winner</small>
              <strong>{winner}</strong>
              <small>{formatDateRange(data.event.minDate, data.event.maxDate)}</small>
            </span>
          </Link>
          <PlayoffRounds series={data.series} last={3} />
        </div>
      )}
    </section>
  );
}
