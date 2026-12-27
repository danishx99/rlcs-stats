-- Collapse stats to one row per event first, so the text search runs on ~60 rows.
WITH events AS (
  SELECT "Season", "Split", "Event", "mode", "scope", "tier", MIN("Date") AS min_date, MAX("Date") AS max_date
  FROM stats s
  WHERE "Event" IS NOT NULL
    {{where}}
  GROUP BY "Season", "Split", "Event", "mode", "scope", "tier"
)
SELECT
  md5(
    LOWER(TRIM(COALESCE("Season", ''))) || '|' ||
    LOWER(TRIM(COALESCE("Split", ''))) || '|' ||
    LOWER(TRIM(COALESCE("Event", ''))) || '|' ||
    LOWER(TRIM(COALESCE("mode", ''))) || '|' ||
    LOWER(TRIM(COALESCE("scope", ''))) || '|' ||
    LOWER(TRIM(COALESCE("tier", '')))
  ) AS event_id,
  MIN(TRIM("Event")) AS label,
  MIN(TRIM("Season")) AS season,
  MIN(TRIM("Split")) AS split,
  MIN(TRIM("mode")) AS mode,
  MIN(TRIM("scope")) AS scope,
  MIN(TRIM("tier")) AS tier,
  MIN(min_date)::text AS min_date,
  MAX(max_date)::text AS max_date
FROM events
WHERE (
    TRIM("Season") || ' ' || TRIM("Split") || ' ' || TRIM("Event") || ' ' || TRIM("mode") || ' ' || TRIM("scope") || ' ' || TRIM("tier")
  ) ILIKE {{likeParam}}
GROUP BY
  LOWER(TRIM(COALESCE("Season", ''))),
  LOWER(TRIM(COALESCE("Split", ''))),
  LOWER(TRIM(COALESCE("Event", ''))),
  LOWER(TRIM(COALESCE("mode", ''))),
  LOWER(TRIM(COALESCE("scope", ''))),
  LOWER(TRIM(COALESCE("tier", '')))
ORDER BY MAX(max_date) DESC NULLS LAST
LIMIT {{limitParam}};
