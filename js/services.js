import { areas, purchase } from "./payments.js";
import { items } from "./store.js";
function quoteFields(d) {
  const cart = items();
  return `<article><h2>${icon("package")} ${t("Cotizar compra", "Purchase quote")}</h2><form id="estimate">
 ${d.products
   .map((p, i) => {
     const qty = cart
       .filter((r) => r.id === p.id)
       .reduce((n, r) => n + r.qty, 0);
     return `<label class="row line"><span>${e(p.name)}<small>${money(convert(p.price, d.base))}</small></span>
 <input required type="number" min="0" max="${d.inventory === false ? 9999 : Number(p.stock)}" step="1" name="qty${i}" value="${qty}"></label>`;
   })
   .join("")}
 ${select("zone", t("Zona de envío", "Delivery area"), Object.fromEntries(areas(d).map((z, i) => [i, z.name])))}
 ${d.cod ? `<label class="toggle"><input type="checkbox" name="cod">${t("Contraentrega", "Cash on delivery")} (+${money(convert(d.codFee, d.base))})</label>` : ""}
 <div id="breakdown"></div>${contact()}
 <label>${t("Notas y variantes", "Notes and variants")}<textarea name="notes" maxlength="900">${e(
   cart
     .filter((r) => r.variant)
     .map((r) => r.product.name + " · " + r.qty + " × " + r.variant)
     .join("\n"),
 )}</textarea></label>
 ${legal()}
 <button class="primary" value="pdf">${t("Descargar cotización en PDF", "Download quote as PDF")}</button>
 <button value="wa">${t("Enviar resumen por WhatsApp", "Send summary via WhatsApp")}</button></form></article>`;
}
function estimate(form, d) {
  const v = form.elements;
  const rows = d.products
    .map((p, i) => ({
      id: p.id,
      name: p.name,
      qty: Number(v["qty" + i].value),
      unit: convert(p.price, d.base),
    }))
    .filter((r) => r.qty > 0);
  const bill = purchase(d, rows, v.zone.value, !!v.cod?.checked);
  const lines = [
    ...rows.map((r) => [
      r.name + " · " + r.qty + " × " + money(r.unit),
      r.qty * r.unit,
    ]),
    ["Subtotal", bill.subtotal],
    [t("Envío", "Delivery") + " · " + bill.zone, bill.shipping],
  ];
  if (bill.cod)
    lines.push([t("Contraentrega", "Cash on delivery"), bill.surcharge]);
  lines.push(["Total", bill.total]);
  $("#breakdown").innerHTML = lines
    .map(
      ([k, n]) =>
        `<div class="row line"><span>${e(k)}</span><strong>${money(n)}</strong></div>`,
    )
    .join("");
  return {
    ...bill,
    rows,
    summary: lines.map(([k, n]) => k + " · " + money(n)).join("\n"),
  };
}
import { state, record } from "./supabase-client.js";
import { money, t, tr, convert, pref } from "./i18n.js";
import {
  $,
  modal,
  esc as e,
  field,
  select,
  submit,
  legal,
  send,
  credit,
  icon,
} from "./app.js";
const contact = () =>
  field("name", tr("name")) +
  field("contact", "WhatsApp", "tel", "", 'pattern="[0-9]{8,15}"');
const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Bogota" }).format(
    new Date(),
  );
export function services(el) {
  const d = state.data,
    all = d.concepts;
  el.innerHTML = `<h1>${tr("services")}</h1><p>${e(d.name)}</p>`;
  const booking = d.agenda && all.length,
    quote = d.shop && d.quote && d.products.length;
  if (d.plan !== "pro" || (!booking && !quote)) {
    el.innerHTML += `<article>${t("Sin servicios disponibles", "No services available")}</article>`;
    return;
  }
  const options = () =>
    select(
      "concept",
      t("Servicio", "Service"),
      Object.fromEntries(
        all.map((s, i) => [
          i,
          `${s.name} · ${money(convert(s.price, d.base))} / ${tr(s.unit)}`,
        ]),
      ),
    );
  el.innerHTML += `<div class="grid2">
 ${
   booking
     ? `<article><h2>${icon("calendar-days")} ${t("Agenda de citas", "Appointments")}</h2>
 <form id="appointment">${options()}${contact()}
 ${field("date", t("Fecha", "Date"), "date", today(), `min="${today()}"`)}
 ${select(
   "time",
   t("Hora de Colombia · 60 min", "Colombia time · 60 min"),
   Array.from({ length: 10 }, (_, i) => String(i + 8).padStart(2, "0") + ":00"),
 )}
 ${legal()}<button class="primary">${t("Solicitar cita", "Request appointment")}</button></form></article>`
     : ""
 }
 ${quote ? quoteFields(d) : ""}</div>`;
  if (booking)
    submit($("#appointment"), async (v) => {
      const slot = new Date(v.date + "T" + v.time + ":00-05:00");
      if (slot <= new Date())
        throw Error(t("Selecciona una hora futura", "Select a future time"));
      const s = all[v.concept];
      const item = await record(
        "booking",
        {
          ...v,
          concept: s.name,
          unit: s.unit,
          price: convert(s.price, d.base),
          currency: pref.currency,
        },
        slot.toISOString(),
      );
      modal(
        `<h2>${t("Solicitud de cita", "Appointment request")}</h2><p>${e(s.name)} · ${v.date} · ${v.time} (CO)</p><small>${item.id}</small>${send(`${v.name} · ${s.name} · ${v.date} ${v.time} (CO)`)}`,
      );
    });
  if (!quote) return;
  const form = $("#estimate");
  const calc = () => estimate(form, d);
  form.oninput = calc;
  calc();
  submit(form, async (v, button) => {
    const result = calc();
    if (!result.total)
      throw Error(
        t("Selecciona al menos un producto", "Select at least one product"),
      );
    const item = await record("quote", { ...v, ...result });
    const ref = item.id.slice(0, 8).toUpperCase();
    const note = t(
      "Estimación sujeta a confirmación de envío y existencias.",
      "Estimate subject to shipping and stock confirmation.",
    );
    if (button?.value === "wa")
      return modal(
        `<h2>${tr("quote")} · ${ref}</h2><pre>${e(result.summary)}</pre>${send([d.name, ref, v.name, result.summary, v.notes, note].join("\n"))}`,
      );
    $("#print").innerHTML =
      `<h1>${e(d.name)}</h1><p>${e(d.slogan)} · ${e(d.wa)}</p><h2>${tr("quote")} N.º ${ref}</h2><p>${today()} · ${result.currency}</p><p>${t("Cliente", "Customer")} · ${e(v.name)} · ${e(v.contact)}</p>${$("#breakdown").innerHTML}<pre>${e(v.notes)}</pre><p>${note}</p>${credit()}`;
    window.print();
  });
}
