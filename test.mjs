import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { plan, empty, valid } from "./engine.mjs";
const { db, pins } = JSON.parse(readFileSync("public/db.json"));
for (const [id, d] of Object.entries(db)) {
  assert.equal(id, d.id);
  for (const k of [
    d.item,
    d.tool,
    d.recipe,
    ...(d.choices || []),
    ...(d.links || []),
    ...(d.homes || []),
    ...(d.friends || []),
    ...(d.kits || []),
  ].filter(Boolean))
    assert.ok(db[k], id + " " + k);
  for (const v of d.variants || []) {
    assert(v.batch > 0);
    for (const [k, n] of v.need) {
      assert(db[k]);
      assert(n > 0);
    }
  }
  if (d.icon)
    assert(d.icon < { pokemon: 400, habitat: 280, item: 1820 }[d.img]);
}
assert.equal(new Set(pins.map((t) => t.id)).size, pins.length);
for (let t of pins) {
  assert(Number.isFinite(t.x) && Number.isFinite(t.z));
  if (t.item) assert(db[t.item]);
}
const s = empty();
assert(valid(s, db));
assert(!valid({ ...s, stock: { i565: -2 } }, db));
assert.equal(Object.keys(s.flags).length, 0);
s.stock = { i1201: 5, i404: 2 };
s.queue = { h1: 1, h2: 1, h3: 1, b2: 1, b4: 1 };
const before = JSON.stringify(s),
  r = plan(db, s);
assert.equal(r.raw.i1201, 7);
assert.equal(r.raw.i404, 18);
assert.equal(r.used.i1201, 5);
assert.equal(JSON.stringify(s), before);
s.stock = { i120: 1 };
s.queue = { r2067: 2 };
s.expand = true;
assert.equal(plan(db, s).raw.i123, 5);
const fake = {
  a: { variants: [{ need: [["m", 3]], batch: 1 }] },
  b: { variants: [{ need: [["m", 1]], batch: 1 }] },
  m: { recipe: "c" },
  c: { item: "m", variants: [{ need: [["n", 1]], batch: 2 }] },
  n: {},
};
s.queue = { a: 1, b: 1 };
assert.equal(plan(fake, s).raw.n, 2);
fake.n.recipe = "a";
assert(plan(fake, s).cycles.includes("a"));
console.log(
  "Passed links, sheet bounds, coordinates, clean profile, invalid stock, 3 habitats + 2 buildings, partial stock, intermediates, rounding, cycles, no inventory mutation.",
);
