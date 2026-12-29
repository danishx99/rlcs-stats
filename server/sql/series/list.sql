WITH base AS (
  SELECT
    s.series_id,
    s."Date"::date AS match_date,
    s."mode" AS mode,
    s."scope" AS scope,
    s."tier" AS tier,
    s."Season" AS season,
    s."Split" AS split,
    s."Event" AS event,
    s."Stage" AS stage,
    s."Round" AS round,
    s."Day" AS day,
    s."Best of " AS best_of,
    s."Game Number" AS game_number,
    s."Team" AS team,
    s."Victory" AS victory,
    COALESCE(s."Goals_All Zones", 0) AS goals
  FROM stats s
  WHERE s.series_id IS NOT NULL
    AND s."Team" IS NOT NULL
    AND s."Team" <> ''
    {{where}}
),
-- Collapse to one row per series + team first, so counting teams needs no sort of every stats row.
series_teams AS (
  SELECT
    b.series_id,
    b.team,
    MIN(b.match_date) AS date,
    MIN(NULLIF(b.mode, '')) AS mode,
    MIN(NULLIF(b.scope, '')) AS scope,
    MIN(NULLIF(b.tier, '')) AS tier,
    MIN(NULLIF(b.season, '')) AS season,
    MIN(NULLIF(b.split, '')) AS split,
    MIN(NULLIF(b.event, '')) AS event,
    MIN(NULLIF(b.stage, '')) AS stage,
    MIN(NULLIF(b.round, '')) AS round,
    MIN(b.day) AS day,
    MAX(b.best_of) AS best_of
  FROM base b
  GROUP BY b.series_id, b.team
),
series_meta AS (
  SELECT
    t.series_id,
    MIN(t.date) AS date,
    MIN(t.mode) AS mode,
    MIN(t.scope) AS scope,
    MIN(t.tier) AS tier,
    MIN(t.season) AS season,
    MIN(t.split) AS split,
    MIN(t.event) AS event,
    MIN(t.stage) AS stage,
    MIN(t.round) AS round,
    MIN(t.day) AS day,
    MAX(t.best_of) AS best_of,
    MIN(t.team) AS team_a,
    MAX(t.team) AS team_b,
    COUNT(*) AS team_count
  FROM series_teams t
  GROUP BY t.series_id
),
games AS (
  SELECT
    b.series_id,
    MAX(b.best_of) AS best_of,
    BOOL_OR(b.team = sm.team_a) AND BOOL_OR(b.team = sm.team_b) AS both_teams_recorded,
    COALESCE(BOOL_OR(b.victory) FILTER (WHERE b.team = sm.team_a), false) AS team_a_flagged,
    COALESCE(BOOL_OR(b.victory) FILTER (WHERE b.team = sm.team_b), false) AS team_b_flagged,
    SUM(b.goals) FILTER (WHERE b.team = sm.team_a) AS team_a_goals,
    SUM(b.goals) FILTER (WHERE b.team = sm.team_b) AS team_b_goals
  FROM base b
  JOIN series_meta sm ON sm.series_id = b.series_id
  WHERE b.game_number IS NOT NULL
  GROUP BY b.series_id, b.game_number
),
-- The winner comes from the Victory flag, or from goals when neither team is flagged.
game_winners AS (
  SELECT
    g.series_id,
    g.best_of,
    g.both_teams_recorded AND (
      (g.team_a_flagged AND NOT g.team_b_flagged)
      OR (NOT g.team_a_flagged AND NOT g.team_b_flagged AND g.team_a_goals > g.team_b_goals)
    ) AS team_a_won,
    g.both_teams_recorded AND (
      (g.team_b_flagged AND NOT g.team_a_flagged)
      OR (NOT g.team_a_flagged AND NOT g.team_b_flagged AND g.team_b_goals > g.team_a_goals)
    ) AS team_b_won
  FROM games g
),
series_scores AS (
  SELECT
    gw.series_id,
    MAX(gw.best_of) AS best_of,
    COUNT(*) FILTER (WHERE gw.team_a_won) AS team_a_wins,
    COUNT(*) FILTER (WHERE gw.team_b_won) AS team_b_wins,
    COUNT(*) AS games_recorded
  FROM game_winners gw
  GROUP BY gw.series_id
),
series_totals AS (
  SELECT
    sm.series_id,
    sm.date,
    sm.mode,
    sm.scope,
    sm.tier,
    sm.season,
    sm.split,
    sm.event,
    sm.stage,
    sm.round,
    sm.day,
    COALESCE(ss.best_of, sm.best_of) AS best_of,
    sm.team_a,
    sm.team_b,
    COALESCE(ss.team_a_wins, 0) AS team_a_wins,
    COALESCE(ss.team_b_wins, 0) AS team_b_wins,
    COALESCE(ss.games_recorded, 0) AS games_recorded
  FROM series_meta sm
  LEFT JOIN series_scores ss ON ss.series_id = sm.series_id
  -- Filter here, not with HAVING above: Postgres would expect 1 series and choose slow plans.
  WHERE sm.team_count = 2
)
SELECT
  st.series_id,
  md5(
    LOWER(TRIM(COALESCE(st.season, ''))) || '|' ||
    LOWER(TRIM(COALESCE(st.split, ''))) || '|' ||
    LOWER(TRIM(COALESCE(st.event, ''))) || '|' ||
    LOWER(TRIM(COALESCE(st.mode, ''))) || '|' ||
    LOWER(TRIM(COALESCE(st.scope, ''))) || '|' ||
    LOWER(TRIM(COALESCE(st.tier, '')))
  ) AS event_id,
  st.date,
  st.mode,
  st.scope,
  st.tier,
  st.season,
  st.split,
  st.event,
  st.stage,
  st.round,
  st.day,
  st.best_of,
  st.team_a,
  st.team_b,
  st.team_a_wins,
  st.team_b_wins,
  st.games_recorded
FROM series_totals st
{{seriesWhere}}
ORDER BY st.date DESC NULLS LAST, st.series_id DESC;
