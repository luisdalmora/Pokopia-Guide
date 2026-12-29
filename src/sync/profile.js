import { ref, watch, onMounted, nextTick } from "vue";
import { empty, valid } from "../engine/engine.mjs";
import { cloud, sync } from "./cloud";
export function useProfile({
  s,
  ready,
  world,
  read,
  save,
  db,
  areas,
  go,
  undo,
  note,
  page,
  reg,
  track,
  catalog,
  say,
  clone,
  syncing,
  password,
  email,
}) {
  async function load(w) {
    ready.value = false;
    world.value = localStorage.world = w;
    const token = ++loading;
    await pendingSave.catch(() => {});
    let v = await read(profileKey(w));
    if (token !== loading) return;
    if (
      import.meta.env.VITE_LOCAL_REFERENCE === "yes" &&
      !account.value &&
      !(await read("capture-import-v1")) &&
      (!v || valid(v, db))
    ) {
      try {
        const input = await (await fetch("/progress.json")).json();
        const accepted = new Set(catalog.map(track));
        if (
          input.format === "pokopia-checks-1" &&
          input.checks.every((k) => accepted.has(k))
        ) {
          if (v) await save(profileKey(w) + "-previous", v);
          v = v || empty();
          for (const k of input.checks) v.flags[k] = true;
          await save(profileKey(w), v);
          await save("capture-import-v1", true);
        }
      } catch {}
    }
    if (v && !valid(v, db)) {
      note.value = "Invalid profile. Original preserved. Restore a backup.";
      page.value = "Backup & sync";
      return;
    }
    world.value = localStorage.world = w;
    if (v && !areas.includes(v.area)) v.area = areas[0];
    if (v)
      for (const x of catalog) {
        if (
          (x.section === "Pokédex" &&
            (v.flags[x.id + "Friend"] || v.flags[x.id + "Seen"])) ||
          (x.section === "Habitat Dex" && v.flags[x.id + "Built"])
        )
          v.flags[reg(x)] ??= true;
      }
    s.value = v || {
      ...empty(),
      area: areas[0],
    };
    undo.value = null;
    go("Dashboard");
    await nextTick();
    ready.value = true;
  }
  watch(
    s,
    () => {
      if (!ready.value) return;
      edit++;
      pendingSave = save(profileKey(), { ...s.value, stamp: Date.now() });
      pendingSave
        .then(() => queueSync())
        .catch(() => say("Storage failed. Export a backup now."));
    },
    { deep: true, flush: "post" },
  );
  onMounted(async () => {
    if (cloud) {
      account.value =
        (await cloud.auth.getSession()).data.session?.user || null;
      cloud.auth.onAuthStateChange((event, session) => {
        if (event !== "INITIAL_SESSION")
          setTimeout(() => switchAccount(session?.user || null), 0);
      });
      window.addEventListener("online", () => queueSync(100));
      window.addEventListener("focus", () => runSync(false));
      setInterval(() => {
        if (!document.hidden) runSync(false);
      }, 30000);
    }
    await load(world.value).catch(() =>
      say("Storage unavailable. Allow site storage and reload."),
    );
    if (!account.value && location.hash.startsWith("#checks=")) {
      try {
        const encoded = location.hash.slice(8);
        if (!/^[a-zA-Z0-9_-]{1,1600}$/.test(encoded)) throw Error();
        const keys = [...new Set(catalog.filter(d=>["Pokédex","Habitat Dex","Items"].includes(d.section)).map(track))].sort();
        const bytes = Uint8Array.from(atob(encoded.replace(/-/g,"+").replace(/_/g,"/")), c=>c.charCodeAt(0));
        const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate"));
        const buffer = new Uint8Array(await new Response(stream).arrayBuffer());
        const id = new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(keys.join("\n"))));
        if (buffer.length!==8+Math.ceil(keys.length/8)||id.slice(0,8).some((n,i)=>n!==buffer[i])) throw Error();
        const next=clone(s.value);
        let count=0;
        keys.forEach((k,i)=>{
          if ((buffer[8+(i>>3)] & (1<<(i%8))) && !(k in next.flags)) {next.flags[k]=true;count++;}
        });
        if (count && confirm("Add "+count+" checks from your screenshots? Existing progress will be kept.")) await restore(next);
        history.replaceState(null,"",location.pathname);
        if (!count) say("Already imported.");
      } catch { say("Could not import this link. Use Import progress instead."); }
    }
    if (account.value) queueSync(50);
  });
  function exportData() {
    const a = document.createElement("a");
    a.download = "Pokopia-" + world.value + ".json";
    a.href = URL.createObjectURL(new Blob([JSON.stringify(s.value)]));
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  async function restore(v) {
    if (!valid(v, db)) throw Error("Backup failed validation");
    edit++;
    const key = profileKey();
    await save(key + "-previous", (await read(key)) || empty());
    ready.value = false;
    if (!areas.includes(v.area)) v.area = areas[0];
    s.value = v;
    await save(key, v);
    await nextTick();
    ready.value = true;
    undo.value = null;
    queueSync();
    say("Profile restored");
  }
  async function importData(e) {
    try {
      let v = JSON.parse(await e.target.files[0].text());
      if (v.format === "pokopia-checks-1") {
        const allowed = new Set(catalog.map(track));
        if (!Array.isArray(v.checks) || !v.checks.every((k) => allowed.has(k)))
          throw Error();
        const next = clone(s.value);
        let count = 0;
        for (const k of v.checks)
          if (!next.flags[k]) {
            next.flags[k] = true;
            count++;
          }
        if (
          confirm("Add " + count + " checks and keep all existing progress?")
        ) {
          await restore(next);
          say(count + " checks added");
        }
      } else if (confirm("Replace this profile with the backup?"))
        await restore(v);
    } catch {
      say("Invalid backup. Profile unchanged.");
    }
    e.target.value = "";
  }
  const account = ref(null),
    syncStatus = ref("Local only");
  const profileKey = (w = world.value) =>
    account.value ? "user:" + account.value.id + ":" + w : w;
  let pendingSave = Promise.resolve(),
    timeout,
    edit = 0,
    loading = 0,
    paused = false;
  function queueSync(delay = 1200) {
    clearTimeout(timeout);
    if (!cloud || !account.value || !ready.value || paused) return;
    syncStatus.value = navigator.onLine
      ? "Changes queued"
      : "Offline · changes saved here";
    timeout = setTimeout(() => runSync(false), delay);
  }
  async function runSync(manual = false) {
    if (
      !cloud ||
      !account.value ||
      !ready.value ||
      syncing.value ||
      (!manual && paused)
    )
      return;
    if (!navigator.onLine) {
      syncStatus.value = "Offline · waiting for connection";
      return;
    }
    const owner = account.value.id;
    syncing.value = true;
    try {
      await pendingSave;
      for (const w of [world.value]) {
        const key = profileKey(w),
          before = edit;
        const local = (await read(key)) || {
          ...empty(),
          area: areas[0],
        };
        const last = await read(key + ":synced");
        const next = await sync({
          world: w,
          local,
          owner,
          db,
          last,
          ask(keys) {
            if (!manual) return;
            const choice = prompt(
              "Both devices edited " +
                keys.slice(0, 4).join(", ") +
                ". Type local or remote for conflicting fields. Cancel to leave them pending.",
            );
            return choice?.trim().toLowerCase();
          },
        });
        if (owner !== account.value?.id || before !== edit) {
          queueSync();
          return;
        }
        if (JSON.stringify(next) !== JSON.stringify(local)) {
          await save(key + "-previous", local);
          if (before !== edit || owner !== account.value?.id) {
            queueSync();
            return;
          }
          const write = save(key, next);
          if (w === world.value) {
            ready.value = false;
            s.value = clone(next);
            undo.value = null;
            await nextTick();
            ready.value = true;
          }
          await write;
        }
        await save(key + ":synced", next);
      }
      paused = false;
      syncStatus.value = "Synced · " + new Date().toLocaleTimeString();
    } catch (e) {
      paused = /Conflict|validation|Invalid profile/.test(e.message);
      syncStatus.value = e.message;
      if (manual) say(e.message);
    } finally {
      syncing.value = false;
    }
  }
  async function switchAccount(user) {
    if (user?.id === account.value?.id) return;
    clearTimeout(timeout);
    await pendingSave.catch(() => {});
    account.value = user || null;
    paused = false;
    edit++;
    syncStatus.value = user ? "Connecting…" : "Local only";
    await load(world.value).catch(() =>
      say("Storage unavailable. Allow site storage and reload."),
    );
    if (user) queueSync(50);
  }
  async function importGuest() {
    const v = await read(world.value);
    if (!v) return say("No guest progress saved for this world.");
    if (
      confirm(
        "Replace this signed-in world with local guest progress and sync? A backup will be kept.",
      )
    ) {
      const copy = clone(v);
      copy.flags = { ...s.value.flags, ...copy.flags };
      await restore(copy);
      queueSync();
    }
  }
  async function connect(action) {
    if (action === "sync") return runSync(true);
    try {
      syncing.value = true;
      if (action === "signOut") {
        const { error } = await cloud.auth.signOut({ scope: "local" });
        if (error) throw error;
        await switchAccount(null);
      } else {
        const { data, error } = await cloud.auth[action]({
          email: email.value.trim(),
          password: password.value,
        });
        if (error) throw error;
        if (data.session) await switchAccount(data.session.user);
        else say("Check your email to confirm your account, then sign in.");
      }
      password.value = "";
    } catch (e) {
      say(e.message);
    } finally {
      syncing.value = false;
    }
  }

  return {
    exportData,
    restore,
    importData,
    account,
    syncStatus,
    profileKey,
    runSync,
    importGuest,
    connect,
    cloud,
  };
}
