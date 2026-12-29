import defaults from "./public.json";
import { createClient } from "@supabase/supabase-js";
import { reconcile } from "./merge.mjs";
const url = import.meta.env.VITE_SUPABASE_URL || defaults.url,
  key = import.meta.env.VITE_SUPABASE_ANON_KEY || defaults.key;
export const cloud = url && key ? createClient(url, key) : null;
export async function sync(options: any) {
  if (!cloud) throw Error("Sync not configured");
  const client = cloud;
  const { owner, world } = options;
  const {
    data: { user },
    error,
  } = await cloud.auth.getUser();
  if (error || user?.id !== owner) throw Error("Sign in again to sync.");
  const table = () => client.from("guide_profiles");
  return reconcile({
    ...options,
    async remote() {
      const { data, error } = await table()
        .select("revision,payload")
        .eq("owner", owner)
        .eq("world", world)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    async write(previous: string | undefined, payload: unknown) {
      const revision = crypto.randomUUID();
      const result = await (
        previous
          ? table()
              .update({ revision, payload })
              .eq("owner", owner)
              .eq("world", world)
              .eq("revision", previous)
          : table().insert({ owner, world, revision, payload })
      )
        .select("revision")
        .maybeSingle();
      if (result.error?.code === "23505") return false;
      if (result.error) throw result.error;
      return result.data?.revision === revision;
    },
  });
}
