import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
let files = readdirSync("dist", { recursive: true })
  .filter((x) => x != "assets" && x != "sw.js")
  .map((x) => "/" + x.replaceAll("\\", "/"));
let hash = createHash("sha256");
for (let x of files) hash.update(readFileSync("dist" + x));
writeFileSync(
  "dist/sw.js",
  `const ver='pokopia-${hash.digest("hex").slice(0, 14)}',files=${JSON.stringify(files)}
self.oninstall=e=>e.waitUntil((async()=>{const c=await caches.open(ver);for(const f of files){if(!await c.match(f)){let r=await fetch(f,{cache:'reload'});if(!r.ok)throw Error(f);await c.put(f,r)}}})())
self.onactivate=e=>e.waitUntil((async()=>{for(let k of await caches.keys())if(k.startsWith('pokopia-')&&k!==ver)await caches.delete(k);await clients.claim()})())
self.onfetch=e=>{const u=new URL(e.request.url);if(u.origin===location.origin&&e.request.method==='GET')e.respondWith(caches.open(ver).then(async c=>await c.match(e.request.mode==='navigate'?'/index.html':u.pathname)||fetch(e.request)))}
`,
);
