"use client";

import { useEffect, useState } from "react";

/** Shows a count in the browser tab title and (if allowed) a desktop notification once per visit. */
export default function PendingNotifier({ open, overdue }: { open: number; overdue: number }) {
  const [perm, setPerm] = useState<NotificationPermission | "unsupported">("unsupported");

  useEffect(() => {
    if (typeof Notification === "undefined") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading browser permission once on mount
    setPerm(Notification.permission);
  }, []);

  useEffect(() => {
    const base = document.title.replace(/^\(\d+\)\s*/, "");
    document.title = open > 0 ? `(${open}) ${base}` : base;
    return () => {
      document.title = base;
    };
  }, [open]);

  useEffect(() => {
    if (perm !== "granted" || open === 0 || sessionStorage.getItem("pending-notified")) return;
    sessionStorage.setItem("pending-notified", "1");
    new Notification("Pending tasks", {
      body: overdue > 0 ? `${open} open · ${overdue} overdue` : `${open} open task${open === 1 ? "" : "s"} waiting`,
    });
  }, [perm, open, overdue]);

  if (perm !== "default") return null;
  return (
    <button
      type="button"
      className="link"
      onClick={async () => setPerm(await Notification.requestPermission())}
    >
      🔔 Enable desktop reminders
    </button>
  );
}
