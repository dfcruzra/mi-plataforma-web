import { db, state, read, write, unwrap } from "./supabase-client.js";
import { t, tr } from "./i18n.js";
import {
  modal,
  select,
  legal,
  field,
  submit,
  esc,
  $,
  toast,
  action,
} from "./app.js";
async function hash(password, salt) {
  const bytes = (s) => new TextEncoder().encode(s);
  const key = await crypto.subtle.importKey(
    "raw",
    bytes(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  return Array.from(
    new Uint8Array(
      await crypto.subtle.deriveBits(
        {
          name: "PBKDF2",
          salt: bytes(salt),
          iterations: 600000,
          hash: "SHA-256",
        },
        key,
        256,
      ),
    ),
  ).join(".");
}
export function account(register = false, setup = null) {
  if (register && !setup) return onboard();
  if (state.user) {
    modal(
      `<h2>${t("Mi cuenta", "My account")}</h2><p>${esc(state.user.email)}</p><a class="primary" href="./#admin">${tr("admin")}</a> <button id="logout">${t("Cerrar sesión", "Sign out")}</button>`,
    );
    $("#logout").onclick = () =>
      action(async () => {
        if (db) unwrap(await db.auth.signOut());
        else write("session", null);
        location.replace("./#home");
        location.reload();
      });
    return;
  }
  const title = t("Iniciar sesión", "Sign in"),
    create = t("Crear cuenta", "Sign up");
  modal(`${setup ? "<small>04 / 04 · " + esc(setup.name) + "</small>" : ""}<h2>${register ? create : title}</h2><p>${db ? "Supabase" : t("Pruebas locales en este navegador. Usa una contraseña de prueba.", "Local preview in this browser. Use a test password.")}</p><form>
 ${setup && !register ? t("Si ya tienes tienda, conservaremos su configuración.", "Existing store settings are preserved.") : ""}
 ${field("email", tr("email"), "email")}
 ${field("password", t("Contraseña · mínimo 8 caracteres", "Password · 8 characters minimum"), "password", "", 'minlength="8"')}
 ${register ? legal() : ""}
 <button class="primary">${register ? create : title}</button></form><button class="link" id="switch">${register ? title : create}</button>`);
  $("#switch").onclick = () => account(!register, setup);
  submit($("#modal form"), async ({ email, password }) => {
    email = email.trim().toLowerCase();
    if (db) {
      const result = unwrap(
        register
          ? await db.auth.signUp({
              email,
              password,
              options: {
                data: { shop: setup?.name, setup, consent: "2026-12-15" },
                emailRedirectTo:
                  location.origin + location.pathname + "?welcome=1",
              },
            })
          : await db.auth.signInWithPassword({ email, password }),
      );
      if (!result.session) {
        account();
        return toast(
          t(
            "Confirma el correo antes de entrar",
            "Confirm your email before signing in",
          ),
        );
      }
    } else {
      const k = "account:" + email;
      let user = read(k, null);
      if (register) {
        if (user)
          throw Error(t("Correo registrado", "Email already registered"));
        const id = safeUUID();
        user = {
          email,
          id,
          user_metadata: { shop: setup?.name, setup, consent: "2026-12-15" },
          digest: await hash(password, id),
        };
        write(k, user);
      } else if (!user || (await hash(password, user.id)) !== user.digest)
        throw Error(t("Datos incorrectos", "Invalid credentials"));
      write("session", {
        email,
        id: user.id,
        user_metadata: user.user_metadata,
      });
    }
    if (setup)
      sessionStorage.setItem("sd:onboarding", JSON.stringify({ email, setup }));
    location.replace("./#admin");
    location.reload();
  });
}
import { platform, rates, plans, slugify, safeUUID } from "./config.js";
import { pref, money } from "./i18n.js";
const plus = (k) => k === "setup" || k === "white";
const label = (k) =>
  ({
    starter: t("Emprendedor", "Starter"),
    pro: "Pro",
    setup: t("Montaje llave en mano", "Turnkey setup"),
    white: t("Marca blanca", "White label"),
  })[k];
const promo = () => t(platform.promo, platform.promoEN) || platform.promo;
const trial = () =>
  platform.trial
    ? `${platform.trial} ${t("días de prueba", "trial days")}`
    : "";
function details(k) {
  const p = plans[k];
  return `<h3>${label(k)}</h3><strong>${money(p[pref.currency])}</strong> · ${k === "setup" ? t("Pago único", "One time") : t("Al mes", "Monthly")}<p>${k === "setup" ? t("Configuración y carga inicial del catálogo.", "Setup and initial product import.") : k === "white" ? t("Oculta los créditos en la tienda y el PDF.", "Hide credits on the storefront and PDF.") : t("Sitio informativo o catálogo, inventario opcional y pedidos por WhatsApp al 0%.", "Basic website or catalog, optional stock and WhatsApp orders at 0%.") + (k === "pro" ? t(" Incluye agenda, cotizaciones PDF y dominio propio.", " Includes appointments, PDF quotes and custom domain.") : t(" Créditos de ShopiDa visibles.", " ShopiDa credits visible."))}</p>
 ${plus(k) ? "" : `<small>${t("Comisión en línea", "Online fee")} · ${p.bps / 100}%</small><small>${t("Anual", "Annual")} · ${money(12 * p[pref.currency])}</small><p>${esc([promo(), trial()].filter(Boolean).join(" · "))}</p>`}`;
}
export function planCards() {
  const el = $("#plans");
  el.innerHTML = `<h2>${esc(t(platform.headline, platform.headlineEN) || t("Planes y comisiones", "Plans and fees"))}</h2><p>${esc(t(platform.intro, platform.introEN))}</p><div class="plans">${Object.keys(
    plans,
  )
    .map(
      (k) =>
        `<button data-plan="${k}"><h3>${label(k)}</h3><strong>${money(plans[k][pref.currency])}</strong><small>${k === "setup" ? t("Pago único", "One time") : t("Al mes", "Monthly")}</small><span>${esc(plus(k) ? t("Complemento", "Add-on") : promo() || trial() || t("Ver detalles", "View details"))}</span></button>`,
    )
    .join("")}</div>`;
  el.querySelectorAll("[data-plan]").forEach(
    (b) =>
      (b.onclick = () => {
        const k = b.dataset.plan;
        modal(
          `${details(k)}<p>${t("Promociones solo para clientes nuevos. Los métodos en línea tienen costos adicionales. La selección se confirma con ShopiDa antes de cualquier cobro.", "Offers for new customers only. Processing fees are separate. ShopiDa confirms the subscription before billing.")}</p><button id="choose" class="primary">${state.user ? tr("admin") : t("Crear mi tienda", "Create my store")}</button>`,
        );
        $("#choose").onclick = () =>
          state.user
            ? location.assign("./#admin")
            : onboard({ plan: plus(k) ? "starter" : k });
      }),
  );
}
export function onboard(draft = {}, step = 1) {
  const next = t("Continuar", "Continue");
  const head = `<small>0${step} / 04 · ShopiDa</small>`;
  if (step === 1) {
    modal(
      head +
        `<h2>${t("¿Qué quieres crear?", "What will you build?")}</h2><form>
 ${selectSite(draft.site_type)}
 <label class="toggle"><input type="checkbox" name="inventory" ${draft.inventory === false ? "" : "checked"}>${t("Controlar stock del catálogo", "Track catalog stock")}</label>
 <button class="primary">${next}</button></form>`,
    );
    const type = $("#site_type");
    type.onchange = () => ($("#modal .toggle").hidden = type.value === "basic");
    type.onchange();
    submit($("#modal form"), (v) =>
      onboard(
        { ...draft, site_type: v.site_type, inventory: !!v.inventory },
        2,
      ),
    );
  } else if (step === 2) {
    modal(
      head +
        `<h2>${t("Elige tu plan", "Choose a plan")}</h2><form>${["starter", "pro"].map((k) => `<label class="offer"><input type="radio" name="plan" value="${k}" ${(draft.plan || "starter") === k ? "checked" : ""}><div>${details(k)}</div></label>`).join("")}
 ${select("period", t("Periodo", "Period"), { month: t("Mensual", "Monthly"), year: t("Anual", "Annual") }, draft.period)}
 <small>${t("Ofertas para clientes nuevos. Solicitud sin cobro. Pro requiere activación del operador.", "Offers for new customers. No charge. Pro requires operator activation.")}</small><button class="primary">${next}</button><button type="button" id="back">${t("Atrás", "Back")}</button></form>`,
    );
    $("#back").onclick = () => onboard(draft);
    submit($("#modal form"), (v) => onboard({ ...draft, ...v }, 3));
  } else {
    modal(
      head +
        `<h2>${t("Tu enlace", "Your link")}</h2><form>${field("shop", t("Nombre del negocio", "Business name"), "text", draft.name)}
 <small id="slug"></small><small>${t("Si ya existe, añadiremos un sufijo único.", "A unique suffix will be added if taken.")}</small>
 ${draft.plan === "pro" ? field("domain", t("Dominio propio opcional", "Optional custom domain"), "text", draft.domain, 'optional pattern="[a-zA-Z0-9.\\-]+[.][a-zA-Z]{2,}"') : ""}
 <button class="primary">${next}</button><button id="back" type="button">${t("Atrás", "Back")}</button></form>`,
    );
    const input = $("#shop");
    input.oninput = () =>
      ($("#slug").textContent =
        location.origin + "/?tienda=" + slugify(input.value));
    input.oninput();
    $("#back").onclick = () => onboard(draft, 2);
    submit($("#modal form"), (v) =>
      account(true, {
        ...draft,
        name: v.shop.trim(),
        slug: slugify(v.shop),
        domain: v.domain?.toLowerCase() || "",
      }),
    );
  }
}
export const selectSite = (v) =>
  select(
    "site_type",
    t("Tipo de sitio", "Website type"),
    {
      basic: t("Sitio web básico informativo", "Basic information website"),
      catalog: t("Catálogo / E-Commerce", "Catalog / E-Commerce"),
    },
    v || "catalog",
  );
