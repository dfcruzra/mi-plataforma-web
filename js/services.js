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
  if (d.plan !== "pro" || (!d.agenda && !d.quote) || !all.length) {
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
   d.agenda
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
 ${
   d.quote
     ? `<article><h2>${icon("file-text")} ${t("Cotizador Pro", "Pro quotes")}</h2>
 <form id="estimate">${options()}${contact()}
 ${field("qty", t("Cantidad o tamaño", "Quantity or size"), "number", 1, 'min="0.01" step="0.01" max="10000"')}
 <label class="toggle"><input type="checkbox" name="extra">${t("Revisión adicional", "Extra revision")} (+10%)</label>
 <label class="toggle"><input type="checkbox" name="urgent">${t("Urgencia", "Rush")} (+20%)</label>
 <label>${t("Notas", "Notes")}<textarea name="notes" maxlength="900"></textarea></label>
 <div id="breakdown"></div>${legal()}
 <button class="primary" value="pdf">${t("Descargar cotización en PDF", "Download quote as PDF")}</button>
 <button value="wa">${t("Enviar resumen por WhatsApp", "Send summary via WhatsApp")}</button></form></article>`
     : ""
 }</div>`;
  if (d.agenda)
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
  if (!d.quote) return;
  const form = $("#estimate");
  function calc() {
    const v = form.elements,
      s = all[v.concept.value],
      c = pref.currency;
    const round = (n) => convert(n, c),
      price = convert(s.price, d.base),
      base = round(price * Number(v.qty.value)),
      extra = v.extra.checked ? round(base * 0.1) : 0,
      urgent = v.urgent.checked ? round(base * 0.2) : 0,
      total = round(base + extra + urgent);
    const rows = [
      [
        s.name + " · " + v.qty.value + " " + tr(s.unit) + " × " + money(price),
        base,
      ],
      [t("Extras", "Extras"), extra],
      [t("Urgencia", "Rush"), urgent],
      ["Total", total],
    ];
    $("#breakdown").innerHTML = rows
      .map(
        ([k, n]) =>
          `<div class="row line"><span>${e(k)}</span><strong>${money(n)}</strong></div>`,
      )
      .join("");
    return {
      concept: s.name,
      price,
      base,
      extra,
      urgent,
      total,
      currency: c,
      summary: rows.map(([k, n]) => k + " · " + money(n)).join("\n"),
    };
  }
  form.oninput = calc;
  calc();
  submit(form, async (v, button) => {
    const result = calc();
    if (!result.total) throw Error(t("Valor demasiado bajo", "Value too low"));
    const item = await record("quote", { ...v, ...result });
    const ref = item.id.slice(0, 8).toUpperCase();
    const note = t(
      "Estimación sujeta a confirmación del alcance y disponibilidad.",
      "Estimate subject to scope and availability confirmation.",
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
