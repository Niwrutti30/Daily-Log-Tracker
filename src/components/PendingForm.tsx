"use client";

import { useActionState, useEffect, useRef } from "react";
import { addPending, type FormState } from "@/app/actions";
import type { Group } from "@/lib/data";
import ProjectSelect from "./ProjectSelect";

const initial: FormState = { ok: false, message: "" };

export default function PendingForm({ groups }: { groups: Group[] }) {
  const [state, action, pending] = useActionState(addPending, initial);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="glass">
      <h2>Add a pending task</h2>
      <div className="grid">
        <label className="wide">Task<input name="title" placeholder="What still needs to be done?" maxLength={300} required /></label>
        <label>Project<ProjectSelect groups={groups} required={false} placeholder="No project" /></label>
        <label>Due date<input type="date" name="due_date" /></label>
        <label>Repeat
            <select name="recur" defaultValue="">
              <option value="">Does not repeat</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </label>
        <label className="wide">Notes<input name="notes" placeholder="Optional details" maxLength={1000} /></label>
      </div>
      <div className="row">
        <button className="primary" disabled={pending}>{pending ? "Saving…" : "Add pending task"}</button>
        {state.message && <span className={state.ok ? "ok" : "error"} role="status">{state.message}</span>}
      </div>
    </form>
  );
}
