import { ref } from "vue";
export const updated = ref(false),
  offline = ref("Installing essentials…"),
  working = ref(false),
  complete = ref(false),
  packSize = ref("");
let registration: ServiceWorkerRegistration | undefined;
export function activate() {
  registration?.waiting?.postMessage({ type: "activate" });
}
export function download() {
  if (registration?.active && !working.value) {
    working.value = true;
    offline.value = "Downloading…";
    registration.active.postMessage({ type: "pack" });
  }
}
export async function connectWorker() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) {
    offline.value = "Offline storage unavailable";
    return;
  }
  try {
    const sw = navigator.serviceWorker;
    let had = !!sw.controller;
    sw.addEventListener("controllerchange", () => {
      if (had || updated.value) location.reload();
      else had = true;
    });
    sw.addEventListener("message", (e) => {
      const m = e.data;
      if (m?.type !== "guide") return;
      working.value = m.busy;
      complete.value = m.complete;
      packSize.value = (m.bytes / 1048576).toFixed(1) + " MB";
      offline.value = m.label;
    });
    registration = await sw.register("/sw.js", { updateViaCache: "none" });
    function observe() {
      const worker = registration?.installing;
      worker?.addEventListener("statechange", () => {
        if (worker.state === "installed" && sw.controller) updated.value = true;
        if (worker.state === "redundant" && !sw.controller)
          offline.value = "Installation incomplete";
      });
    }
    observe();
    registration.addEventListener("updatefound", observe);
    if (registration.waiting && sw.controller) updated.value = true;
    const active = await sw.ready;
    active.active?.postMessage({ type: "status" });
    window.addEventListener("online", () =>
      registration?.update().catch(() => {}),
    );
  } catch {
    offline.value = "Offline storage unavailable";
  }
}
