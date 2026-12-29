import { createApp } from "vue";
import App from "./App.vue";
import "./styles/theme.css";
import "./styles/mobile.css";
import "./styles/album.css";
import { catalog } from "./data/catalog";
import { storage } from "./sync/storage";
import { connectWorker } from "./sync/offline";
function fail(message: string) {
  const status = document.getElementById("boot");
  if (status) status.textContent = message;
  document.getElementById("retry")?.removeAttribute("hidden");
}
document
  .getElementById("retry")
  ?.addEventListener("click", () => location.reload());
async function start() {
  const local = await storage().catch(() => null);
  if (!local)
    return fail(
      "Storage unavailable. Allow site storage in this browser and try again.",
    );
  const data = await catalog().catch(() => null);
  if (!data)
    return fail(
      "Network error. Reconnect to load your guide. Your progress is safe on this device.",
    );
  const app = createApp(App, { ...local, ...data });
  app.config.errorHandler = (err) => {
    console.error(err);
    fail("The guide could not start. Reload to try again.");
  };
  app.mount("#app");
  void connectWorker();
}
void start();
