import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { tokenMatches } from "@/lib/auth";
import { getEntries, getPending } from "@/lib/data";
import { currentMonth, monthRange } from "@/lib/time";
import Dashboard from "@/components/Dashboard";
import LogList from "@/components/LogList";
import PeriodBar from "@/components/PeriodBar";
import PrintButton from "@/components/PrintButton";
import PendingSummary from "@/components/PendingSummary";
import ThemeToggle from "@/components/ThemeToggle";

export const metadata: Metadata = {
  title: "Daily Log — Shared view",
  robots: { index: false, follow: false },
};

type Props = {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default function SharePage(props: Props) {
  return (
    <main className="shell">
      <header className="top">
        <div>
          <h1>Daily Log</h1>
          <p className="subtitle">Shared, read-only view</p>
        </div>
        <div className="share-actions">
          <ThemeToggle />
          <PrintButton />
        </div>
      </header>
      <Suspense fallback={<div className="glass">Loading…</div>}>
        <Shared {...props} />
      </Suspense>
    </main>
  );
}

async function Shared({ params, searchParams }: Props) {
  await connection(); // render at request time: reads the current date and the database
  const { token } = await params;
  if (!tokenMatches(token)) notFound();

  const sp = await searchParams;
  const raw = typeof sp.month === "string" ? sp.month : "";
  const month = raw === "all" ? "all" : monthRange(raw) ? raw : currentMonth();
  const [entries, tasks] = await Promise.all([getEntries(month), getPending()]);
  const base = `/share/${encodeURIComponent(token)}`;

  return (
    <>
      <div className="period noprint">
        <Link href={`${base}/summary`} className="chip">📄 Weekly summary</Link>
      </div>
      <PeriodBar month={month} basePath={base} exportHref={`/export?month=${month}&token=${encodeURIComponent(token)}`} />
      <Dashboard entries={entries} />
      <PendingSummary tasks={tasks} />
      <LogList entries={entries} readOnly />
    </>
  );
}
