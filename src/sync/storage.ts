export async function storage() {
  const db = await new Promise<IDBDatabase>((ok, no) => {
    const r = indexedDB.open("pokopia-guide", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("profiles");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
  const read = (key: string) =>
    new Promise<any>((ok, no) => {
      let r = db.transaction("profiles").objectStore("profiles").get(key);
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
  const save = (key: string, v: any) =>
    new Promise<void>((ok, no) => {
      let t = db.transaction("profiles", "readwrite");
      t.objectStore("profiles").put(JSON.parse(JSON.stringify(v)), key);
      t.oncomplete = () => ok();
      t.onabort = () => no(t.error);
    });
  await read("Main game");
  localStorage.getItem("theme");
  return { read, save };
}
