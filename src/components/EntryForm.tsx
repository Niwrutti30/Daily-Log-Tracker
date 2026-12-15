"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { addEntry, type FormState } from "@/app/actions";
import type { Group } from "@/lib/data";
import ProjectSelect from "./ProjectSelect";

const initial: FormState = { ok: false, message: "" };

export default function EntryForm({ groups, today }: { groups: Group[]; today: string }) {
  const [state, action, pending] = useActionState(addEntry, initial);
  const [isNew, setIsNew] = useState(false);
  const taskRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.ok) {
      if (taskRef.current) taskRef.current.value = "";
      taskRef.current?.focus();
    }
  }, [state]);

  return (
    <form action={action} className="glass entry-form">
      <h2>Log time</h2>
      <div className="grid">
        <label>
          Date
          <input type="date" name="date" defaultValue={today} required />
        </label>

        <label>
          Project
          {isNew ? (
            <input name="new_project" placeholder="New project name" maxLength={80} required />
          ) : (
            <ProjectSelect groups={groups} />
          )}
          <button type="button" className="link" onClick={() => setIsNew((v) => !v)}>
            {isNew ? "← Choose existing project" : "+ New project"}
          </button>
        </label>

        {isNew && (
          <label>
            Section
            <select name="new_group_id" defaultValue={groups.find((g) => g.name === "General")?.id ?? ""}>
              {groups.filter((g) => g.id).map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
          </label>
        )}

        <label className="wide">
          What did you work on?
          <input ref={taskRef} name="task" placeholder="e.g. Built SLS printer page banner" maxLength={500} />
        </label>

        <label>
          Hours
          <input type="number" name="hours" min={0} max={24} defaultValue={0} />
        </label>
        <label>
          Minutes
          <input type="number" name="minutes" min={0} max={59} step={5} defaultValue={30} />
        </label>
      </div>
      <div className="row">
        <button className="primary" disabled={pending}>{pending ? "Saving…" : "Add entry"}</button>
        <label className="check">
          <input type="checkbox" name="best" /> ⭐ Best of the Best
        </label>
        {state.message && (
          <span className={state.ok ? "ok" : "error"} role="status">{state.message}</span>
        )}
      </div>
    </form>
  );
}
