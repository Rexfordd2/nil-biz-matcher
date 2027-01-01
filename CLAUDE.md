# NIL Roster: quick start for short sessions

Read this first so a short session doesn't have to relearn the setup. Facts marked "as of" can go stale: check the live source before acting on them. This repo is public, so nothing secret goes in it.

## What this is
- NIL Roster (older name Athlete Ledger, package `athlete-ledger`): recruiting and NIL matching for athletes and local businesses. Part of the Athlete Houze ecosystem; it reports to Athlete Houze over HTTP (signed reports) after a consented link.
- Vite 5 + React 18 front end in `src/`, Vercel serverless functions in `api/`, Supabase for auth and data. Prisma is installed but points at SQLite and is not the live store.
- The repo root has many old one-off `*_SUMMARY.md`, `*_PROOF.md` and `*.ps1` files from earlier agent runs. Treat them as history, not instructions. `DEPLOYMENT_MODEL.md` and `DESIGN.md` are the useful ones.

## Where it runs (as of Jan 1, 2027)
| What | Where |
|---|---|
| Hosting | Vercel, two projects built from main: `athlete-ledger` (athlete-ledger.vercel.app) and `athlete-ledger-beta` |
| Database | Supabase project "NIL Roster" |
| Live version | Production on both projects is `ec2dc84` (Dec 31). PR #38 merged to main at 20:45 UTC Jan 1; its production deploy had not shown up yet |

## Run and test (Windows cmd)
```
npm ci
copy .env.example .env.local
npm run dev
npm run verify:lint
npm test
npm run build
```
CI (`.github/workflows/ci.yml`) runs the type check, tests and a flag-off build on Node 20. Playwright smoke tests: `npm run test:smoke`.

## Switches (set in Vercel project settings, build time)
- `VITE_PUBLIC_MODE` (demo surface, login off) and `VITE_APP_MODE` (`beta`).
- `VITE_EXISTING_USER_LOGIN_ENABLED`, `VITE_WORKFLOW_CLOUD_PERSISTENCE` and `VITE_WORKFLOW_CLOUD_PERSISTENCE_MODE` (`off`, `canary`).
- `VITE_AGENT_MODE_ENABLED` shows Agent mode; `AGENT_MODE_ENABLED` (server) lets it run.
- `ATHLETE_HOUZE_REPORTING_MODE` controls reporting to Athlete Houze (`off` by default).
- Live values are only visible in Vercel; check there, not from memory.

## Guardrails
- Go ahead without asking: branches, tests, draft PRs, local databases.
- Stop for Guy's yes: merging (a merge to main deploys both Vercel projects), changing Vercel env vars, any change to the live Supabase project, sending any outreach email.
- Keep keys and tokens out of the repo, PRs and chat. Don't add new root-level summary files; put lasting notes in `docs/`.

## Open items (as of Jan 1, 2027)
- Several open PRs propose security hardening that was never applied: #18 (database privileges), #22 (production security gates), #23 (turn off legacy auth and outreach send).
- `Monster-Collective.zip` and temp commit-message files sit in the repo root.
