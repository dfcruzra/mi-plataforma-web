import { db, state, unwrap, applySettings } from "./supabase-client.js";
import { platform, plans, rates, CREATOR_INFO } from "./config.js";
import { money, t } from "./i18n.js";
import {
  $,
  esc as e,
  field as f,
  select,
  submit,
  action,
  toast,
  icons,
  icon,
} from "./app.js";

const number = (key, label, value, max = 100000000, min = 0, step = ".01") =>
  f(key, label, "number", value, `min="${min}" max="${max}" step="${step}"`);
async function listAll() {
  const rows = [];
  for (;;) {
    const batch = unwrap(
      await db
        .from("shops")
        .select(
          "id,slug,plan,site_type,status,white_label,custom_domain,revision,name:data->>name,requested:data->>requestedPlan,domain:data->>domainRequest,period:data->>period",
        )
        .order("id")
        .range(rows.length, rows.length + 499),
    );
    if (!batch.length) return rows;
    rows.push(...batch);
  }
}
export function superadmin(el) {
  el.innerHTML = "<h2>ShopiDa</h2>";
  if (!db || !state.operator) {
    el.insertAdjacentHTML(
      "beforeend",
      `<p>${t("Acceso reservado al operador autorizado.", "Authorized operator only.")}</p>`,
    );
    return;
  }
  action(async () => {
    const [rows, metrics] = await Promise.all([
      listAll(),
      db.rpc("shopida_metrics").then(unwrap),
    ]);
    if (el.hidden) return;
    const stats = [
      [t("Tiendas", "Stores"), rows.length],
      [
        t("Activas", "Active"),
        rows.filter((s) => s.status === "active").length,
      ],
      [
        "Emprendedor / Pro",
        ["starter", "pro"]
          .map((p) => rows.filter((x) => x.plan === p).length)
          .join(" / "),
      ],
      [t("Solicitudes", "Requests"), metrics.requests],
      [t("Pedidos", "Orders"), metrics.orders],
      [
        t("Comisión estimada", "Estimated fee"),
        Object.entries(metrics.fees || { COP: 0 })
          .map(([c, n]) => money(n, c))
          .join(" · "),
      ],
    ];
    el.innerHTML = `<div class="row"><h1>ShopiDa</h1><button id="reloadStats">${icon("refresh-cw")} ${t("Actualizar", "Refresh")}</button></div>
 <div class="grid3">${stats.map(([k, n]) => `<article><small>${k}</small><h2>${e(n)}</h2></article>`).join("")}</div>
 <small>${t("Estimaciones sobre solicitudes pendientes, sin conciliación bancaria.", "Pending requests only. Estimates are not settled fees.")}</small>
 <article>${f("find", t("Buscar tiendas", "Search stores"), "search", "", "optional")}<div id="shops"></div></article>
 <h2>${t("Configuración global", "Platform settings")}</h2><form class="grid2" id="global">
 <article><h3>${t("Precios y promociones", "Pricing and promotions")}</h3>
 ${Object.keys(platform)
   .map((k) =>
     k === "trial"
       ? number(
           "trial",
           t("Días de prueba", "Trial days"),
           platform.trial,
           365,
           0,
           1,
         )
       : f(
           k,
           {
             headline: "Título ES",
             headlineEN: "Title EN",
             intro: "Descripción ES",
             introEN: "Description EN",
             promo: "Promoción ES",
             promoEN: "Promotion EN",
           }[k],
           "text",
           platform[k],
           "optional",
         ),
   )
   .join("")}</article>
 <article><h3>${t("Soporte y tasas", "Support and rates")}</h3>
 ${["nombre", "email", "whatsapp", "origen"].map((k) => f(k, k, k === "email" ? "email" : "text", k==="whatsapp"?CREATOR_INFO[k].replace(/[^0-9]/g,""):CREATOR_INFO[k], k === "whatsapp" ? 'optional pattern="[1-9][0-9]{7,14}"' : "")).join("")}
 ${Object.keys(rates)
   .map((k) => number(k, "COP / " + k, rates[k], 1000000, 0.01))
   .join("")}</article>
 ${Object.entries(plans)
   .map(
     ([k, p]) =>
       `<article><h3>${{ starter: "Emprendedor", pro: "Pro", setup: t("Montaje", "Setup"), white: t("Marca blanca", "White label") }[k]}</h3>${Object.keys(
         rates,
       )
         .map((c) =>
           number(
             k + c,
             c,
             p[c],
             100000000,
             c === "COP" ? 1 : 0.01,
             c === "COP" ? 1 : 0.01,
           ),
         )
         .join(
           "",
         )}${p.bps != null ? number(k + "fee", t("Comisión %", "Fee %"), p.bps / 100, 100) : ""}</article>`,
   )
   .join("")}
 <button class="primary wide">${t("Guardar configuración", "Save settings")}</button></form>`;
    $("#reloadStats").onclick = () => superadmin(el);
    const draw = () => {
      $("#shops").innerHTML = rows
        .map((s, i) =>
          [s.name, s.slug, s.domain]
            .join(" ")
            .toLowerCase()
            .includes($("#find").value.toLowerCase())
            ? `<form class="line" data-shop="${i}"><div class="row"><h3>${e(s.name)}</h3><a target="_blank" rel="noopener" href="?tienda=${e(s.slug)}">${e(s.slug)} ↗</a></div><small>${t("Solicitud", "Request")} · ${e(s.requested)} · ${e(s.period)} · ${e(s.domain)}</small><div class="grid2">
 ${select("plan", "Plan", { starter: "Emprendedor", pro: "Pro" }, s.plan)}
 ${select("status", t("Estado", "Status"), { active: t("Activa", "Active"), suspended: t("Suspendida", "Suspended") }, s.status)}
 ${f("domain", t("Dominio verificado en DNS", "DNS-verified domain"), "text", s.custom_domain, "optional")}
 <label class="toggle"><input name="white" type="checkbox" ${s.white_label ? "checked" : ""}>${t("Marca blanca", "White label")}</label></div>
 <button>${t("Aplicar a esta tienda", "Apply to this store")}</button></form>`
            : "",
        )
        .join("");
      el.querySelectorAll("[data-shop]").forEach((form) =>
        submit(form, async (v) => {
          const s = rows[form.dataset.shop];
          if (
            !confirm(
              t("¿Aplicar cambios a ", "Apply changes to ") + s.slug + "?",
            )
          )
            return;
          const patch = {
            plan: v.plan,
            white_label: !!v.white,
            status: v.status,
            custom_domain:
              v.plan === "pro" ? v.domain.trim().toLowerCase() || null : null,
            revision: s.revision + 1,
          };
          unwrap(
            await db
              .from("shops")
              .update(patch)
              .eq("id", s.id)
              .eq("revision", s.revision)
              .select("id")
              .single(),
          );
          if (s.id === state.id) return location.reload();
          superadmin(el);
        }),
      );
    };
    $("#find").oninput = draw;
    draw();
    icons();
    submit($("#global"), async (v) => {
      const config = {
        platform: {},
        rates: {},
        plans: structuredClone(plans),
        support: {},
      };
      for (const k in platform)
        config.platform[k] = k === "trial" ? +v[k] : v[k].trim();
      for (const k of ["nombre", "email", "whatsapp", "origen"])
        config.support[k] = v[k].trim();
      for (const c in rates) config.rates[c] = +v[c];
      for (const [k, p] of Object.entries(config.plans)) {
        for (const c in rates) p[c] = +v[k + c];
        if (p.bps != null) p.bps = Math.round(+v[k + "fee"] * 100);
      }
      unwrap(
        await db
          .from("platform_settings")
          .update({ config })
          .eq("id", 1)
          .select("id")
          .single(),
      );
      applySettings(config);
      toast(t("Configuración guardada", "Settings saved"));
    });
  });
}
