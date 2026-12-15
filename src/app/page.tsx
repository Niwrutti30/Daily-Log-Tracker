import { Suspense } from "react";
import { headers } from "next/headers";
import { isAdmin } from "@/lib/auth";
import { countOpenPending, getBestEntries, getEntries, getGroups, getPending, schemaReady } from "@/lib/data";
import { currentMonth, monthRange, todayISO } from "@/lib/time";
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

type SP = Promise<{ [key: string]: string | string[] | undefined }>;

export default function Home({ searchParams }: { searchParams: SP }) {
  return (
    <main className="shell">
      <header className="top">
        <div>
          <h1>Daily Log</h1>
          <p className="subtitle">Track your time, tasks and best work</p>
        </div>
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
          This version adds sections, pending tasks and “Best of the Best”. Open{" "}
          <strong>Supabase → SQL Editor</strong>, paste the contents of <code>supabase/schema.sql</code> and
          click <strong>Run</strong> (it is safe to run more than once). Then refresh this page.
        </p>
      </div>
    );
  }

  const sp = await searchParams;
  const tabRaw = typeof sp.tab === "string" ? sp.tab : "log";
  const tab = isTab(tabRaw) ? tabRaw : "log";
  const raw = typeof sp.month === "string" ? sp.month : "";
  const month = raw === "all" ? "all" : monthRange(raw) ? raw : currentMonth();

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
          <p className="muted">Read-only. Anyone with this link can view your log.</p>
          <ShareLink url={shareUrl} />
        </div>
        <form action={logout}><button className="chip">Sign out</button></form>
      </div>

      <Tabs active={tab} pendingOpen={counts.open} overdue={counts.overdue} />
      <PendingBanner {...counts} showLink={tab !== "pending"} />

      {tab === "log" && <LogTab groups={groups} month={month} />}
      {tab === "pending" && <PendingTab groups={groups} />}
      {tab === "best" && <BestTab groups={groups} />}
      {tab === "projects" && <ProjectsManager groups={groups} />}
    </>
  );
}

async function LogTab({ groups, month }: { groups: Awaited<ReturnType<typeof getGroups>>; month: string }) {
  const entries = await getEntries(month);
  return (
    <>
      <EntryForm groups={groups} today={todayISO()} />
      <PeriodBar month={month} basePath="/" exportHref={`/export?month=${month}`} />
      <Dashboard entries={entries} />
      <LogList entries={entries} readOnly={false} groups={groups} />
    </>
  );
}

async function PendingTab({ groups }: { groups: Awaited<ReturnType<typeof getGroups>> }) {
  const tasks = await getPending();
  return (
    <>
      <PendingForm groups={groups} />
      <PendingList tasks={tasks} groups={groups} />
    </>
  );
}

async function BestTab({ groups }: { groups: Awaited<ReturnType<typeof getGroups>> }) {
  const [entries, tasks] = await Promise.all([getBestEntries(), getPending()]);
  const best = tasks.filter((t) => t.best);
  return (
    <>
      <p className="muted">Star ☆ any daily entry or pending task to feature it here.</p>
      <LogList entries={entries} readOnly={false} groups={groups} title="⭐ Best daily work" />
      <section>
        <PendingList tasks={best} groups={groups} />
      </section>
    </>
  );
}
