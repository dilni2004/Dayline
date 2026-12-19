# Dayline

A personal planner that keeps your whole life on one calm screen: Today, Calendar, Plans, Health, Money, Family, Library and Journal.

## Run it on your computer

```powershell
npm install
npm run dev
```

Then open http://localhost:3000.

## How your data is kept

- Everything is saved in your browser, so it works with no account and with no connection.
- **Your data** (the database icon in the side rail, or ⌘K → "data") lets you start fresh, download a backup file, restore one, or bring back the sample data.
- Each new day, Dayline resets the daily counters (water, steps, spending, focus), keeps unfinished tasks and moves yesterday's numbers into the charts.

## Sync between devices (optional)

1. Create a free project at https://supabase.com.
2. In the project, open **SQL Editor**, paste [`supabase/schema.sql`](supabase/schema.sql) and press **Run**.
3. Copy `.env.local.example` to `.env.local` and fill in the Project URL and the **anon public** key from **Project Settings → API**. Never use the service_role key.
4. In **Authentication → URL Configuration**, set the Site URL to where Dayline runs (for example `http://localhost:3000`, then your Vercel address once it's online).
5. Restart `npm run dev`, open **Your data** and sign in with your email.

## Put it online

1. Push this repository to GitHub.
2. At https://vercel.com, choose **Add New → Project** and import the repository. The defaults are right for Next.js.
3. If you use sync, add the two `NEXT_PUBLIC_SUPABASE_…` values under **Settings → Environment Variables**, then redeploy.
4. Open the address on your phone and choose **Add to Home Screen** to install it like an app.

## Pictures

Book covers on the Library page load from smartduke.studio. Books you add yourself get a drawn cover.
