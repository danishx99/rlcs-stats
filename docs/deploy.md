# Deployment

The site runs on free plans: Vercel Hobby (frontend and API) and Neon (Postgres, Frankfurt).

```
Browser ─▶ Vercel CDN ─▶ /assets, /images   static files
                      ─▶ /data/*.json       prepared API responses (default pages, search index)
                      ─▶ /api/*             Hono on a Vercel Function (fra1) ─▶ Neon Postgres
```

## Why the prepared JSON exists

Neon suspends the database after 5 idle minutes. Waking it adds a few seconds to the next request. The data changes only
when CSVs are loaded, so the build saves the responses that the default pages need. `fetchJson()` in
`web/src/api/index.ts` looks for a prepared file first, and calls the API when there is none (custom filters,
comparisons). `GET /api/wake` starts the database when a visitor arrives, so it is usually ready by then.

| File | Role |
|---|---|
| `vercel.json` | Build, region, function, rewrites, cache headers |
| `api/index.ts` | Vercel entry point for `server/app.ts` |
| `scripts/build-static-data.ts` | Writes `web/public/data` during the build (not committed) |
| `scripts/build-images.ts` | Writes `web/public/images` and `web/src/data/images.json` (committed) |

If you change a default request on a page, change `build-static-data.ts` too. Otherwise that page calls the API.

## Vercel account

The project is in Danish's **personal** Vercel account, not the work account. Its login is in a separate folder:

```bash
alias vercel-personal='vercel -Q ~/.config/vercel-personal --scope danishx99s-projects'
vercel-personal deploy          # preview
vercel-personal deploy --prod   # production
```

## Load new data

```bash
# 1. Load the CSVs into Neon. The URL is in ~/.config/rlcs-stats/neon.env
#    (vercel-personal env pull ~/.config/rlcs-stats/neon.env)
DATABASE_URL='<DATABASE_URL_UNPOOLED>' bun run db:load
# 2. Only if the CSVs name new photos or logos. Commit the result.
bun run build:images
# 3. Deploy. This rebuilds the prepared JSON and clears the CDN cache.
vercel-personal deploy --prod
```

Do not put the Neon URL in `.env` or `.env.local`. Bun loads both, so local commands would change live data.

## Feedback

Visitors can submit feedback. Only the local server can list or update it, because submissions contain visitor details and
there is no login. To read live feedback, start the local API with the Neon URL and open `/feedback`.
