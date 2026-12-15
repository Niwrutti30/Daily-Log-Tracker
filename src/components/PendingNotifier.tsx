"use client";

import { useEffect } from "react";

/** Shows the open-task count in the browser tab title. */
export default function PendingNotifier({ open }: { open: number }) {
  useEffect(() => {
    const base = document.title.replace(/^\(\d+\)\s*/, "");
    document.title = open > 0 ? `(${open}) ${base}` : base;
    return () => {
      document.title = base;
    };
  }, [open]);
  return null;
}
