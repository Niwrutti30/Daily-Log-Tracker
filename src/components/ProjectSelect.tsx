import type { Group } from "@/lib/data";

/** Project drop-down grouped by section. Works in server and client components. */
export default function ProjectSelect({
  groups,
  name = "project_id",
  defaultValue = "",
  required = true,
  placeholder = "Select project…",
}: {
  groups: Group[];
  name?: string;
  defaultValue?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <select name={name} required={required} defaultValue={defaultValue}>
      <option value="">{placeholder}</option>
      {groups
        .filter((g) => g.projects.length > 0)
        .map((g) => (
          <optgroup key={g.id || g.name} label={g.name}>
            {g.projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </optgroup>
        ))}
    </select>
  );
}
