import { createClient } from "@supabase/supabase-js";
const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const cloud = url && key ? createClient(url, key) : null;
export async function sync(world, local, restore) {
  const user = (await cloud.auth.getUser()).data.user;
  if (!user) throw Error("Sign in first.");
  const id = "sync:" + user.id + world;
  const table = () => cloud.from("guide_profiles");
  const { data, error } = await table()
    .select()
    .eq("world", world)
    .maybeSingle();
  if (error) throw error;
  const last = JSON.parse(localStorage.getItem(id) || "{}");
  if (data && last.revision !== data.revision) {
    if (
      last.stamp === local.stamp ||
      confirm(
        "Load the remote profile? Cancel to review before uploading this device.",
      )
    ) {
      await restore(data.payload);
      localStorage.setItem(
        id,
        JSON.stringify({ revision: data.revision, stamp: data.payload.stamp }),
      );
      return;
    }
    if (!confirm("Replace the remote profile with this device?"))
      throw Error("Sync cancelled.");
  }
  const revision = crypto.randomUUID(),
    row = { world, payload: local, revision };
  const res = await (
    data
      ? table().update(row).eq("world", world).eq("revision", data.revision)
      : table().insert(row)
  )
    .select()
    .single();
  if (res.error) throw res.error;
  localStorage.setItem(id, JSON.stringify({ revision, stamp: local.stamp }));
}
