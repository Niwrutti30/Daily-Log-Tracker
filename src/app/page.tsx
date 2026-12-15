import { Suspense } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import { isAdmin } from "@/lib/auth";
import { countOpenPending, filterEntries, getDayTotals, getEntries, getGroups, getPending, schemaReady, type Group } from "@/lib/data";
import { addDays, currentMonth, isISODate, monthRange, todayISO, weekStart } from "@/lib/time";
import { logout } from "./actions";
import LoginForm from "@/components/LoginForm";
import EntryForm from "@/components/EntryForm";
import Dashboard from "@/components/Dashboard";
import LogList from "@/components/LogList";
import PeriodBar from "@/components/PeriodBar";
import ShareLink from "@/components/ShareLink";
import Tabs, { isTab } from "@/components/Tabs";
import PendingBanner from "@/components/PendingBanner";
import PendingForm from "@/components/PendingForm";
import PendingList from "@/components/PendingList";
import ProjectsManager from "@/components/ProjectsManager";
import ThemeToggle from "@/components/ThemeToggle";
import QuickAdd from "@/components/QuickAdd";
import TodayCard from "@/components/TodayCard";
import Heatmap from "@/components/Heatmap";
import FilterBar from "@/components/FilterBar";
import ReminderSettings from "@/components/ReminderSettings";

type SP = Promise<{ [key: string]: string | string[] | undefined }>;
type SPV = { [key: string]: string | string[] | undefined };
const val = (sp: SPV, k: string, max = 100) => (typeof sp[k] === "string" ? (sp[k] as string).trim().slice(0, max) : "");
const dateVal = (sp: SPV, k: string) => (isISODate(val(sp, k, 10)) ? val(sp, k, 10) : "");

export default function Home({ searchParams }: { searchParams: SP }) {
  return (
    <main className="shell">
      <header className="top">
        <div>
          <h1>Daily Log</h1>
          <p className="subtitle">Track your time, tasks and projects</p>
        </div>
        <ThemeToggle />
      </header>
      <Suspense fallback={<div className="glass">Loading…</div>}>
        <Admin searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Admin({ searchParams }: { searchParams: SP }) {
  if (!(await isAdmin())) return <LoginForm />;

  if (!(await schemaReady())) {
    return (
      <div className="glass">
        <h2>One-time database update needed</h2>
        <p>
          This version adds sections, pending tasks, recurring tasks and push reminders. Open{" "}
          <strong>Supabase → SQL Editor</strong>, paste the contents of <code>supabase/schema.sql</code> and
          click <strong>Run</strong> (it is safe to run more than once). Then refresh this page.
        </p>
      </div>
    );
  }

  const sp = await searchParams;
  const tabRaw = val(sp, "tab");
  const tab = isTab(tabRaw) ? tabRaw : "log";

  const [groups, counts] = await Promise.all([getGroups(), countOpenPending()]);

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  const shareUrl = `${proto}://${host}/share/${process.env.MANAGER_SHARE_TOKEN ?? ""}`;

  return (
    <>
      <div className="glass share">
        <div>
          <strong>Manager link</strong>
          <p className="muted">Read-only. Anyone with this link can view your log, weekly summary and pending tasks.</p>
          <ShareLink url={shareUrl} />
        </div>
        <div className="share-actions">
          <Link href="/summary" className="chip">📄 Weekly summary</Link>
          <form action={logout}><button className="chip">Sign out</button></form>
        </div>
      </div>

      <Tabs active={tab} pendingOpen={counts.open} overdue={counts.overdue} />
      <PendingBanner {...counts} showLink={tab !== "pending"} />
      <ReminderSettings publicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ""} />

      {tab === "log" && <LogTab groups={groups} sp={sp} />}
      {tab === "pending" && <PendingTab groups={groups} />}
      {tab === "projects" && <ProjectsManager groups={groups} />}
    </>
  );
}

async function LogTab({ groups, sp }: { groups: Group[]; sp: SPV }) {
  const raw = val(sp, "month");
  const month = raw === "all" ? "all" : monthRange(raw) ? raw : currentMonth();
  const day = dateVal(sp, "day");
  const f = {
    q: val(sp, "q"),
    section: val(sp, "section"),
    project: val(sp, "project"),
    from: day || dateVal(sp, "from"),
    to: day || dateVal(sp, "to"),
  };
  const active = !!(f.q || f.section || f.project || f.from || f.to);

  const today = todayISO();
  const wk = weekStart(today);
  const [all, totalsWeek] = await Promise.all([
    getEntries(!day && (f.from || f.to) ? "all" : month),
    getDayTotals(wk, addDays(wk, 6)),
  ]);
  const entries = filterEntries(all, f);

  const heatMonth = month === "all" ? currentMonth() : month;
  const heatTotals = new Map<string, number>();
  for (const e of all) if (e.log_date.startsWith(heatMonth)) heatTotals.set(e.log_date, (heatTotals.get(e.log_date) ?? 0) + e.minutes);

  const weekMinutes = [...totalsWeek.values()].reduce((a, b) => a + b, 0);
  const dayTarget = Math.round(Number(process.env.DAILY_TARGET_HOURS || 8) * 60);
  const weekTarget = Math.round(Number(process.env.WEEKLY_TARGET_HOURS || 40) * 60);

  return (
    <>
      <div className="two top-two">
        <TodayCard todayMinutes={totalsWeek.get(today) ?? 0} weekMinutes={weekMinutes} dayTarget={dayTarget} weekTarget={weekTarget} />
        <QuickAdd />
      </div>
      <EntryForm groups={groups} today={today} />
      <Heatmap month={heatMonth} totals={heatTotals} selectedDay={day} today={today} />
      <FilterBar groups={groups} month={month} f={f} active={active || !!day} />
      <PeriodBar month={month} basePath="/" exportHref={`/export?month=${month}`} />
      <Dashboard entries={entries} />
      <LogList entries={entries} readOnly={false} groups={groups} title={active ? `Daily log — ${entries.length} match${entries.length === 1 ? "" : "es"}` : "Daily log"} />
    </>
  );
}

async function PendingTab({ groups }: { groups: Group[] }) {
  const tasks = await getPending();
  return (
    <>
      <PendingForm groups={groups} />
      <PendingList tasks={tasks} groups={groups} />
    </>
  );
}
