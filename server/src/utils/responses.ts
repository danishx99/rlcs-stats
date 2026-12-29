import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";

// Data changes only when CSVs are loaded, which is followed by a deploy, and a deploy clears the CDN.
const DEFAULT_READ_CACHE_CONTROL = "public, max-age=60, s-maxage=86400, stale-while-revalidate=604800";

export function jsonCached(
  c: Context,
  payload: unknown,
  status: ContentfulStatusCode = 200,
  cacheControl: string = DEFAULT_READ_CACHE_CONTROL
) {
  c.header("Cache-Control", cacheControl);
  return c.json(payload as Record<string, unknown>, status);
}

export function errorJson(c: Context, status: ContentfulStatusCode, message: string) {
  return c.json({ error: message }, status);
}
