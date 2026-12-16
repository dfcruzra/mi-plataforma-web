import test from "node:test";
import assert from "node:assert/strict";
import { amounts, gateways } from "../js/payments.js";
import { convert, money } from "../js/i18n.js";
import { plans } from "../js/config.js";
test("COP, USD, EUR", () => {
  assert.equal(convert(40000, "COP", "USD"), 10);
  assert.equal(convert(39600, "COP", "EUR"), 9);
  assert.match(money(22, "EUR"), /22,00/);
  assert.doesNotMatch(money(22, "COP"), /,00/);
  assert.deepEqual(
    Object.values(plans).map((p) => [p.COP, p.USD, p.EUR]),
    [
      [39000, 10, 9],
      [79000, 20, 18],
      [180000, 45, 42],
      [25000, 7, 6],
    ],
  );
});
for (const currency of ["COP", "USD", "EUR"])
  for (const plan of ["starter", "pro"])
    test(currency + plan, () => {
      for (const method of gateways(currency)) {
        const a = amounts(100000, currency, method, plan);
        assert.equal(a.amountInCents, 10000000);
        assert.equal(
          a.platformFee,
          method === "WhatsApp" ? 0 : plan === "starter" ? 1500 : 800,
        );
        assert.equal(a.netMerchantAmount + a.platformFee, a.totalAmount);
      }
      assert.throws(() =>
        amounts(10, currency, currency === "COP" ? "Stripe" : "Wompi", plan),
      );
    });
test("rounding", () => {
  const a = amounts(10.99, "USD", "Stripe", "pro");
  assert.equal(a.amountInCents, 1099);
  assert.equal(a.platformFee, 0.09);
  assert.equal(a.netMerchantAmount, 10.9);
});
