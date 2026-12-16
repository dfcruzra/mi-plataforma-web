import { SUPABASE_URL, SUPABASE_KEY, demo } from "./config.js";
import { t } from "./i18n.js";
export let db = null;
export const state = {
  user: null,
  id: "demo",
  data: structuredClone(demo),
  revision: 0,
  events: [],
};
export const read = (k, d) =>
  JSON.parse(localStorage.getItem("sd:" + k) ?? "null") ?? d;
export const write = (k, v) =>
  localStorage.setItem("sd:" + k, JSON.stringify(v));
export function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}
export async function connect() {
  if (SUPABASE_URL || SUPABASE_KEY) {
    if (!SUPABASE_URL || !SUPABASE_KEY) throw Error("Supabase: URL + key");
    const { createClient } =
      await import("https://esm.sh/@supabase/supabase-js@2");
    db = createClient(SUPABASE_URL, SUPABASE_KEY);
    state.user = unwrap(await db.auth.getSession()).session?.user;
  } else state.user = read("session", null);
  const shared = new URLSearchParams(location.search).get("shop");
  state.id = shared || state.user?.id || "demo";
  if (state.id === "demo") return;
  let row = db
    ? unwrap(
        await db
          .from("shops")
          .select("data,revision")
          .eq("id", state.id)
          .maybeSingle(),
      )
    : read("store:" + state.id, null);
  if (!row && own()) {
    const data = {
      ...structuredClone(demo),
      name: state.user.user_metadata?.shop || "Mi tienda",
      products: [],
      concepts: [],
      slogan: "",
    };
    row = { data, revision: 0 };
    if (db) unwrap(await db.from("shops").insert({ id: state.id, data }));
    else write("store:" + state.id, row);
  }
  if (!row) throw Error(t("Tienda no disponible", "Store unavailable"));
  Object.assign(state, row);
  if (own()) await refresh();
}
export const own = () => state.user?.id === state.id;
export async function refresh() {
  if (!own()) return;
  state.events = db
    ? unwrap(
        await db
          .from("requests")
          .select("*")
          .eq("shop", state.id)
          .order("created_at", { ascending: false })
          .limit(100),
      )
    : read("events:" + state.id, []);
}
export async function save(data) {
  if (!own()) throw Error("401");
  const revision = state.revision + 1;
  const row = { data, revision };
  if (db)
    unwrap(
      await db
        .from("shops")
        .update(row)
        .eq("id", state.id)
        .eq("revision", state.revision)
        .select("revision")
        .single(),
    );
  else {
    if (read("store:" + state.id, {}).revision !== state.revision)
      throw Error(t("Recarga para ver los cambios", "Reload to see changes"));
    write("store:" + state.id, row);
  }
  Object.assign(state, row);
}
export async function record(kind, payload, slot = null) {
  const item = {
    id: crypto.randomUUID(),
    shop: state.id,
    kind,
    slot,
    payload: { ...payload, consent: "2026-12-15", status: "pending" },
    created_at: new Date().toISOString(),
  };
  if (state.id === "demo") return item;
  if (db)
    unwrap(
      await db
        .from("requests")
        .insert({
          id: item.id,
          shop: item.shop,
          kind,
          slot,
          payload: item.payload,
        }),
    );
  else {
    const list = read("events:" + state.id, []);
    if (slot && list.some((x) => x.slot === slot))
      throw Error(t("Horario ocupado", "Slot taken"));
    write("events:" + state.id, [item, ...list]);
  }
  if (own()) state.events.unshift(item);
  return item;
}
