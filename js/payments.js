import { plans } from "./config.js";
import { scale } from "./i18n.js";
export const gateways = (c) =>
  c === "COP"
    ? ["Wompi", "MercadoPago", "WhatsApp"]
    : ["USD", "EUR"].includes(c)
      ? ["Stripe", "WhatsApp"]
      : [];
export function amounts(total, currency, method, plan) {
  const factor = scale(currency),
    units = Math.round(total * factor);
  if (
    !(gateways(currency).includes(method) || method === "COD") ||
    !["starter", "pro"].includes(plan) ||
    units <= 0 ||
    !Number.isSafeInteger(units * 10000)
  )
    throw Error("Invalid checkout");
  const fee = ["WhatsApp", "COD"].includes(method)
    ? 0
    : Math.round((units * plans[plan].bps) / 10000);
  const totalAmount = units / factor;
  return {
    currency,
    method,
    plan,
    totalAmount,
    amountInCents: Math.round(totalAmount * 100),
    platformFee: fee / factor,
    netMerchantAmount: (units - fee) / factor,
  };
}
import { convert, pref } from "./i18n.js";
export const areas = (d) => [
  { name: "Local", fee: d.shipping },
  ...(d.zones || []),
];
export function purchase(d, rows, zone = 0, cod = false, c = pref.currency) {
  const area = areas(d)[zone];
  if (!area || (cod && !d.cod)) throw Error("Invalid delivery");
  const round = (x) => convert(x, c, c);
  const subtotal = round(rows.reduce((sum, r) => sum + r.unit * r.qty, 0));
  const shipping =
    !subtotal || subtotal >= convert(d.free, d.base, c)
      ? 0
      : convert(area.fee, d.base, c);
  const surcharge = cod && subtotal ? convert(d.codFee || 0, d.base, c) : 0;
  return {
    zone: area.name,
    subtotal,
    shipping,
    surcharge,
    total: round(subtotal + shipping + surcharge),
    currency: c,
    cod,
  };
}
