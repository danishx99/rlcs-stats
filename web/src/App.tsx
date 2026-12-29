import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { wakeDatabase } from "./api";
import { useMeta } from "./hooks/useMeta";
import HomePage from "./pages/HomePage";
import ComparePage from "./pages/ComparePage";
import PlayerPage from "./pages/PlayerPage";
import RosterPage from "./pages/RosterPage";
import SeriesPage from "./pages/SeriesPage";
import StatPage from "./pages/StatPage";
import EventPage from "./pages/EventPage";
import EventsPage from "./pages/EventsPage";
import FeedbackPage from "./pages/FeedbackPage";
import SiteFooter from "./components/SiteFooter";
import SiteHeader from "./components/SiteHeader";

export default function App() {
  const { pathname } = useLocation();
  useEffect(wakeDatabase, []);
  // The braces matter: scrollTo returns a Promise in current Chrome, and React would call it as a cleanup function.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const { meta: baseMeta } = useMeta({
    mode: "3s",
    scope: "regional",
    tier: "none",
    season: "",
    split: "",
    event: ""
  });
  // Seasons are "2021-22" or "2026", so text order is also time order.
  const seasons = [...(baseMeta?.seasons ?? [])].sort().reverse();

  return (
    <>
      {pathname !== "/" && <SiteHeader />}
      <Routes>
        <Route path="/" element={<HomePage seasons={seasons} />} />
        <Route path="/compare" element={<ComparePage />} />
        <Route path="/players/:uniqueId" element={<PlayerPage />} />
        <Route path="/rosters/:rosterId" element={<RosterPage />} />
        <Route path="/stats/:statKey" element={<StatPage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/events/:eventId" element={<EventPage />} />
        <Route path="/series" element={<SeriesPage />} />
        {/* Local only: the public API cannot list feedback. */}
        {import.meta.env.DEV && <Route path="/feedback" element={<FeedbackPage />} />}
      </Routes>
      <SiteFooter />
    </>
  );
}
