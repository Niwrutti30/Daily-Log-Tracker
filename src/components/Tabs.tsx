import Link from "next/link";

const TABS = [
  { key: "log", label: "Daily Log" },
  { key: "pending", label: "Pending" },
  { key: "best", label: "⭐ Best of the Best" },
  { key: "projects", label: "Projects" },
] as const;

export type TabKey = (typeof TABS)[number]["key"];
export const isTab = (v: string): v is TabKey => TABS.some((t) => t.key === v);

export default function Tabs({ active, pendingOpen, overdue }: { active: TabKey; pendingOpen: number; overdue: number }) {
  return (
    <nav className="tabs noprint" aria-label="Sections">
      {TABS.map((t) => (
        <Link key={t.key} href={t.key === "log" ? "/" : `/?tab=${t.key}`} className={t.key === active ? "tab active" : "tab"}>
          {t.label}
          {t.key === "pending" && pendingOpen > 0 && (
            <span className={overdue > 0 ? "badge hot" : "badge"}>{pendingOpen}</span>
          )}
        </Link>
      ))}
    </nav>
  );
}
