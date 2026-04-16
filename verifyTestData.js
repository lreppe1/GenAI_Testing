const { faker } = require("@faker-js/faker");

// ── Import generator logic inline for verification ────────────────────────────
function generateCustomer() {
  const firstName = faker.person.firstName();
  const lastName  = faker.person.lastName();

  return {
    customerId:     faker.string.uuid(),
    firstName,
    lastName,
    email:          faker.internet.email({ firstName, lastName }).toLowerCase(),
    phone:          faker.phone.number({ style: "international" }),
    dateOfBirth:    faker.date.birthdate({ min: 18, max: 65, mode: "age" }).toISOString().split("T")[0],
    isVerified:     faker.datatype.boolean(),
    isActive:       faker.datatype.boolean({ probability: 0.9 }),
    shippingAddress: {
      street:  faker.location.streetAddress(),
      city:    faker.location.city(),
      state:   faker.location.state(),
      zipCode: faker.location.zipCode(),
      country: faker.location.country(),
    },
    paymentMethod: {
      type:       faker.helpers.arrayElement(["credit_card", "debit_card", "paypal", "apple_pay", "google_pay"]),
      cardNumber: faker.finance.creditCardNumber({ issuer: "visa" }),
      expiryDate: faker.date.future({ years: 4 }).toISOString().slice(0, 7).replace("-", "/"),
      cvv:        faker.finance.creditCardCVV(),
    },
    device: {
      type:       faker.helpers.arrayElement(["iOS", "Android"]),
      model:      faker.helpers.arrayElement(["iPhone 15 Pro", "iPhone 14", "Samsung Galaxy S24", "Google Pixel 8", "OnePlus 12"]),
      appVersion: faker.system.semver(),
    },
    orderHistory: {
      totalOrders:    faker.number.int({ min: 0, max: 150 }),
      totalSpent:     parseFloat(faker.finance.amount({ min: 10, max: 5000, dec: 2 })),
      loyaltyPoints:  faker.number.int({ min: 0, max: 10000 }),
      membershipTier: faker.helpers.arrayElement(["Bronze", "Silver", "Gold", "Platinum"]),
    },
  };
}

// ── Validation Rules ──────────────────────────────────────────────────────────
const VALID_PAYMENT_TYPES   = ["credit_card", "debit_card", "paypal", "apple_pay", "google_pay"];
const VALID_DEVICES         = ["iOS", "Android"];
const VALID_TIERS           = ["Bronze", "Silver", "Gold", "Platinum"];
const UUID_REGEX            = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_REGEX           = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX           = /^\+\d{7,15}$/;
const DATE_REGEX            = /^\d{4}-\d{2}-\d{2}$/;
const SEMVER_REGEX          = /^\d+\.\d+\.\d+$/;
const EXPIRY_REGEX          = /^\d{4}\/\d{2}$/;

function verifyCustomer(customer, index) {
  const errors = [];
  const label  = `Customer[${index}] (${customer.firstName} ${customer.lastName})`;

  // Personal
  if (!UUID_REGEX.test(customer.customerId))           errors.push("Invalid UUID");
  if (!customer.firstName || !customer.lastName)       errors.push("Missing name");
  if (!EMAIL_REGEX.test(customer.email))               errors.push("Invalid email");
  if (!PHONE_REGEX.test(customer.phone))               errors.push("Invalid phone");
  if (!DATE_REGEX.test(customer.dateOfBirth))          errors.push("Invalid dateOfBirth format");
  if (typeof customer.isVerified !== "boolean")        errors.push("isVerified must be boolean");
  if (typeof customer.isActive   !== "boolean")        errors.push("isActive must be boolean");

  // Address
  const addr = customer.shippingAddress;
  if (!addr || !addr.street || !addr.city || !addr.state || !addr.zipCode || !addr.country)
    errors.push("Incomplete shippingAddress");

  // Payment
  const pay = customer.paymentMethod;
  if (!VALID_PAYMENT_TYPES.includes(pay?.type))        errors.push(`Invalid payment type: ${pay?.type}`);
  if (!pay?.cardNumber)                                errors.push("Missing card number");
  if (!EXPIRY_REGEX.test(pay?.expiryDate))             errors.push("Invalid expiry date format");
  if (!pay?.cvv || pay.cvv.length < 3)                 errors.push("Invalid CVV");

  // Device
  if (!VALID_DEVICES.includes(customer.device?.type)) errors.push(`Invalid device type: ${customer.device?.type}`);
  if (!SEMVER_REGEX.test(customer.device?.appVersion)) errors.push("Invalid appVersion semver");

  // Order History
  const oh = customer.orderHistory;
  if (typeof oh?.totalOrders !== "number" || oh.totalOrders < 0)   errors.push("Invalid totalOrders");
  if (typeof oh?.totalSpent  !== "number" || oh.totalSpent  < 0)   errors.push("Invalid totalSpent");
  if (typeof oh?.loyaltyPoints !== "number")                        errors.push("Invalid loyaltyPoints");
  if (!VALID_TIERS.includes(oh?.membershipTier))                    errors.push(`Invalid membershipTier: ${oh?.membershipTier}`);

  return { label, passed: errors.length === 0, errors };
}

// ── Run Verification ──────────────────────────────────────────────────────────
const customers  = Array.from({ length: 5 }, generateCustomer);
const results    = customers.map((c, i) => verifyCustomer(c, i + 1));

const passed     = results.filter(r => r.passed);
const failed     = results.filter(r => !r.passed);

console.log("\n🔍 Verifying Generated Customer Test Data...\n");
console.log("=".repeat(60));

results.forEach(r => {
  if (r.passed) {
    console.log(`  ✅ PASS — ${r.label}`);
  } else {
    console.log(`  ❌ FAIL — ${r.label}`);
    r.errors.forEach(e => console.log(`       ⚠  ${e}`));
  }
});

console.log("=".repeat(60));
console.log(`\n📋 Verification Summary:`);
console.log(`   Total   : ${results.length}`);
console.log(`   Passed  : ${passed.length}`);
console.log(`   Failed  : ${failed.length}`);
console.log(failed.length === 0 ? "\n🎉 All records passed validation!\n" : "\n⚠️  Some records failed validation. Review errors above.\n");
