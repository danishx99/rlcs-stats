import { Link } from "react-router-dom";
import { api } from "../../api";
import { useAsyncResource } from "../../hooks/useAsyncResource";
import type { TopQueryRow } from "../../types/api";
import { recordContext } from "../../utils/events";
import { toOrgRosterId } from "../../utils/roster";
import PanelState from "../ui/PanelState";
import SkeletonRows from "../ui/SkeletonRows";
import { REGIONAL_3V3 } from "./track";

const contextOf = (row: TopQueryRow) => recordContext((row.context ?? "").split(" • ")[0]);

function Holder({ row }: { row: TopQueryRow }) {
  if (row.entityType === "player") {
    return <Link to={`/players/${encodeURIComponent(row.id)}`}>{row.label}</Link>;
  }
  return (
    <>
      <Link to={`/rosters/${encodeURIComponent(toOrgRosterId(row.teamA!))}`}>{row.teamA}</Link>
      {" vs "}
      <Link to={`/rosters/${encodeURIComponent(toOrgRosterId(row.teamB!))}`}>{row.teamB}</Link>
    </>
  );
}

function Context({ row }: { row: TopQueryRow }) {
  return (
    <small>
      {row.eventId
        ? <Link to={`/events/${encodeURIComponent(row.eventId)}`}>{contextOf(row)}</Link>
        : contextOf(row)}
    </small>
  );
}

export default function RecordsPanel() {
  const { data, error } = useAsyncResource(() => api.insights({ ...REGIONAL_3V3, limit: 6 }), []);

  return (
    <section className="panel records">
      <div className="panel-header">
        <h2>Records</h2>
        <span className="panel-note">All seasons</span>
      </div>
      {error && <PanelState state="error" message="Failed to load records." />}
      {!data && !error && <SkeletonRows rows={6} rowHeight={52} />}
      {data?.categories.filter(({ rows }) => rows.length > 0).map(({ key, title, rows: [best, ...others] }) => (
        <details key={key}>
          <summary>
            <span>
              <small>{title}</small>
              <strong><Holder row={best} /></strong> <Context row={best} />
            </span>
            <span className="records-value">{best.valueDisplay}</span>
          </summary>
          <ol>
            {others.map((row, index) => (
              <li key={`${row.id}-${index}`}>
                <span>
                  <Holder row={row} /> <Context row={row} />
                </span>
                <span>{row.valueDisplay}</span>
              </li>
            ))}
          </ol>
        </details>
      ))}
    </section>
  );
}
