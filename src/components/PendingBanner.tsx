import Link from "next/link";
import PendingNotifier from "./PendingNotifier";

export default function PendingBanner({
  open,
  overdue,
  dueToday,
  showLink,
}: {
  open: number;
  overdue: number;
  dueToday: number;
  showLink: boolean;
}) {
  if (open === 0) return null;
  return (
    <div className={overdue > 0 ? "banner hot noprint" : "banner noprint"} role="status">
      <span>
        🔔 <strong>{open}</strong> pending task{open === 1 ? "" : "s"} not done yet
        {overdue > 0 && <> · <strong>{overdue} overdue</strong></>}
        {dueToday > 0 && <> · {dueToday} due today</>}
      </span>
      <span className="banner-actions">
        <PendingNotifier open={open} overdue={overdue} />
        {showLink && <Link href="/?tab=pending" className="chip">Review</Link>}
      </span>
    </div>
  );
}
