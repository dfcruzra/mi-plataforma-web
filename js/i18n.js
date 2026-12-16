import { rates } from "./config.js";
export const regions = {
  "es-CO": "Español · Colombia",
  "es-419": "Español · LATAM",
  "en-US": "English · US",
  "en-IE": "English · EU",
};
export const pref = { locale: "es-CO", currency: "COP" };
export function preferences(locale, currency) {
  pref.locale = Object.hasOwn(regions, locale) ? locale : "es-CO";
  pref.currency = Object.hasOwn(rates, currency) ? currency : "COP";
  document.documentElement.lang = pref.locale;
}
export const t = (es, en) => (pref.locale.startsWith("es") ? es : en);
const dictionary = {
  home: ["Inicio", "Home"],
  admin: ["Panel", "Dashboard"],
  store: ["Tienda", "Store"],
  services: ["Servicios", "Services"],
  project: ["Proyecto", "Project"],
  hour: ["Hora", "Hour"],
  "m²": ["m²", "m²"],
  order: ["Pedido", "Order"],
  booking: ["Cita", "Booking"],
  quote: ["Cotización", "Quote"],
  name: ["Nombre", "Name"],
  email: ["Correo electrónico", "Email"],
  save: ["Guardar", "Save"],
  creator: ["Sobre el creador", "About the creator"],
};
export const tr = (k) =>
  Object.hasOwn(dictionary, k) ? t(...dictionary[k]) : k;
export const scale = (c) => (c === "COP" ? 1 : 100);
export function convert(n, from = "COP", to = pref.currency) {
  const x = (Number(n) * rates[from]) / rates[to];
  return Math.round((x + Number.EPSILON) * scale(to)) / scale(to);
}
export function money(value, c = pref.currency) {
  const digits = c === "COP" ? 0 : 2;
  return new Intl.NumberFormat(pref.locale, {
    style: "currency",
    currency: c,
    currencyDisplay: "code",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}
