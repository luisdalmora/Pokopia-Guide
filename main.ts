import { createApp } from "vue";
import App from "./App.vue";
import "./style.css";
async function init() {
  const data = await (await fetch("/db.json")).json();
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
  createApp(App, { ...data, save, read }).mount("#app");
  if (import.meta.env.PROD && "serviceWorker" in navigator)
    navigator.serviceWorker.register("/sw.js").catch(console.error);
}
init().catch(
  () =>
    (document.body.innerText =
      "Could not open the local database. Allow site storage and reload."),
);
