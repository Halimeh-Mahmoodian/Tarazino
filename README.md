# Tarazino | ترازینو

Persian RTL personal finance and expense management. Next.js 15 App Router, TypeScript, Tailwind, Prisma/SQLite, Lucide and Recharts. The [PRD and reference audit](docs/PRD.md) track the supplied walkthrough and all ten report pages.

## Run locally

Use Node.js 22+, npm and an install directory with writable local storage.

```sh
npm ci
cp .env.example .env
npm run db:setup
npm run db:seed
npm run dev
```

Open `http://localhost:3000`. To skip the onboarding for a demo, use `/?view=dashboard`; Settings can also replay it. For a **new empty** ledger with only lookup tables and settings, replace the normal seed command with `npm run db:seed -- -- --empty`. Sample entries are fictional and include an Aban 1403 prototype snapshot.

For a production-mode build: `npm run build && npm start`. Locally, relative SQLite URLs are resolved against `prisma/`, as before. If you already use `prisma/finance.db`, keep `DATABASE_URL=file:./finance.db` in your local `.env` rather than switching filenames. Configure the optional contact destinations before building if you want active support links.

## Railway deployment

1. Attach a persistent Railway **Volume** at `/data`, use one replica, and set `DATABASE_URL=file:./dev.db`. Startup resolves this URL to the mounted `/data/dev.db`. Do not mount over the application or run the migrations as a build/pre-deploy command: the volume is attached at runtime.
2. **Migrating an existing installation?** Set `TARAZINO_REQUIRE_EXISTING_DB=true` so the service fails instead of silently starting with sample data at the wrong path. If the live volume already holds the database at `/data/dev.db`, reuse it. Otherwise, before first startup, take a consistent SQLite backup of the live database (e.g. `sqlite3 /path/to/live.db '.backup /safe/path/tarazino-backup.db'`) and restore it as `/data/dev.db` with the app stopped. Back up the existing target before any replacement. Avoid copying a running database without accounting for its write-ahead log. The uploaded source archive does not contain a SQLite database or personal backup. The existing JSON backup/restore screen is also available; a JSON restore **replaces** the ledger and is not a merge.
3. Set these Railway commands:

   | Setting | Value |
   | --- | --- |
   | Custom Build Command | `npm ci --include=dev && npm run build` |
   | Custom Start Command | `npm start` |

`npm start` applies pending Prisma migrations and listens on Railway's `PORT` (locally, port 3000 by default). Existing databases are never seeded during startup, even if their ledger is empty. A genuinely new database is initialized from the existing sample seed (including Aban 1403); set `TARAZINO_SEED_DEMO=false` to initialize only lookups and settings. Do not run `prisma migrate reset` against a real ledger.

A restored database created by the original `prisma migrate deploy` already includes migration history. If it was instead created with `prisma db push` and Prisma reports P3005, take a backup and verify the exact schema against the original migration before baselining. With the volume mounted, `npx prisma migrate diff --from-url file:/data/dev.db --to-schema-datamodel prisma/schema.prisma --exit-code` should report no differences. Only then, and only if the initial migration is not recorded, run `DATABASE_URL=file:/data/dev.db npx prisma migrate resolve --applied 20261218000000_init` once; restart normally. Never baseline a mismatched schema.

Use HTTPS for PWA installability. The service worker provides an offline notice, not offline access to financial records. This single-user app has no login or tenant isolation; protect the service with authentication or private access before storing real records.

## Verification

```sh
npm run typecheck
npm test
# Against a disposable, seeded instance listening on port 3000:
node tests/api-smoke.mjs
```

## Source tree

```text
.env.example
.gitignore
README.md
next.config.ts
package.json
package-lock.json
postcss.config.mjs
tailwind.config.ts
tsconfig.json
docs/
  PRD.md
prisma/
  schema.prisma
  seed.ts
  migrations/
    migration_lock.toml
    20261218000000_init/migration.sql
public/
  welcome.webp, budget.webp, report.webp, track.webp
  *-clean.webp (transparent foregrounds used in onboarding)
  favicon.ico, icon.png, icon-192.png, icon-512.png, icon-maskable.png
  sw.js, offline.html
scripts/
  start.mjs
src/
  app/
    [[...screen]]/page.tsx
    api/
      transactions/route.ts
      transactions/[id]/route.ts
      budgets/route.ts
      budgets/[id]/route.ts
      dashboard/route.ts
      settings/route.ts
      lookups/route.ts
      backup/route.ts
    globals.css, layout.tsx, manifest.ts, not-found.tsx
  components/
    workspace.tsx, onboarding.tsx, ui.tsx, charts.tsx
    overview.tsx, transactions.tsx, budgets.tsx, preferences.tsx
  lib/
    api.ts, calendar.ts, db.ts, finance.ts, shared.ts, validation.ts
tests/
  finance.test.ts, api-smoke.mjs
```

Transaction filters accept `month` in `YYYY-MM` Jalali, `from`/`to` in `YYYY-MM-DD` Gregorian (inclusive), `min`/`max` in integer rials, `type`, `accountId`, `method`, and `page`. Dashboard and budget read endpoints accept optional `month`. Write transactions and budgets via `POST`, `PUT` and `DELETE`; settings via `PUT` or `PATCH`. Backup import is a validated full replacement, not a merge.
