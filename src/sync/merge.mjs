import { empty, valid } from "../engine/engine.mjs";
function canonical(v) {
  if (Array.isArray(v)) return v.map(canonical);
  if (v && typeof v === "object")
    return Object.fromEntries(
      Object.keys(v)
        .sort()
        .map((k) => [k, canonical(v[k])]),
    );
  return v;
}
export const same = (a, b) =>
  JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
export function merge(base, local, remote, resolve) {
  const out = empty(),
    conflicts = [];
  function choose(key, a, b, c) {
    if (same(b, c) || same(a, c)) return b;
    if (same(a, b)) return c;
    conflicts.push(key);
    return resolve === "remote" ? c : b;
  }
  for (const field of ["flags", "stock", "queue", "choice", "variant"]) {
    const keys = new Set(
      [base, local, remote].flatMap((x) => Object.keys(x[field])),
    );
    out[field] = Object.fromEntries(
      [...keys]
        .map((k) => [
          k,
          choose(
            field + "/" + k,
            base[field][k],
            local[field][k],
            remote[field][k],
          ),
        ])
        .filter(([, v]) => v !== undefined),
    );
  }
  for (const field of ["pins", "tasks", "houses", "projects"]) {
    const [a, b, c] = [base, local, remote].map(
      (s) =>
        new Map(
          s[field].map((x, i) => [x.id || "legacy:" + i + ":" + x.name, x]),
        ),
    );
    out[field] = [...new Set([...b.keys(), ...c.keys()])]
      .map((k) => choose(field + "/" + k, a.get(k), b.get(k), c.get(k)))
      .filter(Boolean);
  }
  out.expand = choose("expand", base.expand, local.expand, remote.expand);
  out.area = local.area;
  out.stamp = Math.max(local.stamp, remote.stamp);
  return { out, conflicts };
}
export async function reconcile({
  world,
  local,
  db,
  last,
  remote,
  write,
  ask,
}) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const row = await remote();
    if (
      !valid(local, db) ||
      (row && !valid(row.payload, db)) ||
      (last && !valid(last, db))
    )
      throw Error("Invalid profile. Sync paused.");
    let next = local;
    if (row) {
      const base = last || empty();
      let result = merge(base, local, row.payload);
      if (result.conflicts.length) {
        const answer = await ask(result.conflicts);
        if (!["local", "remote"].includes(answer))
          throw Error("Conflict needs review. Select Sync now.");
        result = merge(base, local, row.payload, answer);
      }
      next = result.out;
      if (
        same(
          { ...next, area: row.payload.area, stamp: 0 },
          { ...row.payload, stamp: 0 },
        )
      )
        return next;
    }
    if (!valid(next, db)) throw Error("Merged profile failed validation.");
    if (await write(row?.revision, next)) return next;
  }
  throw Error("Another device is editing this profile. Retry shortly.");
}
