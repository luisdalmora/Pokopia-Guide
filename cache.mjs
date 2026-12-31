import {
  readdirSync,
  readFileSync,
  writeFileSync,
  statSync,
  rmSync,
} from "node:fs";
import { createHash } from "node:crypto";
for (const name of ["item", "habitat", "pokemon"])
  rmSync("dist/" + name + ".webp", { force: true });
const files = readdirSync("dist", { recursive: true })
  .filter((x) => statSync("dist/" + x).isFile() && x !== "sw.js" && x !== "progress.json")
  .map((x) => "/" + x.replaceAll("\\", "/"))
  .sort();
const core = files.filter(
  (f) =>
    /\.(html|css|js|webmanifest|png)$/.test(f) ||
    f === "/icon.svg" ||
    f === "/content/index.json" ||
    f.startsWith("/content/home-"),
);
const pack = files.filter((f) => !core.includes(f) && f !== "/progress.json");
const bytes = pack.reduce((n, f) => n + statSync("dist" + f).size, 0);
const prefix='pokopia-';
const root='dist';
const original=readFileSync('worker.js','utf8');
// Preserve the guide's existing message protocol and its progress storage.
function incremental(){
  const mh=prefix==='mh-guide-';
  const pathOf=url=>new URL(url).pathname.replace(/^\/$/,'/index.html');
  const known=new Set([...core,...pack]);
  const pending=new Map();
  const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('');
  async function valid(res,path){
    return res && res.status===200 && hex(await crypto.subtle.digest('SHA-256',await res.arrayBuffer()))===hashes[path];
  }
  async function load(cache,path){
    const hit=await cache.match(path);
    if(hit)return hit;
    if(!pending.has(path)){
      pending.set(path,(async()=>{
        const res=await fetch(path,{cache:'no-cache',signal:AbortSignal.timeout(45000)});
        if(!await valid(res.clone(),path))throw Error('Unexpected file: '+path);
        await cache.put(path,res.clone());
        return res;
      })().finally(()=>pending.delete(path)));
    }
    return (await pending.get(path)).clone();
  }
  async function pool(list,fn){
    const queue=list.slice();
    await Promise.all(Array.from({length:4},async()=>{
      while(queue.length)await fn(queue.pop());
    }));
  }
  self.oninstall=e=>e.waitUntil((async()=>{
    const cache=await caches.open(version);
    const todo=new Set(core);
    // Reuse previously downloaded content, including the pre-upgrade offline pack.
    for(const key of (await caches.keys()).reverse()){
      if(!key.startsWith(prefix)||key===version)continue;
      const old=await caches.open(key);
      await pool(await old.keys(),async req=>{
        const path=pathOf(req.url);
        if(!known.has(path)||await cache.match(path))return;
        const res=await old.match(req);
        if(await valid(res?.clone(),path))await cache.put(path,res);
        else todo.add(path);
      });
    }
    await pool([...todo],path=>load(cache,path));
    if(!mh)await self.skipWaiting();
  })());
  const previousActivate=self.onactivate;
  self.onactivate=e=>{
    if(previousActivate)return previousActivate(e);
    e.waitUntil((async()=>{
      for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==version)await caches.delete(key);
      await self.clients.claim();
    })());
  };
  if(mh){
    self.onmessage=e=>{
      const port=e.ports[0];
      if(!port||!['obter','verificar'].includes(e.data))return;
      e.waitUntil((async()=>{
        const cache=await caches.open(version);
        const have=new Set((await cache.keys()).map(r=>pathOf(r.url)));
        const missing=[...known].filter(p=>!have.has(p));
        const total=known.size;
        let ok=total-missing.length;
        if(e.data==='obter')await pool(missing,async path=>{
          await load(cache,path);
          if(++ok%35===0)port.postMessage({ok,total});
        });
        port.postMessage({ok,total,end:true});
      })().catch(()=>port.postMessage({error:'Confira a conexão e o espaço livre. O download pode ser retomado.'})));
    };
  }
  self.onfetch=e=>{
    const req=e.request,u=new URL(req.url);
    if(req.method!=='GET'||u.origin!==location.origin||req.headers.has('Range'))return;
    const path=req.mode==='navigate'&&(!mh||u.pathname==='/')?'/index.html':pathOf(req.url);
    if(!known.has(path))return;
    e.respondWith((async()=>{
      const cache=await caches.open(version);
      try{return await load(cache,path)}catch{return fetch(req)}
    })());
  };
}
const digest=b=>createHash('sha256').update(b).digest('hex');
const hashes=Object.fromEntries(files.map(f=>[f,digest(readFileSync(root+f))]));
if(!hashes['/index.html'])throw Error('Missing index');
const worker=original+'\n;('+incremental.toString()+')();';
const version=prefix+digest(worker+JSON.stringify(hashes)).slice(0,20);
const config={prefix,version,core,pack,bytes,hashes};
writeFileSync(root+'/sw.js','const '+Object.entries(config).map(([k,v])=>k+'='+JSON.stringify(v)).join(',')+';\n'+worker);
console.log('Offline',version,core.length,pack.length);
