"use strict";

const assert = require("assert");
const fs     = require("fs");

// ── Constants ─────────────────────────────────────────────────────────────────
const VALID_ORDER_STATUSES   = ["PENDING", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"];
const VALID_PAYMENT_STATUSES = ["SUCCESS", "PENDING", "FAILED"];
const VALID_PAYMENT_METHODS  = ["CREDIT_CARD", "DEBIT_CARD", "UPI", "WALLET"];
const VALID_SHIPPING_METHODS = ["Standard", "Express", "Next Day"];
const VALID_PLATFORMS        = ["iOS", "Android"];
const VALID_WALLET_PROVIDERS = ["PayPal", "Google Pay", "Apple Pay", "Amazon Pay"];

const UUID_REGEX     = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ORDER_REGEX    = /^ORD-[A-Z0-9]{8}$/;
const EMAIL_REGEX    = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX    = /^\+\d{7,15}$/;
const ISO_REGEX      = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;
const UPI_REGEX      = /^[a-zA-Z0-9._-]+@upi$/;
const TRACKING_REGEX = /^[A-Z0-9]{12}$/;

// ── Validation Function ───────────────────────────────────────────────────────
function verifyTransaction(t, index) {
  const errors = [];
  const label  = `Transaction[${index}] — ${t.orderId} [${t.status}]`;

  // Core IDs
  if (!UUID_REGEX.test(t.transactionId))       errors.push("Invalid transactionId UUID");
  if (!ORDER_REGEX.test(t.orderId))            errors.push("Invalid orderId format (expected ORD-XXXXXXXX)");
  if (!UUID_REGEX.test(t.customerId))          errors.push("Invalid customerId UUID");

  // Customer Details
  const cd = t.customerDetails;
  if (!cd?.name || cd.name.trim().length < 2)  errors.push("Invalid customer name");
  if (!EMAIL_REGEX.test(cd?.email))            errors.push("Invalid customer email");
  if (!PHONE_REGEX.test(cd?.phone))            errors.push("Invalid customer phone");

  // Order Date
  if (!ISO_REGEX.test(t.orderDate))            errors.push("Invalid orderDate format");

  // Items
  if (!Array.isArray(t.items) || t.items.length < 1)
                                               errors.push("Items must be a non-empty array");
  t.items?.forEach((item, i) => {
    if (!UUID_REGEX.test(item.productId))      errors.push(`Item[${i + 1}] invalid productId UUID`);
    if (!item.productName)                     errors.push(`Item[${i + 1}] missing productName`);
    if (typeof item.quantity !== "number" || item.quantity < 1)
                                               errors.push(`Item[${i + 1}] invalid quantity`);
    if (typeof item.unitPrice !== "number" || item.unitPrice <= 0)
                                               errors.push(`Item[${i + 1}] invalid unitPrice`);
    if (!item.category)                        errors.push(`Item[${i + 1}] missing category`);
  });

  // Billing — use toFixed(2) comparison to avoid floating point issues
  const b = t.billing;
  if (typeof b?.subtotal !== "number" || b.subtotal <= 0)    errors.push("Invalid billing.subtotal");
  if (typeof b?.tax !== "number" || b.tax < 0)               errors.push("Invalid billing.tax");
  if (typeof b?.shippingCost !== "number" || b.shippingCost < 0)
                                                              errors.push("Invalid billing.shippingCost");
  if (typeof b?.total !== "number" || b.total <= 0)          errors.push("Invalid billing.total");
  const expectedTotal = parseFloat((b?.subtotal + b?.tax + b?.shippingCost).toFixed(2));
  if (b?.total !== expectedTotal)                             errors.push(`billing.total mismatch: expected ${expectedTotal}, got ${b?.total}`);
  if (b?.currency !== "USD")                                  errors.push(`Invalid currency: ${b?.currency}`);

  // Payment
  const p = t.payment;
  if (!VALID_PAYMENT_METHODS.includes(p?.method))            errors.push(`Invalid payment method: ${p?.method}`);
  if (!VALID_PAYMENT_STATUSES.includes(p?.status))           errors.push(`Invalid payment status: ${p?.status}`);
  if (!ISO_REGEX.test(p?.paidAt))                            errors.push("Invalid payment.paidAt date");

  // Payment Details
  const pd = p?.details;
  if (p?.method === "CREDIT_CARD" || p?.method === "DEBIT_CARD") {
    if (!pd?.cardNumber)                                      errors.push("Missing card number");
    if (!pd?.expiryDate)                                      errors.push("Missing card expiryDate");
  }
  if (p?.method === "CREDIT_CARD" && !pd?.cardHolder)        errors.push("Missing cardHolder for CREDIT_CARD");
  if (p?.method === "DEBIT_CARD"  && !pd?.bankName)          errors.push("Missing bankName for DEBIT_CARD");
  if (p?.method === "UPI" && !UPI_REGEX.test(pd?.upiId))     errors.push(`Invalid UPI ID: ${pd?.upiId}`);
  if (p?.method === "WALLET" && !VALID_WALLET_PROVIDERS.includes(pd?.walletProvider))
                                                              errors.push(`Invalid walletProvider: ${pd?.walletProvider}`);

  // Shipping
  const sh   = t.shipping;
  const addr = sh?.address;
  if (!addr?.street || !addr?.city || !addr?.state || !addr?.zipCode || !addr?.country)
                                                              errors.push("Incomplete shipping address");
  if (!VALID_SHIPPING_METHODS.includes(sh?.method))          errors.push(`Invalid shipping method: ${sh?.method}`);
  if (!TRACKING_REGEX.test(sh?.trackingNumber))              errors.push("Invalid trackingNumber format");
  if (!ISO_REGEX.test(sh?.estimatedDelivery))                errors.push("Invalid estimatedDelivery date");

  // Status
  if (!VALID_ORDER_STATUSES.includes(t.status))              errors.push(`Invalid order status: ${t.status}`);

  // Status History
  if (!Array.isArray(t.statusHistory) || t.statusHistory.length < 1)
                                                              errors.push("statusHistory must be a non-empty array");
  t.statusHistory?.forEach((h, i) => {
    if (!VALID_ORDER_STATUSES.includes(h.status))            errors.push(`statusHistory[${i + 1}] invalid status`);
    if (!ISO_REGEX.test(h.timestamp))                        errors.push(`statusHistory[${i + 1}] invalid timestamp`);
    if (!h.comment)                                          errors.push(`statusHistory[${i + 1}] missing comment`);
  });

  // Metadata
  const m = t.metadata;
  if (!VALID_PLATFORMS.includes(m?.deviceInfo?.platform))    errors.push(`Invalid platform: ${m?.deviceInfo?.platform}`);
  if (!m?.deviceInfo?.deviceModel)                           errors.push("Missing deviceModel");
  if (!m?.deviceInfo?.ipAddress)                             errors.push("Missing ipAddress");
  if (!m?.userAgent)                                         errors.push("Missing userAgent");
  if (!UUID_REGEX.test(m?.sessionId))                        errors.push("Invalid sessionId UUID");

  // Assert structure using Node assert (non-throwing, collected as errors)
  try { assert(t.transactionId,    "transactionId is required"); } catch (e) { errors.push(e.message); }
  try { assert(t.orderId,          "orderId is required"); }       catch (e) { errors.push(e.message); }
  try { assert(t.customerDetails,  "customerDetails is required"); } catch (e) { errors.push(e.message); }
  try { assert(t.items,            "items is required"); }         catch (e) { errors.push(e.message); }
  try { assert(t.billing,          "billing is required"); }       catch (e) { errors.push(e.message); }
  try { assert(t.payment,          "payment is required"); }       catch (e) { errors.push(e.message); }
  try { assert(t.shipping,         "shipping is required"); }      catch (e) { errors.push(e.message); }

  return { label, passed: errors.length === 0, errors };
}

// ── Run ───────────────────────────────────────────────────────────────────────
if (!fs.existsSync("transaction_test_data.json")) {
  console.error("\n❌ transaction_test_data.json not found. Run: node generateTransactionData.js first.\n");
  process.exit(1);
}

const transactions = JSON.parse(fs.readFileSync("transaction_test_data.json", "utf-8"));

// Assert top-level structure
assert(Array.isArray(transactions), "Data should be an array");
assert(transactions.length === 50,  "Should have 50 records");

const results = transactions.map((t, i) => verifyTransaction(t, i + 1));
const passed  = results.filter(r => r.passed);
const failed  = results.filter(r => !r.passed);

console.log(`\n📦 Loaded ${transactions.length} transactions from transaction_test_data.json`);
console.log(`\n🔍 Verifying Transaction Test Data...\n`);
console.log("=".repeat(65));

results.forEach(r => {
  if (r.passed) {
    console.log(`  ✅ PASS — ${r.label}`);
  } else {
    console.log(`  ❌ FAIL — ${r.label}`);
    r.errors.forEach(e => console.log(`       ⚠  ${e}`));
  }
});

console.log("=".repeat(65));
console.log(`\n📋 Verification Summary:`);
console.log(`   Total Transactions : ${transactions.length}`);
console.log(`   Passed             : ${passed.length}`);
console.log(`   Failed             : ${failed.length}`);
console.log(failed.length === 0
  ? `\n🎉 ${passed.length} out of ${transactions.length} tests passed!\n`
  : `\n⚠️  ${passed.length} out of ${transactions.length} tests passed. ${failed.length} failed. Review errors above.\n`
);
