import { state, read, write, record } from "./supabase-client.js";
import { money, t, tr, convert, pref } from "./i18n.js";
import { gateways, amounts, areas, purchase } from "./payments.js";
import {
  $,
  modal,
  esc as e,
  field,
  select,
  submit,
  icon,
  icons,
  legal,
  send,
  close,
  render,
  region,
} from "./app.js";
const key = () => "cart:" + state.id;
const price = (p) => convert(p.price, state.data.base);
export function items() {
  const cart = read(key(), []);
  return cart.flatMap((row) => {
    const product = state.data.products.find((p) => p.id === row.id);
    return product ? [{ ...row, product }] : [];
  });
}
export const count = () => items().reduce((n, r) => n + r.qty, 0);
function change(id, variant, n) {
  const cart = items().map(({ id, qty, variant }) => ({ id, qty, variant }));
  let r = cart.find((x) => x.id === id && x.variant === variant);
  if (!r) {
    r = { id, variant, qty: 0 };
    cart.push(r);
  }
  r.qty += n;
  write(
    key(),
    cart.filter((x) => x.qty > 0),
  );
  render();
  drawer();
}
const available = (p) =>
  state.data.inventory === false
    ? Infinity
    : p.stock -
      items()
        .filter((x) => x.id === p.id)
        .reduce((v, x) => v + x.qty, 0);
const image = (p) =>
  `<div class="stage">${p.image?.startsWith("https://") ? `<img alt="${e(p.name)}" referrerpolicy="no-referrer" src="${e(p.image)}">` : icon(["headphones", "watch", "backpack"].includes(p.icon) ? p.icon : "package")}</div>`;
export function store(el) {
  const d = state.data;
  el.innerHTML = `<h1>${e(d.name)}</h1><p>${e(d.slogan)}</p>`;
  if (!d.shop) {
    el.innerHTML += `<div class="grid2">${[
      ["about", t("Quiénes somos", "About")],
      ["story", t("Historia", "History")],
      ["offer", t("Servicios", "Services")],
      ["contactInfo", t("Contacto", "Contact")],
    ]
      .map(([key, label]) =>
        d[key]
          ? `<article><h2>${label}</h2><p style="white-space:pre-wrap">${e(d[key])}</p></article>`
          : "",
      )
      .join(
        "",
      )}</div>${d.wa ? send(t("Quiero más información", "Please send more information")) : ""} ${d.plan === "pro" && d.agenda ? `<a class="btn" href="#services">${tr("services")}</a>` : ""}`;
    return;
  }
  el.innerHTML += `<div class="grid2">${field("search", t("Buscar", "Search"), "search", "", "optional")}
 ${select("filter", t("Categoría", "Category"), ["", ...new Set(d.products.map((p) => p.category))], "")}</div><div id="catalog" class="grid3"></div>`;
  if (d.plan === "pro" && d.quote)
    el.insertAdjacentHTML(
      "beforeend",
      `<a href="#services" class="btn">${t("Cotizar compra y envío", "Get purchase and delivery quote")}</a>`,
    );
  const grid = () => {
    $("#catalog").innerHTML =
      d.products
        .map((p, i) =>
          ($("#filter").value && p.category !== $("#filter").value) ||
          !p.name.toLowerCase().includes($("#search").value.toLowerCase())
            ? ""
            : `<button class="card" data-p="${i}">${image(p)}<small>${e(p.category)}</small><h3>${e(p.name)}</h3><div class="row">${money(price(p))}${icon("arrow-up-right")}</div></button>`,
        )
        .join("") || t("Sin productos", "No products");
    icons();
    $("#catalog")
      .querySelectorAll("button")
      .forEach(
        (b) =>
          (b.onclick = () => {
            const p = d.products[b.dataset.p],
              variants =
                p.variants
                  ?.split(",")
                  .map((v) => v.trim())
                  .filter(Boolean) || [];
            modal(`${image(p)}<h2>${e(p.name)}</h2><p>${e(p.description)}</p><strong>${money(price(p))}</strong>
 <form>${variants.length ? select("variant", t("Variante", "Option"), variants) : ""}<button class="primary" ${available(p) <= 0 ? "disabled" : ""}>${available(p) > 0 ? t("Agregar al carrito", "Add to cart") : t("Sin existencias", "Out of stock")}</button></form>`);
            submit($("#modal form"), (v) => change(p.id, v.variant || "", 1));
          }),
      );
  };
  $("#search").oninput = $("#filter").onchange = grid;
  grid();
}
export function drawer(checkout = false) {
  const d = state.data,
    cart = items(),
    c = pref.currency;
  const rows = cart.map((r) => ({
    id: r.id,
    name: r.product.name,
    variant: r.variant,
    qty: r.qty,
    unit: price(r.product),
  }));
  const methods = gateways(c).filter((k) => d[k]);
  if (d.cod) methods.push("COD");
  const methodOptions = Object.fromEntries(
    methods.map((k) => [
      k,
      k === "COD" ? t("Contraentrega", "Cash on delivery") : k,
    ]),
  );
  const zoneOptions = Object.fromEntries(areas(d).map((a, i) => [i, a.name]));
  const valid = cart.every(
    (r) => available(r.product) >= 0 && price(r.product) > 0,
  );
  modal(
    `<h2>${checkout ? t("Finalizar compra", "Checkout") : t("Carrito", "Cart")}</h2><button id="currency">${icon("globe")} ${c}</button>
 ${rows.map((r, i) => `<div class="line"><strong>${e(r.name)} · ${e(r.variant)}</strong><div class="row"><span>${r.qty} × ${money(r.unit)}</span><div><button data-i="${i}" data-n="-1">−</button><button data-i="${i}" data-n="1" ${available(cart[i].product) <= 0 ? "disabled" : ""}>+</button></div></div></div>`).join("") || `<p>${t("Tu carrito está vacío", "Your cart is empty")}</p>`}
 ${
   cart.length
     ? `<div id="receipt"></div>
 ${d.plan === "pro" && d.quote ? `<a href="#services">${t("Cotizar carrito", "Quote cart")}</a>` : ""}
 ${
   !valid
     ? t("Revisa precios o existencias", "Check prices or stock")
     : !checkout
       ? `<button class="primary" id="checkout">${t("Continuar", "Continue")}</button>`
       : !methods.length
         ? t("Sin métodos disponibles", "No payment methods")
         : `<form>${field("name", tr("name"))}${field("contact", "WhatsApp", "tel", "", 'pattern="[0-9]{8,15}"')}
 ${field("address", t("Dirección y ciudad", "Address and city"))}
 ${select("zone", t("Zona de envío", "Delivery area"), zoneOptions)}${select("method", t("Método de pago", "Payment method"), methodOptions)}
 <small>${t("Prueba sin cobro. El comercio debe confirmar disponibilidad y envío.", "Test without charge. Availability and shipping require merchant confirmation.")}</small>${legal()}
 <button class="primary">${t("Crear pedido pendiente", "Create pending order")}</button></form>`
 }`
     : ""
 }`,
    "drawer",
  );
  function recalc() {
    const form = $("#drawer form");
    const receipt = purchase(
      d,
      rows,
      form?.elements.zone.value || 0,
      form?.elements.method.value === "COD",
      c,
    );
    if ($("#receipt"))
      $("#receipt").innerHTML =
        `<p class="row">Subtotal <span>${money(receipt.subtotal)}</span></p><p class="row">${t("Envío", "Delivery")} <span>${money(receipt.shipping)}</span></p>${receipt.cod ? `<p class="row">${t("Contraentrega", "Cash on delivery")} <span>${money(receipt.surcharge)}</span></p>` : ""}<h3 class="row">Total <span>${money(receipt.total)}</span></h3>`;
    return receipt;
  }
  if ($("#drawer form")) $("#drawer form").oninput = recalc;
  recalc();
  $("#currency").onclick = () => region(() => drawer(checkout));
  $("#drawer")
    .querySelectorAll("[data-n]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          const r = rows[b.dataset.i];
          change(r.id, r.variant, +b.dataset.n);
        }),
    );
  if ($("#checkout")) $("#checkout").onclick = () => drawer(true);
  if ($("#drawer form"))
    submit($("#drawer form"), async (v) => {
      const receipt = recalc(),
        total = receipt.total;
      const order = {
        ...v,
        rows,
        ...receipt,
        ...amounts(total, c, v.method, d.plan),
      };
      // Punto de integración en servidor: validar catálogo, stock, plan y destinatario de nuevo.
      // Stripe Connect: PaymentIntent amount=amountInCents, application_fee_amount en centavos, transfer_data.destination del comercio.
      // MercadoPago Split Payments: preferencia con marketplace_fee en pesos y OAuth del vendedor.
      // Wompi: generar referencia única y firma de integridad en servidor. Verificar webhooks antes de marcar pagado.
      const item = await record("order", order);
      write(key(), []);
      render();
      const summary = rows
        .map((r) => `${r.qty} × ${r.name} ${r.variant} · ${money(r.unit)}`)
        .join("\n");
      modal(
        `<h2>${t("Pendiente de pago", "Payment pending")}</h2><p>${item.id}</p><p>${money(total)} · ${t("No se realizó ningún cobro", "No payment was taken")}</p>${v.method === "WhatsApp" ? send(`${tr("order")} ${item.id}\n${v.name}\n${summary}\nTotal ${money(total)}`) : ""}`,
      );
    });
}
