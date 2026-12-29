WITH team_profiles_norm AS (
  SELECT
    UPPER(TRIM(tp."Team Name")) AS team_norm,
    MIN(tp."Team Name") AS org_name,
    MIN(tp."Logo Link") AS logo_url
  FROM team_profiles tp
  WHERE tp."Team Name" IS NOT NULL
    AND TRIM(tp."Team Name") <> ''
  GROUP BY UPPER(TRIM(tp."Team Name"))
),
grouped AS (
  SELECT
    sr.series_id,
    TRIM(sr.team) AS team_label,
    UPPER(TRIM(sr.team)) AS team_norm,
    sr.roster_id,
    sr.starters,
    tpn.org_name,
    tpn.logo_url,
    CASE
      WHEN tpn.org_name IS NOT NULL THEN 'org:' || tpn.team_norm
      ELSE 'org:' || UPPER(TRIM(sr.team))
    END AS team_group_id,
    COALESCE(tpn.org_name, TRIM(sr.team)) AS display_name
  FROM series_roster sr
  LEFT JOIN team_profiles_norm tpn
    ON tpn.team_norm = UPPER(TRIM(sr.team))
),
-- Filter before touching stats: only the matching teams' series need a date.
matching AS (
  SELECT g.*, sd.latest_date
  FROM grouped g
  JOIN LATERAL (
    SELECT MAX(s."Date") AS latest_date, COUNT(*) AS rows_in_filter
    FROM stats s
    WHERE s.series_id = g.series_id
      AND s."Team" = g.team_norm
      {{where}}
  ) sd ON sd.rows_in_filter > 0
  WHERE g.display_name ILIKE {{likeParam}}
     OR g.team_label ILIKE {{likeParam}}
),
ranked AS (
  SELECT
    g.*,
    ROW_NUMBER() OVER (
      PARTITION BY g.team_group_id
      ORDER BY g.latest_date DESC NULLS LAST, g.roster_id, g.team_label
    ) AS rn
  FROM matching g
),
latest_roster AS (
  SELECT *
  FROM ranked
  WHERE rn = 1
),
starter_profiles AS (
  SELECT
    lr.team_group_id,
    starter_id,
    COALESCE(MIN(p."Primary Handle"), MIN(s."Player Name")) AS handle
  FROM latest_roster lr
  CROSS JOIN LATERAL unnest(lr.starters) AS starter_id
  LEFT JOIN players p ON p."Unique ID" = starter_id
  LEFT JOIN stats s ON s."Unique ID" = starter_id
  GROUP BY lr.team_group_id, starter_id
)
SELECT
  lr.team_group_id AS id,
  lr.display_name AS label,
  (SELECT json_agg(sp.handle ORDER BY sp.handle)
   FROM starter_profiles sp
   WHERE sp.team_group_id = lr.team_group_id) AS starters,
  lr.logo_url
FROM latest_roster lr
ORDER BY lr.latest_date DESC NULLS LAST, lr.display_name
LIMIT {{limitParam}};
