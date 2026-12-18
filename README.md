# Termlink

Live site: https://termlink.tlnk.workers.dev (free file sharing for code and text, no sign-up).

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
| PATCH | `/api/admin/drops/:slug` | Set `keep_forever` and/or `hidden` (booleans). `keep_forever: true` removes the 20-day expiry |
| DELETE | `/api/admin/drops/:slug` | Delete a drop and its files |
| GET | `/api/admin/reports` | Abuse reports, newest first: `{ reports: [{ id, drop_slug, reason, created_at }] }` |
| DELETE | `/api/admin/reports/:id` | Dismiss one report |
| DELETE | `/api/admin/pull-logs?slug=:slug` | Delete a drop's pull logs; returns `{ deleted }` |

`PUT` accepts `{ title, tags?, custom_markdown?, files: [{ path, content_b64 }] }`. The legacy `filename` key still works for a flat name; when both are sent, `path` wins.

### Folder paths

A file's `path` may include folders, such as `models/User.js`. The rules:

- Segments are joined by `/`. Each segment follows the filename rules: letters, digits and `. _ + @ ( ) -`, up to 128 characters, no reserved Windows device names.
- At most 5 levels deep and 200 characters in total.
- Rejected: a leading `/`, backslashes, colons (so no drive letters), empty segments (`a//b`, trailing `/`), `.` and `..` segments, and any segment with spaces at its edges.
- Duplicates are checked case-insensitively on the full path, so `Models/User.js` and `models/user.js` clash. A file and a folder cannot share a name (`models` and `models/User.js` together is an error).

The full path is stored as the file's name. Markdown headings show it (`## models/User.js`), and the language comes from the last segment's extension. The bundle lists root files first, then folders alphabetically, with files sorted inside each folder.

### Text-only uploads

Termlink shares code and text. Every file must decode as UTF-8 with no NUL byte. A byte-order mark is fine. Anything else (images, archives, UTF-16 files) is refused with `400`, for example `"logo.png" is not a text file. Termlink shares code and text only.` The `is_binary` field is no longer used for new uploads. Drops stored before this rule keep their old binary flag and still render with a note that the file is not inlined.

## Drop codes

Every drop has a short numeric code, and the code is its slug, so a pull is just `irm https://<host>/482 | iex` or `curl -sL https://<host>/482/sh | sh`. Codes are 3 to 8 digits with no leading zero. `POST /api/admin/drops` takes the same body as `PUT`, plus an optional `slug`:

- Omit `slug` (or send an empty string) and the server issues a random code. It tries three-digit codes first, then four, and so on up to eight digits, moving on after six collisions at each length.
- Send `slug` to choose the code yourself. A purely numeric slug must be 3 to 8 digits with no leading zero (`400 codes are 3-8 digits, no leading zero` otherwise). Other custom slugs must be valid slugs (`400 invalid slug` otherwise). A slug that already exists returns `409 code "<slug>" is already taken`.
- Success returns `201` with `{ drop }`. `PUT /api/admin/drops/:slug` still replaces an existing drop.

Public drops (guest and user uploads, see below) get seven-digit codes with no leading zero, drawn at random with collision retry. Admin codes keep the 3 to 8 digit rule above.

Codes are case-insensitive in pull URLs, so `irm https://<host>/K7Q2MX | iex` finds the same drop as the lowercase code. A code that does not exist gets a plain-text 404 that suggests checking the code and re-running the menu command.

To reserve a code without creating the drop, call `GET /api/admin/codes/new`. The code is not stored until a drop is created with it.

## Public API

Unauthenticated, read-only, CORS-open (`access-control-allow-origin: *`). Only `GET` is accepted.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/public/drops` | List drops: `{ drops: [{ slug, title, tags, file_count, updated_at }] }` |
| GET | `/api/public/drops/:slug` | Pull payload: `slug`, `title`, `tags`, `mode`, `markdown_filename`, `markdown_b64`, and `files` only in dynamic-write mode |

Pull requests made through this API are recorded in the telemetry feed with client type `api`. Query parameters are ignored.

## Public uploads, limits and capacity

Anyone can share a drop without an account (a guest). Signed-in users, who sign in with a passkey, get bigger drops and a longer life. See [Accounts](#accounts-passkeys). Admin drops are unchanged and use the admin API.

### Endpoints

All responses are JSON. Errors have the shape `{ "error": "<code>", "message": "<text>" }`. The API is same-origin: none of these routes send CORS headers.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/status` | `uploads_open`, `level` (`ok`, `warn`, `brake`), `message`, `turnstile_site_key`, the guest and user limits, `signed_in` |
| POST | `/api/drops` | Create a drop. Body: `{ title?, files: [{ path, content }], turnstile_token }`. Returns `201` with `code`, `url`, `expires_at` (unix seconds), `commands` and, for guests, `delete_token` (shown once) |
| GET | `/api/drops/:code` | Files with `path`, `size`, `language` and `content`. `404` when missing, expired or hidden. Sent with `cache-control: private, no-store` |
| DELETE | `/api/drops/:code` | Delete with the `X-Delete-Token` header (guest drops) or the owner's session (user drops). `204`. A request that carries the session cookie must come from the site (`Origin`), or it gets `403` |
| POST | `/api/drops/:code/report` | Report a drop: `{ "reason": "1-500 characters" }`. `202`. More than five reports from one address for one drop are accepted and dropped |

Upload errors: `400 invalid_request`, `403 turnstile_failed`, `413 too_large`, `429 rate_limited`, `503 capacity` (while braked), `503 uploads_not_configured` (no Turnstile secret). Terminal pulls answer plain text instead of JSON.

### Limits

| Tier | Total per drop | Files | Lifetime from last update | Code |
| --- | --- | --- | --- | --- |
| guest | 512 KB | 20 | 24 hours | 7 digits |
| user | 2 MB | 50 | 7 days | 7 digits |
| admin | 8 MB | 50 | 20 days, or forever with `keep_forever` | 3 to 8 digits |

Every tier allows at most 1 MB per file and rejects binary content. Folder paths such as `models/User.js` are allowed (five levels, 200 characters). A request body over 3 MB is refused before it is parsed.

### Rate limits

Workers Rate Limiting bindings, counted per client. The client key is a SHA-256 digest of the IP with a fixed salt, and the IP itself is never stored. A valid admin key bypasses every limit.

| Binding | Limit | Applies to |
| --- | --- | --- |
| `UPLOAD_LIMITER` | 10 per minute | `POST /api/drops` |
| `PULL_LIMITER` | 60 per minute | Terminal pulls, menus and `/<code>/md` |
| `API_LIMITER` | 120 per minute | `/api/status`, `/api/drops/:code` (read, delete, report), `/api/public/*` reads, `/api/me` and `/api/me/drops` |
| `AUTH_LIMITER` | 20 per minute | Every `/api/auth/*` route |

Limited requests get `429` with `retry-after: 60`. Terminal clients get the text `Slow down: too many pulls. Try again in a minute.`

### Capacity brake

Termlink stays on the Cloudflare free plan. The daily meter (`worker/src/usage.ts`) counts Worker requests and estimated D1 reads and writes, and `usage_daily` keeps one row per UTC day and metric. Storage is the sum of the shard byte counts. Each metric's cap is 80% of its free limit:

| Metric | Free limit per day | Cap (80%) |
| --- | --- | --- |
| Worker requests | 100,000 | 80,000 |
| D1 writes | 100,000 | 80,000 |
| D1 reads | 5,000,000 | 4,000,000 |
| D1 storage | 500 MB per content database | 80% of 500 MB times the number of content databases |

- `warn` (70% of a limit): shown in `/api/status`.
- `brake` (any cap reached): guest and user uploads get `503 capacity` with `Uploads reopen at 00:00 UTC.` Terminal pulls stop with `503` once the Worker request cap is reached. Existing drops keep working until then.
- Admin requests are never braked. `GET /api/admin/usage` shows the day's figures and per-shard bytes.

The meter flushes at most every 30 seconds per isolate and in the hourly cron run. D1 figures are estimates (fixed per operation, see `ESTIMATE` in `usage.ts`), so the brake errs on the side of stopping early.

### Accounts (passkeys)

Accounts are optional. They use passkeys (WebAuthn) only: no password, no email address and no OAuth app. Sign-up asks for a display name of 1 to 40 characters. The passkey is kept by the device or password manager that created it. There is no email recovery, so if every passkey for an account is lost, the account and its drops are lost and the drops expire on their normal schedule.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register/options` | Body `{ display_name }`. Returns the WebAuthn creation options as bare JSON and sets the `tl_chal` cookie |
| POST | `/api/auth/register/verify` | Body: the credential JSON from the browser. Creates the account and signs in. `409` when that passkey is already registered |
| POST | `/api/auth/login/options` | Returns request options for a discoverable passkey (the browser offers every passkey for this site) |
| POST | `/api/auth/login/verify` | Body: the assertion JSON from the browser. Signs in. `401` for an unknown passkey, a stale signature counter or a mismatched account |
| POST | `/api/auth/logout` | Ends the session and clears the cookie. `204` |
| GET | `/api/me` | `{ user: { id, display_name } }`, or `{ user: null }` when signed out |
| GET | `/api/me/drops` | Your live drops: `code`, `title`, `created_at`, `expires_at`, `total_bytes`, `file_count`, `pull_count`. `401` when signed out |

- Session cookie `tl_session`: HttpOnly, SameSite=Lax, Path=/, 30 days, Secure except on `http://localhost`. The database stores only the SHA-256 of the token (`sessions.id_hash`).
- Challenge cookie `tl_chal`: scoped to `/api/auth`, valid for 5 minutes, and used once. A replayed or expired challenge gets `400 challenge_expired`.
- The relying party ID is the request hostname and the expected origin is the request origin. A passkey made for another site does not verify here.
- A signed-in upload is owned by the account, expires 7 days after its last update and has no delete token. The owner deletes it with `DELETE /api/drops/:code` and the session cookie.
- CSRF: every `/api/auth` POST requires an `Origin` equal to the site, otherwise `403`. Drop writes that carry the session cookie require the same. Guest uploads and guest deletes with `X-Delete-Token` do not carry a cookie and are unaffected.
- The hourly cron run deletes expired sessions and challenges along with expired drops.

### Turnstile

Uploads need a Turnstile token. Set the secret with `wrangler secret put TURNSTILE_SECRET` and the public site key in `TURNSTILE_SITE_KEY` (`wrangler.toml` `[vars]`, currently Cloudflare's always-pass test key). Without a secret, uploads answer `503 uploads_not_configured`. For local development only, `TURNSTILE_BYPASS=1` in `.dev.vars` skips the check when no secret is set.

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
| `GET /<slug>` in a browser | Browser | The web app's drop page, served with `X-Robots-Tag: noindex` |
| `GET /app`, `/app/*`, `/admin`, `/admin/*` | Browser | The web app shell (`app.html`), for any client. Falls back to the landing page when the shell is not built |

Codes that collide with these names or other site paths are reserved and never resolve as drops: `api`, `assets`, `admin`, `app`, `guides`, `legal`, `og`, `static`, `sh`, `md`, `ps`, `sitemap.xml`, `llms.txt`, `ads.txt`, `manifest.webmanifest`, `robots.txt`, `favicon.svg`, `favicon.ico` and `index.html`.

Add `?ps=1` or `?sh=1` to `/` to force a menu flavour. The menus list live drops and ask for a number or slug. The POSIX menu reads the answer from `/dev/tty`, so run it from an interactive terminal. Menus are not logged as pulls.

- **MD-ONLY** (default, `dynamic_write_enabled = 0`): the script writes `<slug>.md` only. It creates no folders and touches no other file.
- **DYNAMIC** (`dynamic_write_enabled = 1`): the script also writes every drop file, byte for byte, into `<slug>-files/` inside the current folder. A file with a folder path goes into the matching subfolder, which is created as needed, so `models/User.js` lands in `<slug>-files/models/User.js`. Other files in the current folder are left alone, and a file already in the current folder is never overwritten; only `<slug>.md` is replaced. Every target is checked to sit inside `<slug>-files/` before it is written.

Both modes write the markdown bundle byte for byte. `/<slug>/md` is always md-only, whatever the switch says.

### Visual Studio helper (PowerShell only)

When a `*.njsproj` sits directly in the destination folder, the PowerShell pull backs it up once to `<name>.njsproj.bak` and appends `Content` entries (and a `Folder` entry in DYNAMIC mode) for the files it just wrote that the project does not list yet. Nested files get backslash paths (`<slug>-files\models\User.js`), and each new subfolder gets its own `Folder` entry. It never removes entries, and a failure is reported as a warning without stopping the pull. The POSIX script does not touch project files.

### Checking a local server

With `wrangler dev` running and `ADMIN_KEY=dev-key` in `.dev.vars`, run `scripts/smoke-local.sh [URL]` (default `http://127.0.0.1:8787`). It seeds a `smoke-test` drop, exercises every pull route, the paused switch and the dynamic switch, and removes the drop when it finishes.

## Web screens

The SPA serves four screens from `dist/app.html`, chosen by pathname (`web/src/lib/route.ts`):

| Path | Screen |
| --- | --- |
| `/app`, `/app/*` | Signed-in home: passkey sign-in or account creation, the upload tool, and your drops |
| `/admin`, `/admin/*` | Control room behind the admin key: usage line, drops with owner and hidden state, Reports |
| `/<code>` (digits) | Public drop page: files, the three pull commands, Markdown copy, report, and delete for the owner or the guest who made it |
| anything else | Not found |

Passkeys use WebAuthn through `@simplewebauthn/browser`. Creating an account calls `POST /api/auth/register/options`, runs the browser prompt, and posts the credential to `POST /api/auth/register/verify`. Signing in does the same with `/api/auth/login/options` and `/api/auth/login/verify`. The server sets the `tl_session` cookie.

Admin moderation uses `PATCH /api/admin/drops/:slug` for keep-forever and hidden, and `GET`/`DELETE /api/admin/reports` for the Reports section. The usage line reads `GET /api/admin/usage`.

## Project layout

- `worker/`: Worker source (`worker/src`) and tests (`worker/test`)
- `web/`: React SPA (`web/src`, `web/app.html`, `web/public`) and the public site (`web/site`: landing, guides, legal pages, upload tool island)
- `scripts/build-site.tsx`: builds the static public pages into `dist/` after Vite (landing, guides, legal, 404, robots, sitemap, llms.txt, manifest, OG cards, optional ads.txt)
- `scripts/og.ts`: OG card rendering (resvg) and the WOFF-to-TTF font conversion for Inter
- `migrations/`: versioned schema for the main D1 database (`termlink-db`)
- `migrations-content/`: schema for each content shard (`termlink-content-<n>`)
- `schema.sql`: generated concatenation of `migrations/` for a fresh local database. Do not edit it by hand
- `scripts/smoke-local.sh`: end-to-end checks against a running Worker
- `wrangler.toml`: Worker, static assets, and D1 binding configuration

## Local development

```sh
npm ci
npm run build
npm run db:local
npm run dev
```

`npm run dev:web` starts the Vite dev server for the SPA. Open `/app.html` for the signed-in home. `/admin` and `/<code>` are served by the Worker from the built shell, so use `npm run build` with `wrangler dev` for those. The dev server proxies `/api` to the Worker on port 8787.

`npm run build` runs `vite build` and then `tsx scripts/build-site.tsx`. The public site reads two build-time settings:

- `SITE_ORIGIN`: the canonical origin for canonical links, sitemap, robots and llms.txt. Defaults to `https://termlink.tlnk.workers.dev`.
- `VITE_ADSENSE_CLIENT`: an AdSense client id such as `ca-pub-...`. When set, the landing page shows the ad slot and `dist/ads.txt` is written. When unset, no ad code is emitted anywhere.

Ads never appear in the upload tool or in `/app`. The static pages do not load client JavaScript except the upload tool on the landing page and a copy-button script on guides.

## Live deployment

Live at **https://termlink.tlnk.workers.dev**

Pull from Windows PowerShell:

```powershell
irm https://termlink.tlnk.workers.dev/<code> | iex
```

Pull from any POSIX shell:

```sh
curl -sL https://termlink.tlnk.workers.dev/<code>/sh | sh
```

Open the menu for every live drop: `irm https://termlink.tlnk.workers.dev | iex` (PowerShell) or `curl -sL https://termlink.tlnk.workers.dev | sh` (POSIX).

### Live resources

All on the Cloudflare free plan, in one account (no card, no R2, no paid features).

| Resource | Name | Id or setting |
|----------|------|---------------|
| Worker | `termlink` (cron `17 * * * *`) | `https://termlink.tlnk.workers.dev` |
| D1 metadata | `termlink-db` (`DB`) | `5cda5dbb-56e2-47c6-89aa-36b1ccd0793b` |
| D1 content shard 1 | `termlink-content-1` (`CONTENT_1`) | `d3bb8046-b619-400d-a2a7-91e4c4c37e19` |
| D1 content shard 2 | `termlink-content-2` (`CONTENT_2`) | `cd1538cc-e3d0-4ab6-889b-a0dbc6cd0e9a` |
| D1 content shard 3 | `termlink-content-3` (`CONTENT_3`) | `66dfc8e2-3ef8-4604-82b9-68d2ba9f12c8` |
| Rate limiters | `UPLOAD_LIMITER`, `PULL_LIMITER`, `API_LIMITER`, `AUTH_LIMITER` | Workers Rate Limiting bindings in `wrangler.toml` |
| Turnstile widget | `termlink`, managed mode, for `termlink.tlnk.workers.dev` | Site key `0x4AAAAAAG1CvtqM0SlFiHUm` in `wrangler.toml` `[vars]` |
| Worker secrets | `ADMIN_KEY`, `TURNSTILE_SECRET` | Set with `wrangler secret put`; never committed |

The site key is public and lives in `wrangler.toml`. The Turnstile secret exists only as the `TURNSTILE_SECRET` Worker secret. Uploads by guests and signed-in users are refused with `turnstile_failed` when the token does not verify. The admin key skips that check and the daily capacity brake for test uploads. Rotate the widget secret in the Cloudflare dashboard and run `wrangler secret put TURNSTILE_SECRET` again if it is ever exposed.

### Deploy steps

Run from the repository root with Node 20 or later.

```sh
npx wrangler login
npx wrangler d1 create termlink-db              # then put the printed database_id in wrangler.toml
npx wrangler d1 migrations list termlink-db --remote    # shows pending files
npx wrangler d1 migrations apply termlink-db --remote
# Content shards: see "Storage shards, retention and migrations" below.
printf "%s" "$ADMIN_KEY" | npx wrangler secret put ADMIN_KEY
npm run build
npx wrangler deploy
```

Generate `ADMIN_KEY` with `node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"` and keep it out of the repository. `wrangler d1 migrations apply` records each applied file, so run it again after pulling new migrations.

## Storage shards, retention and migrations

**Schema.** `migrations/0001_initial.sql` is the original schema. `migrations/0002_ownership_and_expiry.sql` adds ownership, expiry, moderation flags, shard placement, counters, the `shards`, `reports` and `usage_daily` tables, and backfills existing drops. `migrations/0003_accounts.sql` adds `users`, `passkeys`, `sessions` and `auth_challenges`. File text for a content shard lives in `migrations-content/0001_files.sql`. Apply migrations with wrangler; do not run `schema.sql` against a database that already has the schema, because its `ALTER TABLE` statements are not idempotent.

**Existing live database.** The live `termlink-db` was built from the old `schema.sql` before migrations existed. Its tables were checked before the first `migrations apply`, and `0001` was applied as is: its statements are idempotent, so the existing `drops` and `drop_files` rows were kept. The launch applied `0001` to `0003` in order, and `migrations list` now reports nothing pending. Do not re-run `0001` on the live database by hand.

**Content shards.** Each shard is a separate D1 database (free plan: 500 MB each, 10 databases per account). `wrangler.toml` ships with `CONTENT_1` to `CONTENT_3`, and the Worker uses up to nine.

```sh
npx wrangler d1 create termlink-content-1       # copy the printed database_id into wrangler.toml
npx wrangler d1 migrations apply termlink-content-1 --remote
npx wrangler d1 create termlink-content-2
npx wrangler d1 migrations apply termlink-content-2 --remote
npx wrangler d1 create termlink-content-3
npx wrangler d1 migrations apply termlink-content-3 --remote
```

The `database_id` values in `wrangler.toml` are the live ids listed under "Live resources". For a new account, replace them with the ids that `wrangler d1 create` prints before deploying. For local development, apply the same migrations with `--local`, for example `npx wrangler d1 migrations apply termlink-content-1 --local`.

**Adding a shard.** Create the database, add a `[[d1_databases]]` entry with `binding = "CONTENT_<n>"` (`n` from 4 to 9), `migrations_dir = "migrations-content"`, and the new id, apply its migrations, then deploy. New drops go to the bound shard with the fewest bytes. Existing drops stay where they are while their shard is bound.

**Legacy rows.** Drops written before shards existed sit in `drop_files` (shard 0, base64). They stay readable, and they move to a content shard the next time they are replaced. When no content database is bound, new writes also go to shard 0, which is how local tests and a minimal setup run.

**Retention.** A cron trigger (`17 * * * *`, hourly) runs the retention pass. Expiry depends on the owner: guest drops last 24 hours, user drops 7 days, and admin drops 20 days from their last update. An admin drop with `keep_forever` never expires. Each run deletes up to 500 expired drops with their content, metadata, pull logs and reports, prunes `usage_daily` rows older than 35 days and `pull_logs` older than 90 days. Expired and hidden drops return `404` to pulls, markdown and menus. The admin list still shows them with their state.

### Verify the live site

`scripts/verify-live.mjs` runs end-to-end checks against a deployment and needs no dependencies (Node 20+):

```sh
ADMIN_KEY="$(cat <path-to-key-file>)" node scripts/verify-live.mjs https://termlink.tlnk.workers.dev
```

It prints a PASS/FAIL/WARN table, exits non-zero on any FAIL, and removes every drop and pull log it created. It also restores both host switches to their original values and confirms that only the drops present before the run remain. A WARN is reported, not failed: the pull rate limiter is eventually consistent, so a run may not reach 429 in 70 pulls. Set `KEEP=1` to leave the test drops in place for a manual terminal check.

## Search engines and feeds

The site is static and generated by `scripts/build-site.tsx`. It emits:

- Organization and WebSite JSON-LD on every page, with `Termlink` as the brand name.
- A cluster hub for each guide group at `/guides/<group>/`, linked from the guides index, the footer and each guide's breadcrumb.
- `sitemap.xml` with a `lastmod` per page, `feed.xml` (Atom) of the guides, and `robots.txt` pointing at the sitemap.
- `/<INDEXNOW_KEY>.txt`, the IndexNow ownership file. The key lives in `web/site/config.ts`.

Build-time environment variables:

| Variable | Effect |
| --- | --- |
| `GOOGLE_SITE_VERIFICATION` | Emits `<meta name="google-site-verification">` on the landing page |
| `BING_SITE_VERIFICATION` | Emits `<meta name="msvalidate.01">` on the landing page |
| `SITE_ORIGIN` | Canonical origin for every absolute URL |

After a deploy, tell IndexNow about the new URLs:

```sh
npm run seo:ping                       # uses the live origin
node scripts/indexnow.mjs --dry-run    # shows the batch that would be sent
```
