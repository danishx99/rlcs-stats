-- Hash the ~60 distinct events, not every stats row, to find the requested one.
WITH event_match AS (
  SELECT *
  FROM (
    SELECT DISTINCT "Season", "Split", "Event", "mode", "scope", "tier"
    FROM stats
  ) e
  WHERE md5(
    LOWER(TRIM(COALESCE(e."Season", ''))) || '|' ||
    LOWER(TRIM(COALESCE(e."Split", ''))) || '|' ||
    LOWER(TRIM(COALESCE(e."Event", ''))) || '|' ||
    LOWER(TRIM(COALESCE(e."mode", ''))) || '|' ||
    LOWER(TRIM(COALESCE(e."scope", ''))) || '|' ||
    LOWER(TRIM(COALESCE(e."tier", '')))
  ) = $1
),
scoped AS (
  SELECT s."Season", s."Split", s."Event", s."mode", s."scope", s."tier", s."Date", s."Round", s."Unique ID", s.series_id
  FROM stats s
  JOIN event_match em
    ON s."mode" = em."mode"
   AND s."scope" = em."scope"
   AND s."tier" = em."tier"
   AND s."Season" = em."Season"
   AND s."Split" = em."Split"
   AND s."Event" = em."Event"
)
SELECT
  MIN(TRIM(scoped."Event")) AS event_name,
  MIN(TRIM(scoped."Season")) AS season,
  MIN(TRIM(scoped."Split")) AS split,
  MIN(TRIM(scoped."mode")) AS mode,
  MIN(TRIM(scoped."scope")) AS scope,
  MIN(TRIM(scoped."tier")) AS tier,
  MIN(scoped."Date"::text) AS min_date,
  MAX(scoped."Date"::text) AS max_date,
  COUNT(DISTINCT scoped.series_id) AS total_series,
  COUNT(DISTINCT NULLIF(TRIM(scoped."Unique ID"), '')) AS total_players,
  $1 AS event_id,
  CASE
    WHEN BOOL_OR(scoped."Round" IN ('GF','GF 1','GF1','GF 2','GF2')) THEN 'completed'
    ELSE 'in_progress'
  END AS status
FROM scoped;
