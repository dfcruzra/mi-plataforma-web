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
    !gateways(currency).includes(method) ||
    !["starter", "pro"].includes(plan) ||
    units <= 0 ||
    !Number.isSafeInteger(units * 150)
  )
    throw Error("Invalid checkout");
  const fee =
    method === "WhatsApp" ? 0 : Math.round((units * plans[plan].bps) / 10000);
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
