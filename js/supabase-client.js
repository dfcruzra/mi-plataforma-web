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
import {
  safeUUID,
  slugify,
  platform,
  plans,
  rates,
  CREATOR_INFO,
  SUPERADMIN_EMAIL,
} from "./config.js";
export function applySettings(c = {}) {
  Object.assign(platform, c.platform);
  for (const k of Object.keys(plans)) Object.assign(plans[k], c.plans?.[k]);
  Object.assign(rates, c.rates);
  Object.assign(CREATOR_INFO, c.support);
}
export const publicLink = () =>
  location.origin +
  location.pathname +
  (state.slug ? "?tienda=" + state.slug : "?shop=" + state.id + "#store");
export function destination(loc) {
  const q = new URLSearchParams(loc.search),
    h = loc.hostname.toLowerCase();
  if (
    /^[a-z0-9-]+\.shopida\.com$/.test(h) &&
    !["www", "app"].includes(h.split(".")[0])
  )
    return ["slug", h.split(".")[0]];
  if (
    ![
      "localhost",
      "127.0.0.1",
      "[::1]",
      "shopida.com",
      "www.shopida.com",
      "app.shopida.com",
    ].includes(h) &&
    !h.endsWith(".netlify.app") &&
    !h.endsWith(".vercel.app") &&
    !/^\d+\./.test(h)
  )
    return ["custom_domain", h];
  return q.has("tienda")
    ? ["slug", q.get("tienda").toLowerCase()]
    : q.has("shop")
      ? ["id", q.get("shop")]
      : null;
}
export async function connect() {
  if (SUPABASE_URL || SUPABASE_KEY) {
    if (!SUPABASE_URL || !SUPABASE_KEY) throw Error("Supabase: URL + key");
    const { createClient } =
      await import("https://esm.sh/@supabase/supabase-js@2");
    db = createClient(SUPABASE_URL, SUPABASE_KEY);
    state.user = unwrap(await db.auth.getSession()).session?.user;
    const settings = await db
      .from("platform_settings")
      .select("config")
      .eq("id", 1)
      .maybeSingle();
    state.upgraded = !!settings.data;
    if (state.upgraded) {
      applySettings(settings.data.config);
      if (state.user?.email?.toLowerCase() === SUPERADMIN_EMAIL.toLowerCase())
        state.operator = unwrap(await db.rpc("is_shopida_admin")) === true;
    }
  } else state.user = read("session", null);
  const draft = JSON.parse(sessionStorage.getItem("sd:onboarding") || "null");
  sessionStorage.removeItem("sd:onboarding");
  const target = destination(location);
  state.shared = !!target;
  const [key, value] = target || ["id", state.user?.id];
  if (!value && !target) return;
  let id = key === "id" ? value : read("slug:" + value, null);
  let row = db
    ? unwrap(await db.from("shops").select("*").eq(key, value).maybeSingle())
    : read("store:" + id, null);
  if (!row && !target && state.user) {
    const meta = state.user.user_metadata || {},
      setup =
        (draft?.email === state.user.email ? draft?.setup : null) ||
        meta.setup ||
        {};
    const name = String(setup.name || meta.shop || "Mi tienda").slice(0, 100),
      site_type = setup.site_type === "basic" ? "basic" : "catalog";
    const requestedPlan = setup.plan === "pro" ? "pro" : "starter";
    const data = {
      ...structuredClone(demo),
      name,
      products: [],
      concepts: [],
      slogan: "",
      site_type,
      shop: site_type === "catalog",
      inventory: setup.inventory !== false,
      plan: db ? "starter" : requestedPlan,
      requestedPlan,
      period: setup.period === "year" ? "year" : "month",
      domainRequest: String(setup.domain || ""),
      trialDays: platform.trial,
    };
    const base = slugify(setup.slug || name);
    for (let i = 0; i < 6; i++) {
      const slug =
        i || ["admin", "www", "mail", "api", "app"].includes(base)
          ? base + "-" + safeUUID().slice(0, 6)
          : base;
      row = {
        id,
        data,
        revision: 0,
        ...(state.upgraded || !db ? { slug, site_type } : {}),
      };
      if (db) {
        const {revision: initialRevision,...insertable}=row;
        const result = await db.from("shops").insert(insertable);
        if (result.error?.code === "23505") {
          row = null;
          continue;
        }
        unwrap(result);
      } else {
        if (read("slug:" + slug, null)) {
          row = null;
          continue;
        }
        write("slug:" + slug, id);
        write("store:" + id, row);
      }
      if (!location.hash || location.hash === "#home")
        history.replaceState(null, "", "#admin");
      break;
    }
  }
  if (!row || (row.status === "suspended" && target))
    throw Error(t("Tienda no disponible", "Store unavailable"));
  Object.assign(state, row);
  if (!target && location.search.includes("welcome=1"))
    history.replaceState(null, "", "./#admin");
  if (row.plan)
    Object.assign(state.data, {
      plan: row.plan,
      white: row.white_label,
      shop: row.site_type === "catalog",
      site_type: row.site_type,
    });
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
  const row = {
    data,
    revision,
    ...(state.upgraded ? { site_type: data.site_type || "catalog" } : {}),
  };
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
    write("store:" + state.id, { ...row, id: state.id, slug: state.slug });
  }
  Object.assign(state, row);
}
export async function record(kind, payload, slot = null) {
  const item = {
    id: safeUUID(),
    shop: state.id,
    kind,
    slot,
    payload: { ...payload, consent: "2026-12-15", status: "pending" },
    created_at: new Date().toISOString(),
  };
  if (state.id === "demo") return item;
  if (db)
    unwrap(
      await db.from("requests").insert({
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
