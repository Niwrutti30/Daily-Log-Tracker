"use client";

import { useActionState } from "react";
import { addGroup, addProject, archiveProject, moveProject, renameGroup, renameProject, type FormState } from "@/app/actions";
import type { Group } from "@/lib/data";

const initial: FormState = { ok: false, message: "" };

function Msg({ s }: { s: FormState }) {
  return s.message ? <span className={s.ok ? "ok" : "error"} role="status">{s.message}</span> : null;
}

export default function ProjectsManager({ groups }: { groups: Group[] }) {
  const [gs, gAction, gPending] = useActionState(addGroup, initial);
  const [ps, pAction, pPending] = useActionState(addProject, initial);
  const real = groups.filter((g) => g.id);

  return (
    <>
      <div className="two">
        <form action={gAction} className="glass">
          <h2>New section (project drop-down group)</h2>
          <div className="grid">
            <label className="wide">Section name<input name="name" placeholder="e.g. Client X" maxLength={60} required /></label>
            <label className="wide">First project <input name="first_project" placeholder="Defaults to the section name" maxLength={80} /></label>
          </div>
          <div className="row"><button className="primary" disabled={gPending}>Create section</button><Msg s={gs} /></div>
        </form>

        <form action={pAction} className="glass">
          <h2>New project in a section</h2>
          <div className="grid">
            <label>Section
              <select name="group_id" required defaultValue="">
                <option value="" disabled>Select section…</option>
                {real.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </label>
            <label>Project name<input name="name" maxLength={80} required /></label>
          </div>
          <div className="row"><button className="primary" disabled={pPending}>Add project</button><Msg s={ps} /></div>
        </form>
      </div>

      {groups.map((g) => (
        <section key={g.id || g.name} className="glass">
          <div className="sect-head">
            <span className="dot" style={{ background: g.color }} />
            {g.id ? (
              <form action={renameGroup} className="inline">
                <input type="hidden" name="id" value={g.id} />
                <input name="name" defaultValue={g.name} aria-label="Section name" maxLength={60} className="ghost-input" />
                <button className="link">Rename</button>
              </form>
            ) : (
              <h2>{g.name}</h2>
            )}
            <span className="muted">{g.projects.length} project{g.projects.length === 1 ? "" : "s"}</span>
          </div>
          <ul className="plist">
            {g.projects.map((p) => (
              <li key={p.id} className="prow">
                <span className="dot" style={{ background: p.color }} />
                <form action={renameProject} className="inline">
                  <input type="hidden" name="id" value={p.id} />
                  <input name="name" defaultValue={p.name} aria-label="Project name" maxLength={80} className="ghost-input" />
                  <button className="link">Rename</button>
                </form>
                <form action={moveProject} className="inline">
                  <input type="hidden" name="id" value={p.id} />
                  <select name="group_id" defaultValue={p.group_id ?? ""} aria-label="Move to section">
                    {real.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                  </select>
                  <button className="link">Move</button>
                </form>
                <form action={archiveProject}>
                  <input type="hidden" name="id" value={p.id} />
                  <button className="icon danger" title="Hide from drop-down (entries are kept)" aria-label="Hide project">🗑</button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
