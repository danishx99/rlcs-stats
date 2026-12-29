import { Link, NavLink } from "react-router-dom";
import SiteSearch from "./SiteSearch";

export const LEADERBOARDS_PATH = "/stats/score?gameMode=3s&scope=regional&tier=none";

export default function SiteHeader() {
  return (
    <header className="site-header">
      <Link className="site-mark" to="/">RLCS<span>SSA</span></Link>
      <nav>
        <NavLink to={LEADERBOARDS_PATH} className={({ isActive }) => (isActive ? "active" : "")}>Leaderboards</NavLink>
        <NavLink to="/compare">Head to head</NavLink>
        <NavLink to="/events">Events</NavLink>
        <NavLink to="/series">Series</NavLink>
      </nav>
      <SiteSearch />
    </header>
  );
}
