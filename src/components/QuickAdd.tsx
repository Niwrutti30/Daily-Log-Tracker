"use client";

import { useActionState, useEffect, useRef } from "react";
import { quickAdd, copyLastDay, type FormState } from "@/app/actions";

const initial: FormState = { ok: false, message: "" };

export default function QuickAdd() {
  const [state, action, pending] = useActionState(quickAdd, initial);
  const [copyState, copyAction, copying] = useActionState(copyLastDay, initial);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (state.ok && ref.current) {
      ref.current.value = "";
      ref.current.focus();
    }
  }, [state]);

  return (
    <div className="glass quick">
      <form action={action} className="quick-form">
        <label className="grow">
          <span className="lbl"><span>⚡ Quick add <span className="muted">— PROJECT TIME task</span></span></span>
          <input ref={ref} name="text" placeholder="DEV 1h30 fixed header bug   ·   Kith Email Template 45m new banner" maxLength={600} autoComplete="off" required />
        </label>
        <button className="primary" disabled={pending}>{pending ? "Adding…" : "Add"}</button>
      </form>
      <div className="row quick-row">
        <form action={copyAction}>
          <button className="chip" disabled={copying}>{copying ? "Copying…" : "📋 Copy last day's entries to today"}</button>
        </form>
        {state.message && <span className={state.ok ? "ok" : "error"} role="status">{state.message}</span>}
        {copyState.message && <span className={copyState.ok ? "ok" : "error"} role="status">{copyState.message}</span>}
      </div>
    </div>
  );
}
