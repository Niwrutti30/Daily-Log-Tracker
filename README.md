# Daily Log — Time Tracker

Next.js 16 + Supabase time tracker with a read-only manager link.

## Features
- **Daily Log** – log time by date/project; edit any entry, move it to another project, delete it.
- **⚡ Quick add** – one line: `DEV 1h30 fixed header bug` (times: `45m`, `1h`, `1h30`, `1.5h`, `2:15`).
- **Copy last day** – repeats the most recent day's entries onto today.
- **Today at a glance** – today vs. 8 h and week vs. 40 h targets (`DAILY_TARGET_HOURS`, `WEEKLY_TARGET_HOURS`).
- **Calendar heat-map** – click a day to filter the log to it.
- **Search & filter** – text, section, project, date range.
- **Sections** – Dynamism (CON, DES, DEV, Bing, DYN, JC, KC, MAR), Kith Email Template, WordPress, ORO (OC), General. Create sections/projects, rename, move on the **Projects** tab.
- **Pending** – due dates, repeat (daily/weekly/monthly: finishing a task creates the next one), banner/badge/tab-title count, **Done & log time** (adds the task to the daily log), edit/reopen/delete.
- **Reminders** – 4:00 PM pending tasks, 10:00 PM "fill your daily log" (Web Push, works with the tab closed).
- **Weekly summary** – printable `/summary`, also available to the manager at `/share/<token>/summary`.
- **Dashboard** – stats, daily-hours chart, time by section/project donut.
- **Manager link** – read-only view with pending summary, weekly summary, CSV export, print/PDF.
- **Light / dark theme.**

## Setup
1. `npm install`
2. Create `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   SUPABASE_SERVICE_ROLE_KEY=...
   ADMIN_PIN=...
   MANAGER_SHARE_TOKEN=...
   APP_TZ=Asia/Kolkata                 # decides what "today" is
   # Push reminders — generate once with: npx web-push generate-vapid-keys
   NEXT_PUBLIC_VAPID_PUBLIC_KEY=...
   VAPID_PRIVATE_KEY=...
   VAPID_SUBJECT=mailto:you@your-domain # contact for the push service
   CRON_SECRET=...                     # any long random string
   ```
3. Supabase → SQL Editor → run all of `supabase/schema.sql` (idempotent; **re-run it after every update, before deploying**).
4. `npm run dev`

## Reminders
Open the app → **Daily reminders → Enable on this device** (do this on each device/browser).
Schedules live in `vercel.json` (UTC): `30 10 * * *` = 4:00 PM IST, `30 16 * * *` = 10:00 PM IST. Change them if `APP_TZ` changes.
Vercel's Hobby plan runs cron jobs only once a day each and may fire anywhere within the scheduled hour; Pro fires on time.
Test locally: `curl -H "Authorization: Bearer $CRON_SECRET" "http://localhost:3000/api/cron/remind?kind=log"`.

## Deploy (Vercel)
Import the GitHub repo in Vercel and add every variable above in Project → Settings → Environment Variables. Every push to `master` redeploys.

## Changelog
### v3
- Light/dark theme, quick add, copy last day, today card, calendar heat-map, search/filter.
- Recurring pending tasks, "Done & log time", weekly summary (admin + manager), pending summary for the manager.
- Push reminders at 4 PM and 10 PM.
### v2
- Sections, editable log, pending tasks, new time-by-project view, readable UI.
