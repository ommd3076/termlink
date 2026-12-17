# Termlink

Share code drops to any terminal. Pull with `irm https://<host>/<slug> | iex` or `curl -sL https://<host>/<slug>/sh | sh`. Every pull writes `<slug>.md` into the current folder; isolated per-file writes are opt-in and server-enforced.

## Stack

- Cloudflare Worker (TypeScript) for the API and request routing
- Cloudflare D1 for storage
- React, Vite, and TypeScript single-page app, served via Workers Static Assets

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
