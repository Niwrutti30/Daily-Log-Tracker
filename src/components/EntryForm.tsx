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

  const general = groups.find((g) => g.name === "General")?.id ?? "";

  return (
    <form action={action} className="glass entry-form">
      <h2>Log time</h2>
      <div className="logform">
        <label className="f-date">
          <span className="lbl">Date</span>
          <input type="date" name="date" defaultValue={today} required />
        </label>

        <label className={isNew ? "f-proj" : "f-proj wide-proj"}>
          <span className="lbl">
            <span>{isNew ? "New project name" : "Project"}</span>
            <button type="button" className="link" onClick={() => setIsNew((v) => !v)}>
              {isNew ? "← Choose existing" : "+ New project"}
            </button>
          </span>
          {isNew ? (
            <input name="new_project" placeholder="e.g. Acme Redesign" maxLength={80} required autoFocus />
          ) : (
            <ProjectSelect groups={groups} />
          )}
        </label>

        {isNew && (
          <label className="f-sec">
            <span className="lbl">Add to section</span>
            <select name="new_group_id" defaultValue={general}>
              {groups.filter((g) => g.id).map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
          </label>
        )}

        <label className="f-task">
          <span className="lbl">What did you work on?</span>
          <input ref={taskRef} name="task" placeholder="e.g. Built SLS printer page banner" maxLength={500} />
        </label>
        <label className="f-h">
          <span className="lbl">Hours</span>
          <input type="number" name="hours" min={0} max={24} defaultValue={0} />
        </label>
        <label className="f-m">
          <span className="lbl">Minutes</span>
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
