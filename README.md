# Household Budget Tracker

A subscription web app for tracking a personal/household budget month by month.

## Stack

- **Next.js (App Router)** — hosted on Vercel
- **Supabase** — Postgres database + Auth (email/password)
- **Stripe** — subscription billing (Monthly / Annual, 14-day trial)
- **GitHub** — version control

## Data model

Each user has their own private `categories` and `budget_entries`, isolated by
Postgres Row Level Security (see `supabase/migrations/`). Categories are
grouped into three tiers — `income`, `need`, `want`. On signup, a trigger
seeds each new user with a starter set of categories and a default bonus
split rule (`bonus_split_rules`).

## Local development

1. Copy `.env.example` to `.env.local` and fill in the Supabase project URL
   and anon key (`supabase.com/dashboard` → Project Settings → API).
2. Install dependencies and run the dev server:

   ```bash
   npm install
   npm run dev
   ```

3. Open [http://localhost:3000](http://localhost:3000).

## Database migrations

Schema changes are tracked as SQL files in `supabase/migrations/`, applied to
the Supabase project in order. Row Level Security is enabled on every table
that holds user data; policies restrict all access to `auth.uid() = user_id`.

## Deployment

Hosted on Vercel, connected to this repository for automatic deploys on
push to `main`. Stripe webhooks are handled by a Vercel serverless function
that syncs subscription status into Supabase.
