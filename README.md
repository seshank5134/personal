# Orbit — Personal Tracker

Personal tracker for gym, DSA, Japanese, or anything else you're building — with a spatial-glassmorphism dashboard and pie/bar/line charts.

## 1. Set up Supabase

1. Go to your Supabase project → **SQL Editor** → New query.
2. Paste the contents of `supabase/schema.sql` and run it. This creates `categories` and `entries` tables with row-level security so only you can read/write your own rows.
3. Go to **Authentication → Providers** and make sure **Email** is enabled (magic link sign-in is used, no passwords).
4. Go to **Authentication → URL Configuration** and add your local dev URL (`http://localhost:3000`) and your future deployed URL to "Redirect URLs".

## 2. Local setup

```bash
npm install
cp .env.local.example .env.local
```

Edit `.env.local` and paste in your **anon** public key (Project Settings → API → `anon` `public` key). Never put your `service_role` key here — it's not needed for this app.

```bash
npm run dev
```

Visit `http://localhost:3000`, enter your email, and click the magic link sent to your inbox.

## 3. First run

The first time you visit `/add` with no categories yet, three defaults are created automatically: Gym, DSA, Japanese. You can add more later by editing the `DEFAULT_CATEGORIES` array in `app/add/page.tsx`, or we can add a proper "manage categories" screen next.

## 4. Push to GitHub

```bash
git init
git add .
git commit -m "Initial Orbit tracker"
git branch -M main
git remote add origin https://github.com/seshank5134/personal.git
git push -u origin main
```

`.env.local` is already in `.gitignore` so your keys never get committed.

## 5. Deploy on Vercel

1. Go to vercel.com → New Project → import `seshank5134/personal`.
2. Add environment variables `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in the Vercel project settings.
3. Deploy. Add the deployed URL to Supabase's redirect URLs list (step 1.4) too.

## What's next (not built yet)

- Manage-categories screen (add/edit/delete your own tracking categories from the UI)
- Edit/delete individual entries
- CV maker module (planned as a separate route once the tracker is in daily use)
