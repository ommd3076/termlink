# Rename plan: Termlink → ZenCMD

Repo: `C:\ommd3076\Proejcts\file-share` (GitHub `ommd3076/termlink`, default branch `main`).
Executor: Antigravity agent. Work strictly in order: one PR at a time, sequential commits.

## Naming rules

| Old | New | Where |
|---|---|---|
| `Termlink` | `ZenCMD` | Product name in prose, UI, titles, messages, scripts output |
| `termlink` | `zencmd` | Lowercase identifiers: package name, worker name, storage keys, temp-dir prefixes, salts, slugs |
| `TERMLINK` | `ZENCMD` | Upper-case constants, if any |
| `X-Termlink-Tier` / `x-termlink-tier` | `X-ZenCMD-Tier` / `x-zencmd-tier` | Upload tier header |
| `withTermlink` | `withZenCMD` | Guide model field (rename everywhere it is used) |
| `https://termlink.tlnk.workers.dev` | `https://zencmd.zcmd.workers.dev` | Live origin everywhere (README, `web/site/config.ts`, `scripts/indexnow.mjs`, guides, about page, schema) |
| `termlink.tlnk` | `zencmd.zcmd` | Short host mentions |
| `https://github.com/ommd3076/termlink` | `https://github.com/ommd3076/zencmd` | Repo URL (`web/site/schema.ts`, README) |

**Do NOT change** (real Cloudflare resources that cannot be renamed in place):
- `database_name = "termlink-db"` and `termlink-content-1/2/3` in `wrangler.toml`, the matching `database_id` values, and `wrangler d1 execute termlink-db` in `package.json`. Add one comment line above the first `[[d1_databases]]` block: `# D1 names keep the old "termlink" prefix: Cloudflare cannot rename databases. Binding names and ids are what the Worker uses.`
- The Turnstile site key value.

`web/site/pages/about.tsx` has a paragraph explaining that other products are also called "Termlink". Rewrite that paragraph so it reads naturally for ZenCMD (drop the disambiguation; keep the facts about this site).

## Rules for every commit

1. Branch per PR from the latest `main`: `git checkout main && git pull && git checkout -b <branch>`.
2. Each commit is one logical step below, with a Conventional Commit message (given). Do not squash. Do not amend.
3. Before EACH commit run `npm test` (and `npm run typecheck` if the script exists). A commit must leave tests passing: update the tests that assert on a string in the SAME commit as the source change.
4. Git identity is already set in this repo (noreply email). Never change it. Never commit `.claude/`, `.env*`, `node_modules`, `dist`.
5. After the last commit of a PR: `git push -u origin <branch>`, then `gh pr create --base main --title "<title>" --body "<summary + list of commits>"`, then wait for checks (if any), then `gh pr merge --merge --delete-branch` (merge commit, never squash or rebase). Then start the next PR from updated `main`.
6. Never run `wrangler deploy`, `wrangler d1 ...`, or anything touching Cloudflare.

## PR 1 — `docs/rename-zencmd` — "docs: rename Termlink to ZenCMD in project docs"
1. `docs: add ZenCMD rename plan` — commit this file.
2. `docs: rename product in PRODUCT.md`
3. `docs: rename product name in README prose and headings`
4. `docs: point README live URLs, infra table and repo links at zencmd.zcmd.workers.dev`

## PR 2 — `chore/rename-config` — "chore: rename package, worker and DB comments"
1. `chore: rename npm package to zencmd` — `package.json` name, then `npm install --package-lock-only` so `package-lock.json` matches.
2. `chore: rename worker to zencmd in wrangler.toml` — `name = "zencmd"`, Turnstile comment, plus the D1 comment line above. Keep D1 names/ids.
3. `chore: rename product in schema and migration header comments` — `schema.sql`, `migrations/0001_initial.sql` (comment lines only).
4. `chore: rename product in smoke and verify scripts` — `scripts/smoke-local.sh`, `scripts/verify-live.mjs`.
5. `chore: rename product and origin in build, OG and IndexNow scripts` — `scripts/build-site.tsx`, `scripts/og.ts`, `scripts/indexnow.mjs`.

## PR 3 — `refactor/worker-rename` — "refactor(worker): rename product strings in API"
1. `refactor(worker): rename passkey RP name and auth messages` — `worker/src/accounts.ts`, `worker/src/auth.ts` + `worker/test/accounts.test.ts`, `worker/test/cookies.test.ts`.
2. `refactor(worker): rename upload tier header to X-ZenCMD-Tier` — `worker/src/drops.ts` + `worker/test/admin-upload.test.ts`, `drops-upload.test.ts`, `tiers-pull.test.ts`, `worker/test/worker-client.ts`.
3. `refactor(worker): rename product in validation, base64 and markdown output` — `validate.ts`, `base64.ts`, `markdown.ts` + their tests.
4. `refactor(worker): rename product in usage, status and rate-limit salt` — `usage.ts`, `status.ts`, `ratelimit.ts` + `usage.test.ts`, `ratelimit.test.ts`, and any remaining `worker/test/*` hits (fake-d1, code-race, drops-read, migrations, moderation, validate, routing-config).

## PR 4 — `refactor/pull-scripts-rename` — "refactor(worker): rename product in pull scripts"
1. `refactor(worker): rename product in PowerShell pull script` — `worker/src/scripts-ps.ts` + `worker/test/scripts-ps.test.ts`.
2. `test(worker): update PowerShell exec tests for ZenCMD` — `worker/test/scripts-ps.exec.test.ts`.
3. `refactor(worker): rename product in POSIX pull script and menu` — `worker/src/scripts-sh.ts` + `worker/test/scripts-sh.test.ts`.
4. `test(worker): update POSIX exec and router tests for ZenCMD` — `worker/test/scripts-sh.exec.test.ts`, `worker/test/router.test.ts`.

## PR 5 — `refactor/web-app-rename` — "refactor(web): rename product in the app"
1. `refactor(web): rename app title and wordmarks` — `web/app.html`, `AuthGate.tsx`, `Masthead.tsx`, `PublicHeader.tsx`.
2. `refactor(web): rename product in report dialog and API errors` — `ReportDialog.tsx`, `web/src/lib/publicApi.ts`.
3. `refactor(web): rename route titles` — `web/src/lib/route.ts` + `route.test.ts`; also `dropCommands.test.ts` (`termlink.example` → `zencmd.example`).
4. `refactor(web): rename admin key storage with fallback` — `web/src/hooks/useAdminKey.ts`: new key `zencmd.adminKey`; when it is empty, read the old `termlink.adminKey`, copy it to the new key and remove the old one, so signed-in admins are not logged out. Add a test for that fallback.

## PR 6 — `refactor/site-rename` — "refactor(site): rename product on site pages and SEO"
1. `refactor(site): rename site name, origin and repo URL` — `web/site/config.ts`, `web/site/schema.ts` (+ `alternateName`).
2. `refactor(site): rename product in document head and upload tool` — `Document.tsx`, `UploadTool.tsx`, `toolLogic.ts`.
3. `refactor(site): rename product on landing, FAQ and legal pages` — `pages/landing.tsx`, `faq.ts`, `pages/legal.tsx`.
4. `refactor(site): rewrite about page for ZenCMD` — `pages/about.tsx` (see note above).
5. `test(site): update build, SEO, OG and page tests for ZenCMD` — `web/src/site/build-site.test.ts`, `seo.test.ts`, `og-ads.test.ts`, `pages.test.ts` (temp-dir prefixes `termlink-*` → `zencmd-*`, manifest/llms name).

## PR 7 — `content/guides-rename-1` — "content(guides): rename product in AI, alternatives and errors guides"
1. `refactor(guides): rename withTermlink to withZenCMD in the guide model` — `guides/model.ts`, `GuideTemplate.tsx`, `guides/index.tsx`, `hubCopy.ts`, every guide file's field name, and `web/src/site/guides-quality.test.ts` / `guides.test.ts`. Field rename only in this commit.
2. `content(guides): rename product in AI guides` — `ai.ts`, `ai-wave1.ts`, `ai-wave2.ts`.
3. `content(guides): rename product in alternatives guides` — `alternatives.ts`, `alternatives-wave1.ts`, `alternatives-wave2.ts`.
4. `content(guides): rename product in error guides` — `errors.ts`, `errors-wave1.ts`.

## PR 8 — `content/guides-rename-2` — "content(guides): rename product in remaining guides and finish"
1. `content(guides): rename product and URLs in glossary` — `glossary.ts`.
2. `content(guides): rename product in stack guides` — `stacks.ts`.
3. `content(guides): rename product in terminal guides` — `terminal.ts`, `terminal-wave1.ts`.
4. `content(guides): rename product and URLs in use-case guides` — `usecases.ts`.
5. `chore: remove last Termlink references` — run `git grep -n -i -e termlink -e tlnk`. The only allowed hits are the D1 `database_name` lines and the `db:local` script in `package.json`, plus this plan file. Fix anything else. Run `npm test` and `npm run build`.

## Done when
- 8 PRs merged into `main` with merge commits, 34 commits total, every commit green.
- `git grep -i termlink` shows only the allowed hits above.
