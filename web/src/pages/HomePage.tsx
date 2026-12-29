import { useState } from "react";
import { Link } from "react-router-dom";
import { LEADERBOARDS_PATH } from "../components/SiteHeader";
import SiteSearch from "../components/SiteSearch";
import LatestEventPanel from "../components/home/LatestEventPanel";
import RecordsPanel from "../components/home/RecordsPanel";
import StandingsPanel from "../components/home/StandingsPanel";
import TopPlayersPanel from "../components/home/TopPlayersPanel";

type HomePageProps = {
  /** Newest first. Empty while loading. */
  seasons: string[];
};

export default function HomePage({ seasons }: HomePageProps) {
  const [selectedSeason, setSelectedSeason] = useState<string | null>(null);
  const latestSeason = seasons[0] ?? "";
  const season = selectedSeason ?? latestSeason;

  return (
    <main className="page home">
      <div className="hero">
        <h1>RLCS<span>SSA</span></h1>
        <p>Rocket League Championship Series stats for Sub-Saharan Africa</p>
        <SiteSearch />
        <nav>
          <Link to="/compare">Head to head</Link>
          <Link to={LEADERBOARDS_PATH}>Leaderboards</Link>
          <Link to="/events">Events</Link>
          <Link to="/series">Series</Link>
        </nav>
      </div>
      <RecordsPanel />
      <StandingsPanel season={season} seasons={seasons} onSeasonChange={setSelectedSeason} />
      <LatestEventPanel season={season} isLatestSeason={season === latestSeason} />
      <TopPlayersPanel season={season} />
    </main>
  );
}
