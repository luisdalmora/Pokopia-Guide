import initialChecks from "../data/initial-checks.json";
import { watch, onMounted, nextTick } from "vue";
import { empty, valid } from "../engine/engine.mjs";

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
}) {
  async function load(w) {
    ready.value = false;
    world.value = localStorage.world = w;

    let v = await read(profileKey(w));

    if (v && !valid(v, db)) {
      note.value = "Invalid profile. Original preserved. Restore a backup.";
      page.value = "Backup & offline";
      return;
    }
    if (!(await read("local-collection-v2"))) {
      const firstImport = !(await read("initial-checks-v1"));
      const blank = !v || !Object.keys(v.flags).some(k => initialChecks.includes(k));
      if (firstImport || blank) {
      if (v) await save(w + "-before-initial-checks", v);
      v ??= empty();
      // A previous explicit uncheck must win over the starting collection.
      for (const key of initialChecks) v.flags[key] ??= true;
      await save(w, v);
      }
      await save("local-collection-v2", true);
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
      save(profileKey(), { ...s.value, stamp: Date.now() })
        .catch(() => say("Storage failed. Export a backup now."));
    },
    { deep: true, flush: "post" },
  );
  onMounted(async () => {
    for (const store of [localStorage,sessionStorage]) store.removeItem("pokopia-personal");
    if (location.hash.startsWith("#guide=") || location.search.includes("mode=personal"))
      history.replaceState(null, "", location.pathname);
    await load("Main game").catch(() => {
      note.value = "Unable to load saved progress. Open Backup & offline to restore a backup.";
      page.value = "Backup & offline";
    });
    if (location.hash.startsWith("#checks=")) {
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

  });
  async function restoreChecks() {
    const next = clone(s.value);
    for (const key of initialChecks) next.flags[key] = true;
    await restore(next);
  }
  function exportData() {
    const a = document.createElement("a");
    a.download = "Pokopia-" + world.value + ".json";
    a.href = URL.createObjectURL(new Blob([JSON.stringify(s.value)]));
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  async function restore(v) {
    if (!valid(v, db)) throw Error("Backup failed validation");
    const key = profileKey();
    await save(key + "-previous", (await read(key)) || empty());
    ready.value = false;
    if (!areas.includes(v.area)) v.area = areas[0];
    s.value = v;
    await save(key, v);
    await nextTick();
    ready.value = true;
    undo.value = null;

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
  const profileKey = () => "Main game";
  return { exportData, restoreChecks, restore, importData, profileKey };
}
