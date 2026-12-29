export function plan(db, s, queue = s.queue, expand = s.expand) {
  const stock = { ...s.stock },
    raw = {},
    made = {},
    used = {},
    cycles = new Set();
  const add = (o, k, n) => (o[k] = (o[k] || 0) + n);
  function take(id, n, path) {
    if (!n) return;
    const have = Math.min(stock[id] || 0, n);
    stock[id] = (stock[id] || 0) - have;
    if (have) add(used, id, have);
    n -= have;
    if (!n) return;
    let sub = db[id]?.recipe;
    if (expand && sub && path.includes(sub)) cycles.add(sub);
    if (expand && sub && !path.includes(sub)) make(sub, n, path);
    else add(raw, id, n);
  }
  function make(id, n, path) {
    const d = db[id],
      v = d?.variants?.[s.variant[id] || 0];
    if (!v || !n) return;
    const count = Math.ceil(n / v.batch);
    add(made, id, count);
    for (const [k, q] of v.need)
      take(s.choice[id + "|" + k] || k, q * count, [...path, id]);
    if (d.item && count * v.batch > n) add(stock, d.item, count * v.batch - n);
  }
  for (let [id, n] of Object.entries(queue)) make(id, n, []);
  return { raw, made, used, cycles: [...cycles] };
}
export const empty = () => ({
  version: 1,
  flags: {},
  queue: {},
  variant: {},
  stock: {},
  choice: {},
  pins: [],
  houses: [],
  tasks: [],
  projects: [],
  expand: false,
  area: "Withered Wasteland",
  stamp: 0,
});
export function valid(s, db) {
  if (
    !s ||
    s.version !== 1 ||
    !Number.isSafeInteger(s.stamp) ||
    typeof s.area !== "string" ||
    typeof s.expand !== "boolean"
  )
    return false;
  for (let k of ["queue", "variant", "flags", "stock", "choice"])
    if (!s[k] || typeof s[k] !== "object" || Array.isArray(s[k])) return false;
  for (let k of ["queue", "stock", "variant"])
    for (let [id, n] of Object.entries(s[k]))
      if (
        !db[id] ||
        !Number.isSafeInteger(n) ||
        n < 0 ||
        n > 999999 ||
        (k === "variant" &&
          n >= (db[id].variants?.length ?? db[id].variantCount ?? 0))
      )
        return false;
  return (
    Object.values(s.flags).every((x) => typeof x === "boolean") &&
    Object.values(s.choice).every((x) => db[x]) &&
    ["pins", "houses", "tasks", "projects"].every(
      (k) =>
        Array.isArray(s[k]) &&
        s[k].every((v) => v && typeof v.name === "string"),
    ) &&
    s.houses.every(
      (h) => Array.isArray(h.members) && h.members.every((id) => db[id]),
    )
  );
}
