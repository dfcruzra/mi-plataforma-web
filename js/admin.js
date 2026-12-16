import {
  state,
  own,
  save,
  db,
  refresh,
  read,
  write,
  unwrap,
} from "./supabase-client.js";
import { money, t, tr, convert } from "./i18n.js";
import { account } from "./auth.js";
import {
  $,
  modal,
  esc as e,
  field as f,
  select,
  submit,
  icon,
  toast,
  render,
  action,
} from "./app.js";
const toggle = (key, title, data) =>
  `<label class="row toggle">${title}<input type="checkbox" name="${key}" ${data[key] ? "checked" : ""}></label>`;
const numeric = (key, title, n, step = ".01") =>
  f(key, title, "number", n, `min="0" max="1000000000" step="${step}"`);
export function admin(el) {
  if (!own()) {
    el.innerHTML = `<article><h1>${tr("admin")}</h1><p>${t("Accede a tu tienda para administrar el catálogo.", "Sign in to manage your catalog.")}</p><button class="primary" id="access">${state.user ? tr("admin") : t("Iniciar sesión", "Sign in")}</button></article>`;
    $("#access").onclick = () =>
      state.user ? location.assign("./#admin") : account();
    return;
  }
  const d = state.data;
  const names = {
    products: t("Productos", "Products"),
    concepts: t("Conceptos cotizables", "Quote items"),
  };
  const switches = {
    shop: "E-Commerce",
    agenda: t("Agenda de citas", "Appointments"),
    quote: t("Cotizador Pro", "Pro quotes"),
    white: t("Marca blanca", "White label"),
    Stripe: "Stripe",
    Wompi: "Wompi",
    MercadoPago: "MercadoPago",
    WhatsApp: "WhatsApp",
  };
  const group = (keys) => keys.map((k) => toggle(k, switches[k], d)).join("");
  const list = (k) =>
    `<article><div class="row"><h3>${names[k]}</h3><button data-list="${k}">${icon("plus")} ${t("Nuevo", "New")}</button></div>${d[k].map((p, i) => `<div class="row line"><span>${e(p.name)}<small>${money(p.price, d.base)} · ${p.unit ? e(tr(p.unit)) : e(p.stock)}</small></span><button data-list="${k}" data-i="${i}">${t("Editar", "Edit")}</button></div>`).join("")}</article>`;
  el.innerHTML = `<div class="row"><h1>${tr("admin")}</h1><small>${db ? "Supabase" : t("Solo local", "Local only")}</small></div>
 <form id="settings" class="grid2">
 <article><h3>${t("Identidad", "Identity")}</h3>${f("name", tr("name"), "text", d.name)}${f("slogan", t("Eslogan", "Tagline"), "text", d.slogan, "optional")}
 ${f("wa", "WhatsApp · 57…", "tel", d.wa, 'optional pattern="[1-9][0-9]{7,14}"')}
 <div class="grid2">${select("base", t("Moneda base", "Base currency"), ["COP", "USD", "EUR"], d.base)}${f("accent", t("Acento", "Accent"), "color", d.accent)}</div>
 <p>${t("Envío en", "Shipping in")} ${d.base}</p><div class="grid2">${numeric("shipping", t("Costo", "Cost"), d.shipping)}${numeric("free", t("Gratis desde", "Free above"), d.free)}</div>
 </article>
 <article><h3>${t("Módulos", "Modules")}</h3>${select("plan", "Plan", { starter: t("Emprendedor", "Starter"), pro: "Pro" }, d.plan)}
 ${group(["white", "shop", "agenda", "quote"])}<small>${t("Agenda y cotizador requieren Pro. Plan de prueba sin cobro.", "Appointments and quotes require Pro. Test plan without billing.")}</small>
 <h3>${t("Pagos", "Payments")}</h3>${group(["WhatsApp", "Wompi", "MercadoPago", "Stripe"])}
 <small>${t("Pasarelas en modo de prueba.", "Gateways in test mode.")}</small></article>
 <article class="wide row"><div><h3 id="preview"></h3><span id="tag"></span></div><button class="primary">${tr("save")}</button></article></form>
 <p>${db ? t("Enlace público", "Public link") : t("Vista local", "Local preview")} · <a href="?shop=${state.id}#store">${location.origin + location.pathname}?shop=${state.id}#store</a></p>
 <div class="grid2">${list("products")}${list("concepts")}</div>
 <article><div class="row"><h3>${t("Solicitudes recientes", "Recent requests")} (${state.events.length})</h3><button id="refresh">${icon("refresh-cw")} ${t("Actualizar", "Refresh")}</button></div>
 ${state.events.map((r, i) => `<details><summary>${e(tr(r.kind))} · ${e(r.payload.name)} · ${e(r.created_at.slice(0, 10))}</summary><pre>${e(JSON.stringify(r.payload, null, 2))}</pre><button data-remove="${i}">${t("Eliminar solicitud", "Delete request")}</button></details>`).join("")}</article>`;
  const form = $("#settings");
  form.oninput = () => {
    const p = form.elements;
    $("#preview").textContent = p.name.value;
    $("#preview").style.color = p.accent.value;
    $("#tag").textContent = p.slogan.value;
  };
  form.oninput();
  submit(form, async (v) => {
    const next = { ...d, ...v };
    for (const k in switches) next[k] = !!v[k];
    for (const k of ["free", "shipping"])
      next[k] = convert(v[k], d.base, v.base);
    for (const k in names)
      next[k] = d[k].map((p) => ({
        ...p,
        price: convert(p.price, d.base, v.base),
      }));
    if (Object.keys(names).some((k) => next[k].some((p) => !p.price)))
      throw Error(t("Precio demasiado bajo", "Price too low"));
    await save(next);
    render();
    toast(t("Cambios guardados", "Changes saved"));
  });
  el.querySelectorAll("[data-list]").forEach(
    (b) => (b.onclick = () => edit(b.dataset.list, +b.dataset.i)),
  );
  $("#refresh").onclick = () =>
    action(async () => {
      await refresh();
      render();
    });
  el.querySelectorAll("[data-remove]").forEach(
    (b) =>
      (b.onclick = () =>
        action(async () => {
          if (
            !confirm(
              t(
                "¿Eliminar y liberar el horario si corresponde?",
                "Delete and free slot if applicable?",
              ),
            )
          )
            return;
          const id = state.events[b.dataset.remove].id;
          if (db) unwrap(await db.from("requests").delete().eq("id", id));
          else
            write(
              "events:" + state.id,
              read("events:" + state.id, []).filter((x) => x.id !== id),
            );
          await refresh();
          render();
        })),
  );
}
function edit(k, i) {
  const d = state.data,
    p = d[k][i] || {},
    product = k === "products";
  modal(`<h2>${product ? t("Producto", "Product") : t("Concepto", "Item")}</h2><form>
 ${f("name", tr("name"), "text", p.name)}
 ${f("price", t("Precio", "Price") + " · " + d.base, "number", p.price, `min="${d.base === "COP" ? 1 : 0.01}" max="1000000000" step="${d.base === "COP" ? "1" : ".01"}"`)}
 ${product ? f("category", t("Categoría", "Category"), "text", p.category) + numeric("stock", "Stock", p.stock ?? 1, 1) + f("variants", t("Variantes con coma", "Comma-separated options"), "text", p.variants, "optional") + f("image", "URL · HTTPS", "url", p.image, 'optional pattern="https://.+"') + f("description", t("Descripción", "Description"), "text", p.description, "optional") : select("unit", t("Unidad", "Unit"), ["project", "hour", "m²"], p.unit)}
 <button class="primary">${tr("save")}</button>${p.id ? `<button type="button" id="del">${t("Eliminar", "Delete")}</button>` : ""}</form>`);
  const update = async (rows) => {
    await save({ ...d, [k]: rows });
    render();
  };
  submit($("#modal form"), (v) => {
    const rows = d[k].slice();
    rows[p.id ? i : rows.length] = {
      ...p,
      ...v,
      id: p.id || crypto.randomUUID(),
      price: +v.price,
      ...(product ? { stock: +v.stock } : {}),
    };
    return update(rows);
  });
  if (p.id)
    $("#del").onclick = () => {
      if (confirm(t("¿Eliminar?", "Delete?")))
        action(() => update(d[k].filter((x) => x.id !== p.id)));
    };
}
