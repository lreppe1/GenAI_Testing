"use strict";

const fs   = require("fs");
const path = require("path");

const {
  generateCategories,
  generateProduct,
  generateCustomer,
  generateTransaction,
  generateEcommerceData,
  verifyGeneratedData,
} = require("./generateEcommerceData");

const TEST_DATA_DIR = "./test_data";

// ── Helpers ───────────────────────────────────────────────────────────────────
function cleanTestData() {
  if (fs.existsSync(TEST_DATA_DIR)) {
    fs.readdirSync(TEST_DATA_DIR).forEach(file => {
      fs.unlinkSync(path.join(TEST_DATA_DIR, file));
    });
    fs.rmdirSync(TEST_DATA_DIR);
  }
}

beforeEach(() => cleanTestData());
afterAll(()  => cleanTestData());

// ══════════════════════════════════════════════════════════════════════════════
//  PRODUCT GENERATION
// ══════════════════════════════════════════════════════════════════════════════
describe("Product Generation", () => {

  test("generateCategories should return an array of categories", () => {
    const categories = generateCategories();
    expect(Array.isArray(categories)).toBe(true);
    expect(categories.length).toBeGreaterThan(0);
    expect(categories).toContain("Smartphones");
  });

  test("generateProduct should create a valid product object", () => {
    const categories = generateCategories();
    const product    = generateProduct(categories);
    expect(product).toHaveProperty("productId");
    expect(product).toHaveProperty("name");
    expect(product).toHaveProperty("price");
    expect(product.price).toHaveProperty("regular");
    expect(product.price).toHaveProperty("discounted");
    expect(product.price.discounted).toBeLessThanOrEqual(product.price.regular);
    expect(categories).toContain(product.category);
  });

  test("product price.regular should be a positive number", () => {
    const categories = generateCategories();
    const product    = generateProduct(categories);
    expect(typeof product.price.regular).toBe("number");
    expect(product.price.regular).toBeGreaterThan(0);
  });

  test("product price.discount should be between 0 and 30", () => {
    const categories = generateCategories();
    const product    = generateProduct(categories);
    expect(product.price.discount).toBeGreaterThanOrEqual(0);
    expect(product.price.discount).toBeLessThanOrEqual(30);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
//  CUSTOMER GENERATION
// ══════════════════════════════════════════════════════════════════════════════
describe("Customer Generation", () => {

  test("generateCustomer should create a valid customer object", () => {
    const customer = generateCustomer();
    expect(customer).toHaveProperty("customerId");
    expect(customer).toHaveProperty("firstName");
    expect(customer).toHaveProperty("lastName");
    expect(customer).toHaveProperty("email");
    expect(customer.email).toContain("@");
    expect(customer).toHaveProperty("address");
    expect(customer.address).toHaveProperty("street");
    expect(customer.address).toHaveProperty("city");
  });

  test("customer email should be properly formatted", () => {
    const customer   = generateCustomer();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    expect(emailRegex.test(customer.email)).toBe(true);
  });

  test("customer should have valid preferences", () => {
    const customer     = generateCustomer();
    const validMethods = ["Credit Card", "PayPal", "Apple Pay", "Google Pay"];
    const validNotifs  = ["SMS", "Email", "Both", "None"];
    expect(validMethods).toContain(customer.preferences.preferredPaymentMethod);
    expect(validNotifs).toContain(customer.preferences.notifications);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
//  TRANSACTION GENERATION
// ══════════════════════════════════════════════════════════════════════════════
describe("Transaction Generation", () => {

  test("generateTransaction should create a valid transaction object", () => {
    const categories  = generateCategories();
    const products    = [generateProduct(categories)];
    const customers   = [generateCustomer()];
    const transaction = generateTransaction(customers, products);
    expect(transaction).toHaveProperty("transactionId");
    expect(transaction).toHaveProperty("orderId");
    expect(transaction).toHaveProperty("customerId");
    expect(transaction).toHaveProperty("items");
    expect(Array.isArray(transaction.items)).toBe(true);
  });

  test("transaction totals should be calculated correctly", () => {
    const categories  = generateCategories();
    const products    = [generateProduct(categories)];
    const customers   = [generateCustomer()];
    const transaction = generateTransaction(customers, products);
    const calculatedSubtotal = transaction.items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity, 0
    );
    expect(transaction.billing.subtotal).toBeCloseTo(calculatedSubtotal, 2);
    expect(transaction.billing.total).toBeCloseTo(
      transaction.billing.subtotal + transaction.billing.tax + transaction.billing.shippingCost, 2
    );
  });

  test("transaction customerId should match a valid customer", () => {
    const categories  = generateCategories();
    const products    = [generateProduct(categories)];
    const customers   = [generateCustomer()];
    const transaction = generateTransaction(customers, products);
    expect(transaction.customerId).toBe(customers[0].customerId);
  });

  test("transaction items should reference valid products", () => {
    const categories  = generateCategories();
    const products    = [generateProduct(categories)];
    const customers   = [generateCustomer()];
    const transaction = generateTransaction(customers, products);
    const productIds  = products.map(p => p.productId);
    transaction.items.forEach(item => {
      expect(productIds).toContain(item.productId);
    });
  });
});

// ══════════════════════════════════════════════════════════════════════════════
//  COMPLETE DATA GENERATION
// ══════════════════════════════════════════════════════════════════════════════
describe("Complete E-commerce Data Generation", () => {

  test("generateEcommerceData should create all required files", () => {
    generateEcommerceData(5, 10, 15);
    expect(fs.existsSync(TEST_DATA_DIR)).toBe(true);
    expect(fs.existsSync(`${TEST_DATA_DIR}/products.json`)).toBe(true);
    expect(fs.existsSync(`${TEST_DATA_DIR}/customers.json`)).toBe(true);
    expect(fs.existsSync(`${TEST_DATA_DIR}/transactions.json`)).toBe(true);
    expect(fs.existsSync(`${TEST_DATA_DIR}/summary.json`)).toBe(true);
  });

  test("generated data should have correct counts", () => {
    generateEcommerceData(5, 10, 15);
    const products     = JSON.parse(fs.readFileSync(`${TEST_DATA_DIR}/products.json`,     "utf-8"));
    const customers    = JSON.parse(fs.readFileSync(`${TEST_DATA_DIR}/customers.json`,    "utf-8"));
    const transactions = JSON.parse(fs.readFileSync(`${TEST_DATA_DIR}/transactions.json`, "utf-8"));
    expect(products.length).toBe(5);
    expect(customers.length).toBe(10);
    expect(transactions.length).toBe(15);
  });

  test("generated data should maintain referential integrity", () => {
    generateEcommerceData(5, 10, 15);
    const products     = JSON.parse(fs.readFileSync(`${TEST_DATA_DIR}/products.json`,     "utf-8"));
    const customers    = JSON.parse(fs.readFileSync(`${TEST_DATA_DIR}/customers.json`,    "utf-8"));
    const transactions = JSON.parse(fs.readFileSync(`${TEST_DATA_DIR}/transactions.json`, "utf-8"));
    const sample       = transactions[0];
    expect(customers.some(c => c.customerId === sample.customerId)).toBe(true);
    expect(products.some(p => p.productId  === sample.items[0].productId)).toBe(true);
  });

  test("summary should return correct counts", () => {
    const summary = generateEcommerceData(5, 10, 15);
    expect(summary.productsGenerated).toBe(5);
    expect(summary.customersGenerated).toBe(10);
    expect(summary.transactionsGenerated).toBe(15);
    expect(new Date(summary.timestamp).toString()).not.toBe("Invalid Date");
  });
});

// ══════════════════════════════════════════════════════════════════════════════
//  DATA VERIFICATION
// ══════════════════════════════════════════════════════════════════════════════
describe("Data Verification", () => {

  test("verifyGeneratedData should run without errors", () => {
    generateEcommerceData(5, 10, 15);
    expect(() => verifyGeneratedData()).not.toThrow();
  });
});
