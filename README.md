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

For a production-mode build: `npm run build && npm start`. Set an absolute SQLite `DATABASE_URL` on a persistent writable disk if deploying. SQLite paths in the default env example are relative to `prisma/schema.prisma`. Deploy a single Node instance and use HTTPS for PWA installability. The service worker provides an offline notice, not offline access to financial records. This is a single-user application with no login or tenant isolation; put it behind authentication (private network, authenticated reverse proxy or platform access control) before storing real records. The public preview shares a demo database. Do not put real information in it. Configure the contact destinations in `.env` before building if you want active support links.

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
  welcome.png, budget.png, report.png, track.png
  icon.svg, icon-192.png, icon-512.png, icon-maskable.png
  sw.js, offline.html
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
