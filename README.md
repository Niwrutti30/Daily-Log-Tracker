# Daily Log — Time Tracker

Next.js 16 + Supabase time tracker with a read-only manager link.

## Features
- **Daily Log** – log time by date/project, edit any entry, move it to a different project, delete it.
- **Sections** – grouped project drop-down: Dynamism (CON, DES, DEV, Bing, DYN, JC, KC, MAR), Kith Email Template, WordPress, ORO (OC), General. Create your own sections/projects on the **Projects** tab, rename or move projects between sections.
- **Pending** – tasks with due dates; a banner, tab badge, browser-tab count and optional desktop notification remind you until each is marked done. Completed tasks can be edited, reopened or deleted.
- **⭐ Best of the Best** – star any daily entry or pending task; the tab collects them.
- **Dashboard** – stats, daily-hours chart, and *Time by project* as a section donut with expandable per-project bars.
- **Manager link** – read-only `/share/<token>` view, CSV export, print/PDF.

## Setup
1. `npm install`
2. Create `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   SUPABASE_SERVICE_ROLE_KEY=...
   ADMIN_PIN=...
   MANAGER_SHARE_TOKEN=...
   APP_TZ=Asia/Kolkata   # optional, decides what "today" is
   ```
3. Supabase → SQL Editor → run all of `supabase/schema.sql` (idempotent; re-run after every update).
4. `npm run dev`

## Deploy (Vercel)
Import the GitHub repo in Vercel and add the same environment variables. Every push to `master` redeploys.

## Changelog
### v2
- Readable page title and drop-down options; refreshed UI, tabs.
- Sections for projects; edit/move/delete entries; create sections and projects.
- Pending tasks with reminders; Best of the Best; new Time-by-project view.
- "Today" now uses `APP_TZ` (default Asia/Kolkata) instead of UTC.
