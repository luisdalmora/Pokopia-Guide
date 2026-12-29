let running = null;
async function fill(paths, notify) {
  const cache = await caches.open(version);
  let done = 0;
  const queue = paths.slice();
  async function job() {
    while (queue.length) {
      const path = queue.shift();
      try {
        if (!(await cache.match(path))) {
          const response = await fetch(path, {
            cache: "reload",
            signal: AbortSignal.timeout(30000),
          });
          if (
            !response.ok ||
            (!path.endsWith(".html") &&
              response.headers.get("content-type")?.includes("text/html"))
          )
            throw Error(path);
          await cache.put(path, response);
        }
      } catch {
        /* Recheck the actual cache before announcing success. */
      }
      done++;
      if (notify)
        await announce(
          "Downloading… " + done + " / " + paths.length,
          true,
          false,
        );
    }
  }
  await Promise.allSettled(Array.from({ length: 4 }, job));
}
async function announce(label, busy, complete) {
  for (const client of await self.clients.matchAll({
    includeUncontrolled: true,
  }))
    client.postMessage({ type: "guide", bytes, label, busy, complete });
}
async function status() {
  const cache = await caches.open(version);
  const have = new Set(
    (await cache.keys()).map((r) => new URL(r.url).pathname),
  );
  const missing = core.filter((f) => !have.has(f)).length,
    n = pack.filter((f) => have.has(f)).length;
  const complete = !missing && n === pack.length;
  await announce(
    complete
      ? "Offline guide ready"
      : missing
        ? "Essentials incomplete · Retry download"
        : n
          ? "Partial download · " + n + " / " + pack.length
          : "Essentials ready",
    false,
    complete,
  );
}
self.oninstall = (e) => e.waitUntil((async () => {
  await fill(core, false);
  if (self.registration?.active) {
    const cache = await caches.open(version);
    const essential = core.filter(f=>f.endsWith(".js")||f.endsWith(".css")||f.endsWith(".html")||f.endsWith(".json"));
    if ((await Promise.all(essential.map(f=>cache.match(f)))).every(Boolean))
      await self.skipWaiting();
  }
})());
self.onactivate = (e) =>
  e.waitUntil(
    (async () => {
      // The original client never listened for controllerchange.
      const old = (await caches.keys()).some(k=>/^pokopia-[a-f0-9]{14}$/.test(k));
      const tabs = old ? await self.clients.matchAll({type:"window",includeUncontrolled:true}) : [];
      await self.clients.claim();
      void Promise.allSettled(tabs.map(tab=>tab.navigate(new URL(tab.url).origin + "/")));
      for (const k of await caches.keys())
        if (k.startsWith("pokopia-") && k !== version) await caches.delete(k);
      await status();
    })(),
  );
self.onmessage = (e) => {
  if (e.data?.type === "activate") e.waitUntil(self.skipWaiting());
  if (e.data?.type === "status") e.waitUntil(running || status());
  if (e.data?.type === "pack") {
    running ??= fill([...core, ...pack], true)
      .then(status)
      .catch(() => announce("Download interrupted · Retry", false, false))
      .finally(() => (running = null));
    e.waitUntil(running);
  }
};
self.onfetch = (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  const path = e.request.mode === "navigate" ? "/index.html" : url.pathname;
  if (!core.includes(path) && !pack.includes(path)) return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(version);
      const saved = await cache.match(path);
      if (saved) return saved;
      const result = await fetch(e.request);
      if (result.ok && core.includes(path))
        await cache.put(path, result.clone()).catch(() => {});
      return result;
    })(),
  );
};
