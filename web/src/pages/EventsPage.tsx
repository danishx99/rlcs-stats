import { Link } from "react-router-dom";
import { api } from "../api";
import TeamNameWithLogo from "../components/TeamNameWithLogo";
import PanelState from "../components/ui/PanelState";
import SkeletonRows from "../components/ui/SkeletonRows";
import { useAsyncResource } from "../hooks/useAsyncResource";
import { eventTitle, formatDateRange } from "../utils/events";

export default function EventsPage() {
  const { data, error } = useAsyncResource(() => api.events(), []);
  const seasons = [...new Set(data?.events.map((event) => event.season))];

  return (
    <main className="page events-page">
      <h1 className="page-heading">Events</h1>
      {error && <PanelState state="error" message="Failed to load events." />}
      {!data && !error && <SkeletonRows rows={10} rowHeight={36} />}
      {seasons.map((season) => (
        <section key={season} className="panel">
          <div className="panel-header"><h2>{season}</h2></div>
          <table>
            <thead>
              <tr><th>Event</th><th>Dates</th><th>Winner</th><th>Runner-up</th></tr>
            </thead>
            <tbody>
              {data!.events.filter((event) => event.season === season).map((event) => (
                <tr key={event.id}>
                  <td><Link to={`/events/${encodeURIComponent(event.id)}`}>{eventTitle(event)}</Link></td>
                  <td>{formatDateRange(event.minDate, event.maxDate)}</td>
                  {event.scope === "international" ? (
                    <td colSpan={2} className="muted">International event</td>
                  ) : (
                    <>
                      <td><TeamNameWithLogo team={event.winner} /></td>
                      <td><TeamNameWithLogo team={event.runnerUp} /></td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </main>
  );
}
