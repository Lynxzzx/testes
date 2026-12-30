import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";

function loadTsModule(relPath) {
  const fullPath = path.resolve(process.cwd(), relPath);
  const src = fs.readFileSync(fullPath, "utf8");
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });
  const mod = { exports: {} };
  const fn = new Function("exports", "require", "module", outputText);
  fn(mod.exports, () => {
    throw new Error("Unexpected require in pure test module");
  }, mod);
  return mod.exports;
}

const {
  validatePaidCheckoutSession,
  classifyCheckoutPurchase,
  validateRenewalInvoice,
} = loadTsModule("src/lib/purchase-tracking.ts");

const { hasServerMarketingConsent, readConsentFromCookieHeader } = loadTsModule(
  "src/lib/consent-server.ts"
);

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

// 1. Sessões inválidas / manipuladas / outro usuário / não pagas / valor zero
test("Rejects missing session", () => {
  assert.deepEqual(validatePaidCheckoutSession(null, "u1"), {
    valid: false,
    reason: "missing_session",
  });
});

test("Rejects unpaid subscription session even if intended for active sub", () => {
  const res = validatePaidCheckoutSession(
    {
      id: "cs_test_unpaid",
      mode: "subscription",
      payment_status: "unpaid",
      amount_total: 3900,
      currency: "brl",
      metadata: { userId: "u1" },
    },
    "u1"
  );
  assert.equal(res.valid, false);
  assert.equal(res.reason, "payment_not_confirmed");
});

test("Rejects no_payment_required (e.g. free trial / 100% coupon)", () => {
  const res = validatePaidCheckoutSession(
    {
      id: "cs_test_trial",
      mode: "subscription",
      payment_status: "no_payment_required",
      amount_total: 0,
      currency: "brl",
      metadata: { userId: "u1" },
    },
    "u1"
  );
  assert.equal(res.valid, false);
});

test("Rejects zero-amount paid session", () => {
  const res = validatePaidCheckoutSession(
    {
      id: "cs_test_zero",
      mode: "payment",
      payment_status: "paid",
      amount_total: 0,
      currency: "brl",
      metadata: { userId: "u1" },
    },
    "u1"
  );
  assert.equal(res.valid, false);
  assert.equal(res.reason, "zero_or_invalid_amount");
});

test("Rejects spoofed session belonging to another user", () => {
  const res = validatePaidCheckoutSession(
    {
      id: "cs_test_foreign",
      mode: "payment",
      payment_status: "paid",
      amount_total: 3900,
      currency: "brl",
      metadata: { userId: "user_other" },
    },
    "user_me"
  );
  assert.equal(res.valid, false);
  assert.equal(res.reason, "owner_mismatch");
});

// 2. Compra válida e deduplicação determinística entre Pixel e CAPI
test("Accepts valid paid checkout session and produces deterministic eventId/eventKey", () => {
  const res = validatePaidCheckoutSession(
    {
      id: "cs_test_ok_123",
      mode: "subscription",
      payment_status: "paid",
      amount_total: 3900,
      currency: "brl",
      client_reference_id: "user_1",
    },
    "user_1"
  );
  assert.equal(res.valid, true);
  assert.equal(res.amount, 39);
  assert.equal(res.currency, "BRL");
  assert.equal(res.eventId, "stripe_purchase_cs_test_ok_123");
  assert.equal(res.eventKey, "stripe_checkout_cs_test_ok_123");
});

// 3. Diferenciação entre primeira assinatura, reassinatura e Pix avulso
test("Classifies first subscription vs resubscription", () => {
  assert.deepEqual(classifyCheckoutPurchase("subscription", false), {
    eventName: "Purchase",
    purchaseType: "first_subscription",
    isNewAcquisition: true,
  });
  assert.deepEqual(classifyCheckoutPurchase("subscription", true), {
    eventName: "Purchase",
    purchaseType: "resubscription",
    isNewAcquisition: false,
  });
});

test("Classifies first Pix vs repeat Pix", () => {
  assert.deepEqual(classifyCheckoutPurchase("payment", false), {
    eventName: "Purchase",
    purchaseType: "one_time_pix",
    isNewAcquisition: true,
  });
  assert.deepEqual(classifyCheckoutPurchase("payment", true), {
    eventName: "Purchase",
    purchaseType: "one_time_pix_renewal",
    isNewAcquisition: false,
  });
});

// 4. Renovação (invoice.paid) vs criação inicial (subscription_create)
test("Ignores subscription_create invoice to prevent double counting with checkout.session.completed", () => {
  const res = validateRenewalInvoice({
    id: "in_create_1",
    status: "paid",
    amount_paid: 3900,
    currency: "brl",
    billing_reason: "subscription_create",
  });
  assert.equal(res.valid, false);
  assert.equal(res.reason, "not_renewal_cycle");
});

test("Accepts real renewal invoice as SubscriptionRenewal (isNewAcquisition: false)", () => {
  const res = validateRenewalInvoice({
    id: "in_cycle_2",
    status: "paid",
    amount_paid: 3900,
    currency: "brl",
    billing_reason: "subscription_cycle",
  });
  assert.equal(res.valid, true);
  assert.equal(res.eventName, "SubscriptionRenewal");
  assert.equal(res.purchaseType, "subscription_renewal");
  assert.equal(res.isNewAcquisition, false);
  assert.equal(res.eventKey, "stripe_invoice_in_cycle_2");
});

// 5. Consentimento server-side (LGPD opt-in + opt-out prioritário)
test("Blocks marketing events when consent cookie is missing or essential", () => {
  assert.equal(readConsentFromCookieHeader(null), null);
  assert.equal(hasServerMarketingConsent({}), false);
  assert.equal(
    hasServerMarketingConsent({ cookieHeader: "foo=bar; propoz_consent=essential" }),
    false
  );
  // Opt-out no cookie sempre vence persistência antiga
  assert.equal(
    hasServerMarketingConsent({
      cookieHeader: "propoz_consent=essential",
      persistedConsent: "accepted",
      metadataConsent: "accepted",
    }),
    false
  );
});

test("Allows marketing events when explicitly accepted via cookie or webhook metadata/DB", () => {
  assert.equal(
    hasServerMarketingConsent({ cookieHeader: "foo=bar; propoz_consent=accepted" }),
    true
  );
  assert.equal(
    hasServerMarketingConsent({ cookieHeader: null, persistedConsent: "accepted" }),
    true
  );
  assert.equal(
    hasServerMarketingConsent({ cookieHeader: null, metadataConsent: "accepted" }),
    true
  );
});

console.log(`\nALL ${passed} SECURITY & TRACKING TESTS PASSED`);
void vm;
