# Budgetwise

A private, family-only budget app. One shared household budget, tracked
month by month (planned vs. actual) across three tiers — income, needs and
wants — and carried forward year after year.

## Stack

- **Next.js (App Router)** — hosted on Vercel
- **Supabase** — Postgres database + Auth (email/password)
- **GitHub** — version control

## How the data fits together

Everything belongs to a **household**, not to one person. The first person to
sign up creates the household and gets a short **household code**; the second
adult signs up with that code (or the invite link `/signup?code=XXXXXXXX`)
and joins the same budget.

| Table | Holds |
| --- | --- |
| `households` | the family, its name and join code |
| `household_members` | who belongs to it (one household per account) |
| `categories` | budget lines, each with a default monthly amount and optional seasonal months |
| `budget_years` | which years have been opened |
| `monthly_plans` | the planned amount for each category, each month, each year |
| `transactions` | every expense or income entry — a month's "actual" is their sum |
| `bonus_split_rules` | how irregular income is divided (40/30/30 by default) |

**Years roll over on their own.** The first time the app shows a new year,
`ensure_year()` writes that year's twelve months of plans from each
category's default amount, honoring seasonal lines (e.g. heating only
Oct–Mar). Plans edited during a year are never overwritten.

Row Level Security limits every table to members of the household. See
`supabase/migrations/`.

## Loading the old 2026 tracker

The household's real figures are private and are **not** stored in this
repository. To load the categories, planned amounts and Jan–Aug 2026 history
from the old "Household Budget Tracker 2026" app:

1. Sign up (this creates the household).
2. Generate the import script from the old app's source file:

   ```bash
   node scripts/import-old-tracker.mjs path/to/old-app/src/data/initialBudget.ts you@example.com > import.sql
   ```

3. Run `import.sql` once against the database (Supabase SQL editor), then
   delete it. `*.import.sql` and `import.sql` are git-ignored.

## Local development

1. Copy `.env.example` to `.env.local` and fill in the Supabase project URL
   and publishable key (`supabase.com/dashboard` → Project Settings → API).
2. Install dependencies and run the dev server:

   ```bash
   npm install
   npm run dev
   ```

3. Open [http://localhost:3000](http://localhost:3000).

## Deployment

Hosted on Vercel, connected to this repository for automatic deploys on push
to `main`.
