import { creator, stop } from "./profile.js";
import { superadmin } from "./superadmin.js";
import { fonts } from "./config.js";
import { planCards, onboard } from "./auth.js";
import { CREATOR_INFO as author, plans, rates } from "./config.js";
import { pref, t, tr, preferences, regions, money } from "./i18n.js";
import { db, connect, state, read, write } from "./supabase-client.js";
import { account } from "./auth.js";
import { store, count, drawer } from "./store.js";
import { services } from "./services.js";
import { admin } from "./admin.js";
import { waves } from "./canvas-bg.js";
export const $ = (s) => document.querySelector(s);
export const esc = (x) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (k) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        k
      ],
  );
export const icon = (name) =>
  `<i data-lucide="${name}" aria-hidden="true"></i>`;
export const icons = () => window.lucide?.createIcons();
export const field = (key, label, type = "text", value = "", attrs = "") =>
  `<label>${label}<input name="${key}" id="${key}" type="${type}" value="${esc(value)}" maxlength="400" ${attrs.includes("optional") ? "" : "required"} ${attrs.replace("optional", "")}></label>`;
export function select(key, label, options, value) {
  const rows = Array.isArray(options)
    ? options.map((x) => [x, tr(x)])
    : Object.entries(options);
  return `<label>${label}<select id="${key}" name="${key}">${rows.map(([k, v]) => `<option value="${esc(k)}" ${k === value ? "selected" : ""}>${esc(v || t("Todos", "All"))}</option>`).join("")}</select></label>`;
}
const links = () =>
  `<a target="_blank" rel="noopener" href="legal/terminos.html">${t("Términos", "Terms")}</a> · <a target="_blank" rel="noopener" href="legal/privacidad.html">${t("Privacidad", "Privacy")}</a>`;
export const legal = () =>
  `<label class="toggle"><input type="checkbox" required name="consent"><span>${t("Acepto los términos y autorizo el tratamiento de mis datos según la política de privacidad.", "I accept the terms and authorize data processing under the privacy policy.")} ${links()}</span></label>`;
const page = () =>
  ["store", "services", "admin", "creador", "superadmin", "home"].includes(
    location.hash.slice(1),
  )
    ? location.hash.slice(1)
    : state.shared
      ? "store"
      : "home";
const white = () => state.data.white && ["store", "services"].includes(page());
export const credit = () =>
  white()
    ? ""
    : '<a href="#creador">Plataforma creada y operada por ShopiDa · Desarrollado por Daniel Fernando Cruz Rangel · Colombia</a>';
export const send = (text) =>
  /^[1-9][0-9]{7,14}$/.test(state.data.wa)
    ? `<a target="_blank" rel="noopener" class="primary" href="https://wa.me/${state.data.wa}?text=${encodeURIComponent(text)}">${t("Abrir WhatsApp", "Open WhatsApp")}</a>`
    : `<p>${t("El comercio aún no configuró WhatsApp.", "The merchant has not configured WhatsApp.")}</p>`;
let timer;
export function toast(message) {
  const node = $("#toast");
  clearTimeout(timer);
  ($("dialog[open]") || document.body).append(node);
  node.textContent = message;
  node.hidden = false;
  timer = setTimeout(() => (node.hidden = true), 4800);
}
export async function action(fn) {
  try {
    await fn();
  } catch (err) {
    toast(
      err.code === "23505"
        ? t("Horario ocupado", "Slot taken")
        : err.message || String(err),
    );
  }
}
export function submit(form, fn) {
  form.onsubmit = (ev) => {
    ev.preventDefault();
    if (form.dataset.busy) return;
    form.dataset.busy = "1";
    action(async () => {
      try {
        await fn(Object.fromEntries(new FormData(form)), ev.submitter);
      } finally {
        delete form.dataset.busy;
      }
    });
  };
}
export function close() {
  document.body.append($("#toast"));
  $("#toast").hidden = true;
  document.querySelectorAll("dialog").forEach((d) => {
    d.close();
    d.replaceChildren();
  });
}
export function modal(html, id = "modal") {
  close();
  const el = $("#" + id);
  el.innerHTML = `<button class="x" aria-label="${t("Cerrar", "Close")}">×</button>${html}`;
  el.querySelector(".x").onclick = close;
  el.oncancel = (ev) => {
    ev.preventDefault();
    close();
  };
  el.showModal();
  icons();
}
export function region(after) {
  const saved = [
    ...document.querySelectorAll(
      "section:not([hidden]) input,section:not([hidden]) select,section:not([hidden]) textarea, #drawer form input, #drawer select",
    ),
  ].map((x) => [
    x.closest("form")?.id,
    x.name,
    x.type === "checkbox" ? x.checked : x.value,
  ]);
  modal(
    `<h2>${t("Preferencias", "Preferences")}</h2><form>${select("locale", t("Idioma y región", "Language and region"), regions, pref.locale)}${select("currency", t("Moneda", "Currency"), Object.keys(rates), pref.currency)}<button class="primary">${t("Aplicar", "Apply")}</button></form>`,
  );
  submit($("#modal form"), (v) => {
    preferences(v.locale, v.currency);
    write("pref", pref);
    render();
    after?.();
    for (const [id, key, value] of saved) {
      const x = $(
        `${id ? "#" + id : after ? "#drawer" : "section:not([hidden])"} [name="${key}"]`,
      );
      if (!x || (x.type === "checkbox" && key === "consent")) continue;
      if (x.type === "checkbox") x.checked = value;
      else if (
        x.tagName !== "SELECT" ||
        [...x.options].some((o) => o.value === value)
      )
        x.value = value;
      x.dispatchEvent(new Event("input", { bubbles: true }));
    }
  });
}
function home(el) {
  const modules = [
    [
      "shopping-bag",
      "store",
      t("Catálogo, carrito y pedidos", "Catalog, cart and orders"),
    ],
    ["calendar-days", "services", t("Agenda de citas", "Appointments")],
    ["file-text", "services", t("Cotizaciones en PDF", "PDF quotes")],
  ];
  el.innerHTML = `<canvas aria-hidden="true"></canvas>
 <div class="hero">
 <div class="copy"><div class="eyebrow"><span></span>${t("Plataforma de comercio", "Commerce platform")}</div>
 <h1>${t("Tu negocio,", "Your business,")}<br>${t("en un solo", "all in one")}<br><em>${t("lugar.", "place.")}</em></h1>
 <p>${t("Vende productos, agenda citas y crea cotizaciones profesionales desde un solo panel.", "Sell products, schedule appointments and create professional quotes from one dashboard.")}</p>
 <div class="actions"><button class="primary" id="start">${state.user ? tr("admin") : t("Crear mi tienda", "Create my store")} ${icon("arrow-right")}</button><a class="btn" href="#store">${icon("store")} ${t("Ver tienda", "View store")}</a></div></div>
 <div class="art"><img src="commerce.svg" alt=""><div class="orbit">${modules.map(([i, k, l]) => `<a href="#${k}" aria-label="${l}">${icon(i)}</a>`).join("")}</div></div></div>
 <div class="strip">${modules.map(([i, k, l], n) => `<a href="#${k}"><b>${icon(i)}</b><div><strong>${[t("Tienda online", "Online store"), t("Reservas", "Bookings"), t("Cotizador Pro", "Pro quotes")][n]}</strong><small>${l}</small></div>${icon("arrow-up-right")}</a>`).join("")}</div>
 <div id="plans"></div>`;
  planCards();
  $("#start").onclick = () =>
    state.user ? location.assign("./#admin") : onboard();
}
function theme(d, active) {
  const style = document.documentElement.style;
  const color = (v, fallback) => (/^#[a-f0-9]{6}$/i.test(v) ? v : fallback);
  const ink = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return (n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 >
      150
      ? "#101113"
      : "#fafafa";
  };
  const bg = color(d.bg, "#09090b"),
    card = color(d.card, "#111114");
  document.body.dataset.custom = active && d.bg ? "yes" : "no";
  document.body.dataset.design = active ? d.design || "minimal" : "";
  for (const [key, value] of Object.entries({
    "shop-bg": bg,
    "shop-card": card,
    "shop-ink": ink(bg),
    "card-ink": ink(card),
    "shop-font": fonts.includes(d.font) ? d.font : "Inter",
  })) {
    if (active) style.setProperty("--" + key, value);
    else style.removeProperty("--" + key);
  }
}
export function render() {
  close();
  const p = page(),
    d = state.data;
  stop();
  theme(d, ["store", "services"].includes(p));
  document.body.dataset.view = p;
  document.title = white()
    ? d.name
    : "ShopiDa · " +
      (p === "creador"
        ? tr("creator")
        : p === "superadmin"
          ? "Super Admin"
          : tr(p));
  document.documentElement.style.setProperty(
    "--accent",
    ["store", "services"].includes(p) && /^#[0-9a-f]{6}$/i.test(d.accent)
      ? d.accent
      : "#66ecc3",
  );
  $(".brand").hidden = white();
  $("nav").innerHTML = [
    "home",
    "admin",
    "store",
    "services",
    ...(state.operator ? ["superadmin"] : []),
  ]
    .filter((k) => !white() || ["store", "services"].includes(k))
    .map(
      (k) =>
        `<a href="#${k}" ${k === p ? 'aria-current="page"' : ""}>${k === "superadmin" ? "Super Admin" : tr(k)}</a>`,
    )
    .join("");
  $("#tools").innerHTML =
    `<button id="region">${icon("globe")} ${pref.locale.slice(0, 2).toUpperCase()} · ${pref.currency} ${icon("chevron-down")}</button>${state.status !== "suspended" && d.shop && p === "store" ? `<button id="cart" aria-label="${t("Carrito", "Cart")}">${icon("shopping-cart")} ${count()}</button>` : ""}${white() ? "" : `<button id="account">${icon("user-round")} ${state.user ? t("Mi cuenta", "My account") : t("Iniciar sesión", "Sign in")}</button>`}`;
  $("#region").onclick = () => region();
  if ($("#account")) $("#account").onclick = () => account();
  if ($("#cart")) $("#cart").onclick = () => drawer();
  document.querySelectorAll("section").forEach((el) => {
    el.hidden = el.id !== p;
    el.replaceChildren();
  });
  const el = $("#" + p);
  if (state.status === "suspended" && ["store", "services"].includes(p))
    el.textContent = t("Tienda no disponible", "Store unavailable");
  else ({ home, store, admin, services, superadmin, creador: creator })[p](el);
  if (p === "admin" && db && !state.upgraded)
    el.insertAdjacentHTML(
      "afterbegin",
      "<small>ShopiDa · SQL pendiente / SQL pending · supabase-update.sql</small>",
    );

  if (state.id === "demo" && ["store", "services"].includes(p))
    el.insertAdjacentHTML(
      "afterbegin",
      `<small>DEMO · ${t("Los datos de prueba no se envían al comercio", "Test data is not sent to a merchant")}</small>`,
    );
  $("footer").innerHTML =
    credit() +
    `${white() ? "" : `<a href="mailto:${esc(author.email)}">${t("Soporte", "Support")}</a>`}<span>${links()}</span>`;
  waves($("#home canvas"));
  icons();
  if (!matchMedia("(prefers-reduced-motion:reduce)").matches)
    window.gsap?.from(el.children, {
      opacity: 0,
      y: 8,
      duration: 0.32,
      stagger: 0.035,
      clearProps: "all",
    });
}
document.addEventListener("pointermove", (ev) => {
  const card = ev.target.closest?.("#admin article");
  if (card) {
    const r = card.getBoundingClientRect();
    card.style.setProperty("--x", ev.clientX - r.left + "px");
    card.style.setProperty("--y", ev.clientY - r.top + "px");
  }
});
addEventListener("load", icons);
async function start() {
  const v = read("pref", {});
  preferences(v.locale, v.currency);
  await connect();
  if (db)
    db.auth.onAuthStateChange((event, session) => {
      if (
        (event === "SIGNED_OUT" && state.user) ||
        (event === "SIGNED_IN" &&
          state.user &&
          state.user.id !== session?.user?.id)
      )
        location.reload();
    });
  else
    addEventListener("storage", (ev) => {
      if (ev.key === "sd:session") location.reload();
    });
  addEventListener("afterprint", () => $("#print").replaceChildren());
  if (!v.currency) preferences(pref.locale, state.data.base);
  addEventListener("hashchange", () => {
    render();
    scrollTo(0, 0);
  });
  render();
}
start().catch((err) => {
  $("main").textContent = err.message;
  $("main").append(document.createElement("br"));
  const a = document.createElement("a");
  a.href = "https://shopida.netlify.app/";
  a.textContent = "ShopiDa";
  $("main").append(a);
});
