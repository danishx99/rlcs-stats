WITH params AS (
  SELECT
    CASE
      WHEN {{rosterIdParam}} LIKE 'org:%' OR {{rosterIdParam}} LIKE 'roster:%' THEN {{rosterIdParam}}
      ELSE 'roster:' || {{rosterIdParam}}
    END AS team_group_id
),
team_profiles_norm AS (
  SELECT
    UPPER(TRIM(tp."Team Name")) AS team_norm,
    MIN(tp."Team Name") AS org_name
  FROM team_profiles tp
  WHERE tp."Team Name" IS NOT NULL
    AND TRIM(tp."Team Name") <> ''
  GROUP BY UPPER(TRIM(tp."Team Name"))
),
-- Find the requested team's series first, so stats is read by index for only those series.
requested_series AS (
  SELECT sr.series_id, sr.team
  FROM series_roster sr
  LEFT JOIN team_profiles_norm tpn
    ON tpn.team_norm = UPPER(TRIM(sr.team))
  JOIN params p
    ON p.team_group_id = CASE
      WHEN tpn.org_name IS NOT NULL THEN 'org:' || tpn.team_norm
      ELSE 'roster:' || sr.roster_id
    END
),
team_scope AS (
  SELECT s.*
  FROM requested_series rs
  JOIN stats s
    ON s.series_id = rs.series_id
   AND s."Team" = rs.team
  {{where}}
)
SELECT
  team_scope."Season" AS season,
  COUNT(DISTINCT (team_scope.series_id, team_scope."Game")) AS games,
  COUNT(DISTINCT team_scope.series_id) AS series_played,
  {{goalsExpr}} AS goals,
  {{assistsExpr}} AS assists,
  {{savesExpr}} AS saves,
  {{demosExpr}} AS demos
FROM team_scope
GROUP BY team_scope."Season"
ORDER BY team_scope."Season";
