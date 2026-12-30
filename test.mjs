import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { plan, empty, valid } from "./src/engine/engine.mjs";
const { db, pins } = JSON.parse(readFileSync("src/data/db.json"));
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

for (const pin of pins) {
  assert(db[pin.item]);
  if (pin.layer !== -1)
    assert(pin.left >= 0 && pin.left <= 100 && pin.top >= 0 && pin.top <= 100);
}
import { readFileSync as read } from "node:fs";
import vm from "node:vm";
const worker = read("worker.js", "utf8");
const cached = new Set();
const messages = [];
const fakeCache = {
  match: async (key) => cached.has(key),
  put: async (key) => cached.add(key),
  keys: async () =>
    [...cached].map((key) => ({ url: "https://example.test" + key })),
};
let bad = "/icon.svg",
  clicked = false;
const self = {
  clients: { matchAll: async () => [{ postMessage: (m) => messages.push(m) }] },
  skipWaiting: async () => {
    clicked = true;
  },
};
vm.runInNewContext(worker, {
  self,
  caches: { open: async () => fakeCache },
  version: "test",
  core: ["/index.html", "/icon.svg"],
  pack: ["/large.webp"],
  bytes: 1024,
  AbortSignal,
  URL,
  fetch: async (key) => ({ ok: key !== bad, headers: { get: () => "" } }),
});
async function fire(handler, type) {
  let task;
  handler({ data: { type }, waitUntil: (t) => (task = t) });
  await task;
}
await fire(self.oninstall);
assert.deepEqual([...cached], ["/index.html"]);
bad = "/large.webp";
await fire(self.onmessage, "pack");
assert.equal(messages.at(-1).complete, false);
bad = "";
await fire(self.onmessage, "pack");
assert.equal(messages.at(-1).complete, true);
assert.equal(clicked, false);
await fire(self.onmessage, "activate");
assert.equal(clicked, true);
console.log(
  "Passed optional download, failed asset recovery, partial retry and explicit activation.",
);

const initial = JSON.parse(readFileSync("src/data/initial-checks.json"));
const keysBySection = new Map();
for (const d of Object.values(db)) {
  if (d.section === "Pokédex") keysBySection.set("registered/"+d.cat+"/"+d.num,"pokemon");
  if (d.section === "Habitat Dex") keysBySection.set(d.id+"Discovered","habitats");
  if (d.section === "Items") keysBySection.set(d.id+"Obtained","items");
}
assert.equal(new Set(initial).size,1861);
assert.equal(initial.length,1861);
for(const [type,count] of Object.entries({pokemon:384,habitats:274,items:1203}))
  assert.equal(initial.filter(k=>keysBySection.get(k)===type).length,count);
console.log("Verified starter collection and identifiers.");
const zones = JSON.parse(readFileSync("src/data/zones.json"));
const {areas} = JSON.parse(readFileSync("src/data/db.json"));
assert.equal(pins.length,194);
for(const pin of pins){
  const i=areas.indexOf(pin.area),{x,y,w,h}=zones[i];
  assert.ok((pin.x+.5)/16>=x && (pin.x+.5)/16<x+w && (pin.z+.5)/16>=y && (pin.z+.5)/16<y+h);
  assert.ok(db[pin.item].icon!=null);
  assert.ok(readFileSync("public/zone"+i+".svg","utf8").includes('viewBox="0 0 '+w+' '+h+'"'));
}
const book=JSON.parse(readFileSync("src/data/order.json")).flat().map(id=>db[id]);
assert.equal(book.filter(t=>t.cat==="Accessories")[4].name,"Helmet with headlamp");
assert.equal(book.filter(t=>t.cat==="Blocks")[0].name,"Wooden wall");
for(const [key,extra] of Object.entries(JSON.parse(readFileSync("src/data/acquisition.json")))){
  assert.ok(db[key]);
  for(const id of Object.values(extra.gather||{}).flat())assert.ok(db[id]);
}
console.log("Verified zone bounds, item art, collection order and acquisition links.");
const habitats = Object.values(db).filter(d=>d.section==="Habitat Dex");
const registered = (keys,id) => keys.has("registered/"+db[id].cat+"/"+db[id].num);
const flags = new Set(initial);
const missing = h => h.friends.filter(k=>!registered(flags,k));
const waiting = habitats.filter(h=>flags.has(h.id+"Discovered") && missing(h).length);
assert.deepEqual(waiting.map(h=>h.name),["Heart photo spot"]);
assert.deepEqual(missing(waiting[0]).map(k=>db[k].name),["Skitty"]);
flags.add(waiting[0].id+"Built");
assert.equal(missing(waiting[0]).length,1);
console.log("Verified discovered habitat with missing Pokémon.");

const {default: sharp} = await import("sharp");
const coverage = JSON.parse(readFileSync("src/illustrations/coverage.json"));
for(const [name,{pixels,matched,fallback,blank=[]}] of Object.entries(coverage)){
  const ids=new Set(Object.values(db).filter(x=>x.img===name && x.icon!=null).map(x=>x.icon));
  assert.equal(blank.length+matched+fallback.length,ids.size);
  for(const i of fallback) assert.ok(ids.has(i));
  for(const page of new Set([...ids].map(i=>Math.floor(i/60)))){
    const sheet=sharp("src/illustrations/"+name+"-"+page+".webp");
    const {width,height}=await sheet.metadata();
    assert.equal(width,20*pixels);
    assert.equal(height,3*pixels);
    const alpha=await sheet.extractChannel("alpha").raw().toBuffer();
    for(const i of ids){
      if(Math.floor(i/60)!==page) continue;
      let visible=false;
      const offset=(Math.floor(i%60/20)*width+i%20)*pixels;
      for(let y=0;y<pixels&&!visible;y++){
        const start=offset+y*width;
        visible=alpha.subarray(start,start+pixels).some(a=>a>30);
      }
      assert.equal(visible,!blank.includes(i),name+" "+i);
    }
  }
}
console.log("Verified artwork dimensions and every populated icon slot.");
for (const [i,zone] of zones.entries()) {
 const image=readFileSync('public/relief'+i+'.webp');
 assert.equal(image.toString('ascii',8,16),'WEBPVP8 ');
 assert.equal(image.readUInt16LE(26)&16383,zone.w*80);
 assert.equal(image.readUInt16LE(28)&16383,zone.h*80);
}

import { terrain, projectField } from "./src/data/fieldMap.mjs";
const field = JSON.parse(readFileSync("src/data/field.json"));
assert.equal(Object.keys(field.pickups).length, 194);
const exceptions=[];
for (const [j,b] of field.bounds.entries()) {
  const data=readFileSync("public/field"+j+".dat");
  const overview=terrain(data,b);
  const layerPins=pins.filter(p=>p.area===areas[j]);
  assert.equal(layerPins.length,[34,39,33,38,4,46][j]);
  for (const pin of layerPins) {
    const [placement,anchor,loot,rawID]=field.pickups[pin.id];
    assert.ok(placement && anchor && loot);
    if(pin.item!=='i'+rawID)exceptions.push([pin.item,rawID]);
    const {left,top}=projectField(pin,b);
    assert.equal(b.x+Math.floor(left*b.w/100),pin.x);
    assert.equal(b.z+Math.floor(top*b.h/100),pin.z);
    const offset=4*((pin.z-b.z)*b.w+pin.x-b.x)+3;
    assert.equal(overview[offset],255);
    assert.ok(terrain(data,b,pin.y).some(v=>v===255));
  }
}
assert.deepEqual(exceptions,[['i1346',3377]]);
console.log("Verified all 194 field projections, surfaces, cutaways and one known ID mismatch.");
