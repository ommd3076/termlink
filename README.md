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
| POST | `/api/admin/drops` | Create a drop; returns `201 { drop }`. Issues a code unless `slug` is given |
| GET | `/api/admin/codes/new` | Reserve an unused drop code: `{ code }` |
| GET | `/api/admin/drops/:slug` | One drop with its files and rendered `bundle` |
| PUT | `/api/admin/drops/:slug` | Create or replace a drop atomically (max 12 MiB body) |
| DELETE | `/api/admin/drops/:slug` | Delete a drop and its files |
| DELETE | `/api/admin/pull-logs?slug=:slug` | Delete a drop's pull logs; returns `{ deleted }` |

`PUT` accepts `{ title, tags?, custom_markdown?, files: [{ filename, content_b64, is_binary? }] }`.

## Drop codes

Every drop has a short numeric code, and the code is its slug, so a pull is just `irm https://<host>/482 | iex` or `curl -sL https://<host>/482/sh | sh`. Codes are 3 to 8 digits with no leading zero. `POST /api/admin/drops` takes the same body as `PUT`, plus an optional `slug`:

- Omit `slug` (or send an empty string) and the server issues a random code. It tries three-digit codes first, then four, and so on up to eight digits, moving on after six collisions at each length.
- Send `slug` to choose the code yourself. A purely numeric slug must be 3 to 8 digits with no leading zero (`400 codes are 3-8 digits, no leading zero` otherwise). Other custom slugs must be valid slugs (`400 invalid slug` otherwise). A slug that already exists returns `409 code "<slug>" is already taken`.
- Success returns `201` with `{ drop }`. `PUT /api/admin/drops/:slug` still replaces an existing drop.

Codes are case-insensitive in pull URLs, so `irm https://<host>/K7Q2MX | iex` finds the same drop as the lowercase code. A code that does not exist gets a plain-text 404 that suggests checking the code and re-running the menu command.

To reserve a code without creating the drop, call `GET /api/admin/codes/new`. The code is not stored until a drop is created with it.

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

## Pulling drops

Every pull writes `<slug>.md` into the folder you run it from. Whether anything else is written depends on the server's `dynamic_write_enabled` switch.

| Route | Client | Purpose |
| --- | --- | --- |
| `GET /<slug>` | Windows PowerShell 5.1 or 7 | `irm https://<host>/<slug> \| iex` |
| `GET /<slug>/sh` | Any POSIX shell | `curl -sL https://<host>/<slug>/sh \| sh` |
| `GET /<slug>/md` | Any HTTP client | Raw combined markdown, served as a download (`<slug>.md`) |
| `GET /` | Chosen by User-Agent | Interactive menu: PowerShell menu for PowerShell, POSIX menu for curl or Wget; browsers get the web app |

Add `?ps=1` or `?sh=1` to `/` to force a menu flavour. The menus list live drops and ask for a number or slug. The POSIX menu reads the answer from `/dev/tty`, so run it from an interactive terminal. Menus are not logged as pulls.

- **MD-ONLY** (default, `dynamic_write_enabled = 0`): the script writes `<slug>.md` only. It creates no folders and touches no other file.
- **DYNAMIC** (`dynamic_write_enabled = 1`): the script also writes every drop file, byte for byte, into `<slug>-files/` inside the current folder. Other files in the current folder are left alone; only `<slug>.md` is replaced.

Both modes write the markdown bundle byte for byte. `/<slug>/md` is always md-only, whatever the switch says.

### Visual Studio helper (PowerShell only)

When a `*.njsproj` sits directly in the destination folder, the PowerShell pull backs it up once to `<name>.njsproj.bak` and appends `Content` entries (and a `Folder` entry in DYNAMIC mode) for the files it just wrote that the project does not list yet. It never removes entries, and a failure is reported as a warning without stopping the pull. The POSIX script does not touch project files.

### Checking a local server

With `wrangler dev` running and `ADMIN_KEY=dev-key` in `.dev.vars`, run `scripts/smoke-local.sh [URL]` (default `http://127.0.0.1:8787`). It seeds a `smoke-test` drop, exercises every pull route, the paused switch and the dynamic switch, and removes the drop when it finishes.

## Project layout

- `worker/`: Worker source (`worker/src`) and tests (`worker/test`)
- `web/`: React SPA (`web/src`, `web/index.html`, `web/public`)
- `schema.sql`: D1 schema
- `scripts/smoke-local.sh`: end-to-end checks against a running Worker
- `wrangler.toml`: Worker, static assets, and D1 binding configuration

## Local development

```sh
npm ci
npm run build
npm run db:local
npm run dev
```

`npm run dev:web` starts the Vite dev server for the SPA, proxying `/api` to the Worker on port 8787.

## Live deployment

Live at **https://termlink.cerenetics-om.workers.dev**

Pull from Windows PowerShell:

```powershell
irm https://termlink.cerenetics-om.workers.dev/<code> | iex
```

Pull from any POSIX shell:

```sh
curl -sL https://termlink.cerenetics-om.workers.dev/<code>/sh | sh
```

Open the menu for every live drop: `irm https://termlink.cerenetics-om.workers.dev | iex` (PowerShell) or `curl -sL https://termlink.cerenetics-om.workers.dev | sh` (POSIX).

### Deploy steps

Run from the repository root with Node 20 or later.

```sh
npx wrangler login
npx wrangler d1 create termlink-db              # then put the printed database_id in wrangler.toml
npx wrangler d1 execute termlink-db --remote --file=schema.sql
printf "%s" "$ADMIN_KEY" | npx wrangler secret put ADMIN_KEY
npm run build
npx wrangler deploy
```

Generate `ADMIN_KEY` with `node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"` and keep it out of the repository. The schema is idempotent, so re-applying it is safe.

### Verify the live site

`scripts/verify-live.mjs` runs end-to-end checks against a deployment and needs no dependencies (Node 20+):

```sh
ADMIN_KEY="$(cat <path-to-key-file>)" node scripts/verify-live.mjs https://termlink.cerenetics-om.workers.dev
```

It prints a PASS/FAIL table, exits non-zero on any failure, and removes its own drop and pull logs afterwards. It also restores both host switches to their original values. Set `KEEP=1` to leave the test drop in place for a manual terminal check.
