import defaults from "./public.json";
import { reconcile } from "./merge.mjs";
const url = import.meta.env.VITE_SUPABASE_URL || defaults.url,
  key = import.meta.env.VITE_SUPABASE_ANON_KEY || defaults.key;
const storageKey = "pokopia-personal";
const supplied = /^#guide=([0-9a-f]{64})$/.exec(location.hash)?.[1];
const linkedTab = new URLSearchParams(location.search).get("mode") === "personal";
const link = supplied || (linkedTab ? sessionStorage.getItem(storageKey) : null);
if (supplied) {
  sessionStorage.setItem(storageKey, supplied);
  history.replaceState(null, "", location.pathname + "?mode=personal");
}

export const cloud = Boolean(link);
async function rpc(input: object) {
  const response = await fetch(url + "/rest/v1/rpc/personal_world", {
    method: "POST", cache: "no-store", referrerPolicy:"no-referrer",
    signal: AbortSignal.timeout(30000),
    headers: {apikey:key, "Content-Type":"application/json"},
    body:JSON.stringify({link,...input})
  });
  if (!response.ok) throw Error(response.status===400 ? "Check your personal link." : "Sync unavailable. Will retry.");
  return response.json();
}
export async function personal() {
  if (!link) return null;
  const id = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(link));
  return {id:Array.from(new Uint8Array(id), n=>n.toString(16).padStart(2,"0")).join("")};
}
export function disconnect() {
  sessionStorage.removeItem(storageKey);
  localStorage.removeItem(storageKey);
  location.replace(location.pathname);
}
export async function sync(options:any) {
  if (!link || options.world!=="Main game") throw Error("Check your personal link.");
  return reconcile({
    ...options,
    async remote() {
      const result = await rpc({});
      if (!result?.payload) throw Error("Sync paused.");
      return result;
    },
    async write(previous:string|undefined,payload:unknown) {
      return Boolean(previous && await rpc({previous,changes:payload}));
    },
  });
}
