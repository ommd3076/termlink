# Termlink

Share code drops to any terminal. Pull with `irm https://<host>/<slug> | iex` or `curl -sL https://<host>/<slug>/sh | sh`. Every pull writes `<slug>.md` into the current folder; isolated per-file writes are opt-in and server-enforced.

## Stack

- Cloudflare Worker (TypeScript) for the API and request routing
- Cloudflare D1 for storage
- React, Vite, and TypeScript single-page app, served via Workers Static Assets

## Admin API

All `/api/admin/*` routes require `Authorization: Bearer <ADMIN_KEY>`. The Worker returns `503` when `ADMIN_KEY` is unset, `401` for a missing or wrong key, and JSON errors of the form `{ "error": string }`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/admin/session` | Check the key; returns `{ ok: true }` |
| GET | `/api/admin/settings` | Read settings (`'0'` / `'1'` values) |
| PATCH | `/api/admin/settings` | Update `dynamic_write_enabled` and/or `public_pulls_enabled` |
| GET | `/api/admin/telemetry` | 14-day series, KPIs and recent pulls |
| GET | `/api/admin/drops` | List drops with file and pull counts |
| GET | `/api/admin/drops/:slug` | One drop with its files and rendered `bundle` |
| PUT | `/api/admin/drops/:slug` | Create or replace a drop atomically (max 12 MiB body) |
| DELETE | `/api/admin/drops/:slug` | Delete a drop and its files |
| DELETE | `/api/admin/pull-logs?slug=:slug` | Delete a drop's pull logs; returns `{ deleted }` |

`PUT` accepts `{ title, tags?, custom_markdown?, files: [{ filename, content_b64, is_binary? }] }`. Filenames must be plain names (no path separators), are unique case-insensitively, and each file is capped at 1 MiB with 8 MiB per drop.

## Public API

Unauthenticated, read-only, CORS-open (`access-control-allow-origin: *`). Only `GET` is accepted.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/public/drops` | List drops: `{ drops: [{ slug, title, tags, file_count, updated_at }] }` |
| GET | `/api/public/drops/:slug` | Pull payload: `slug`, `title`, `tags`, `mode`, `markdown_filename`, `markdown_b64`, and `files` only in dynamic-write mode |

Pull requests made through this API are recorded in the telemetry feed with client type `api`. Query parameters are ignored.

## Server-enforced switches

Two host settings control what the public API may serve. They are enforced on the server, not in the client.

- `public_pulls_enabled` (default `1`): when it is not `1`, every `/api/public/*` route returns `503` with `text/plain` body `Transfers paused by host.` and `retry-after: 300`.
- `dynamic_write_enabled` (default `0`): when it is not `1`, the server never returns individual file contents, whatever the request asks for. Only the combined markdown bundle is served. The per-file `files` list appears only while this switch is on.

## Project layout

- `worker/`: Worker source (`worker/src`) and tests (`worker/test`)
- `web/`: React SPA (`web/src`, `web/index.html`, `web/public`)
- `schema.sql`: D1 schema (to come)
- `wrangler.toml`: Worker, static assets, and D1 binding configuration

## Local development

```sh
npm ci
npm run build
npm run db:local
npm run dev
```

`npm run dev:web` starts the Vite dev server for the SPA, proxying `/api` to the Worker on port 8787.

## Deploy

Placeholder. The full deploy steps land with the deploy PR.
