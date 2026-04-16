const fs = require("fs");

const CATEGORIES = {
  Electronics:     ["Smartphones", "Laptops", "Tablets", "Headphones", "Smartwatches", "Cameras"],
  Fashion:         ["Men's Clothing", "Women's Clothing", "Footwear", "Accessories", "Bags"],
  "Home & Kitchen":["Cookware", "Furniture", "Bedding", "Lighting", "Storage"],
  Sports:          ["Fitness Equipment", "Outdoor Gear", "Sportswear", "Cycling", "Yoga"],
  Beauty:          ["Skincare", "Haircare", "Makeup", "Fragrances", "Personal Care"],
  Books:           ["Fiction", "Non-Fiction", "Science", "Technology", "Self-Help"],
  Toys:            ["Action Figures", "Board Games", "Educational", "Outdoor Toys", "Puzzles"],
  Grocery:         ["Snacks", "Beverages", "Dairy", "Organic", "Frozen Foods"],
};

const VALID_CATEGORIES = [
  "Smartphones", "Tablets", "Accessories", "Wearables",
  "Audio Devices", "Mobile Cases", "Screen Protectors",
  "Chargers", "Power Banks", "Storage Devices"
];
const VALID_COLORS  = ["Black", "White", "Silver", "Gold", "Blue"];
const UUID_REGEX    = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SKU_REGEX     = /^[A-Z0-9]{8}$/;

// ── Validation Rules ──────────────────────────────────────────────────────────
function verifyProduct(p, index) {
  const errors = [];
  const label  = `Product[${index}] — "${p.name}"`;

  // Core
  if (!UUID_REGEX.test(p.productId))                                      errors.push("Invalid productId UUID");
  if (!SKU_REGEX.test(p.sku))                                             errors.push("Invalid SKU (expected 8 uppercase alphanumeric)");
  if (!p.name || p.name.trim().length < 3)                                errors.push("Product name too short");
  if (!p.description || p.description.trim().length < 5)                  errors.push("Description too short");
  if (!VALID_CATEGORIES.includes(p.category))                             errors.push(`Invalid category: ${p.category}`);
  if (!Array.isArray(p.tags) || p.tags.length === 0)                      errors.push("Tags must be a non-empty array");

  // Pricing (schema: price.regular, price.discount, price.currency)
  const pr = p.price;
  if (typeof pr?.regular !== "number" || pr.regular <= 0)                 errors.push("Invalid price.regular");
  if (typeof pr?.discount !== "number" || pr.discount < 0 || pr.discount > 100)
                                                                           errors.push("price.discount must be 0–100");
  if (pr?.currency !== "USD")                                              errors.push(`Invalid currency: ${pr?.currency}`);

  // Specifications
  const spec = p.specifications;
  if (!spec?.weight)                                                       errors.push("Missing weight");
  if (!spec?.dimensions?.length || !spec?.dimensions?.width || !spec?.dimensions?.height)
                                                                           errors.push("Incomplete dimensions");
  if (!VALID_COLORS.includes(spec?.color))                                 errors.push(`Invalid color: ${spec?.color}`);

  // Inventory (schema: inventory.inStock as number, inventory.warehouse as city, inventory.leadTime)
  const inv = p.inventory;
  if (typeof inv?.inStock !== "number" || inv.inStock < 0)                errors.push("Invalid inventory.inStock");
  if (!inv?.warehouse)                                                     errors.push("Missing warehouse");
  if (!inv?.leadTime)                                                      errors.push("Missing leadTime");

  // Ratings
  const rat = p.ratings;
  if (typeof rat?.average !== "number" || rat.average < 1 || rat.average > 5)
                                                                           errors.push("Rating average must be 1–5");
  if (typeof rat?.count !== "number" || rat.count < 0)                    errors.push("Invalid ratings.count");

  // Images
  if (!Array.isArray(p.images) || p.images.length < 2)                   errors.push("Must have at least 2 images");
  if (p.images?.some(img => !img.url))                                    errors.push("All images must have a url");

  // Features & Tags
  if (!Array.isArray(p.features) || p.features.length < 1)               errors.push("Features must be a non-empty array");

  // Dates
  if (!p.createdAt)                                                        errors.push("Missing createdAt");
  if (!p.updatedAt)                                                        errors.push("Missing updatedAt");
  if (typeof p.isActive !== "boolean")                                     errors.push("isActive must be boolean");

  return { label, passed: errors.length === 0, errors };
}

// ── Run ───────────────────────────────────────────────────────────────────────
if (!fs.existsSync("product_test_data.json")) {
  console.error("\n❌ product_test_data.json not found. Run: node generateProductData.js first.\n");
  process.exit(1);
}
const products = JSON.parse(fs.readFileSync("product_test_data.json", "utf-8"));
console.log(`\n📦 Loaded ${products.length} products from product_test_data.json`);
const results  = products.map((p, i) => verifyProduct(p, i + 1));
const passed   = results.filter(r => r.passed);
const failed   = results.filter(r => !r.passed);

console.log("\n🔍 Verifying Generated Product Test Data...\n");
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
console.log(`   Total Products Generated : ${products.length}`);
console.log(`   Total Verified           : ${results.length}`);
console.log(`   Passed                   : ${passed.length}`);
console.log(`   Failed                   : ${failed.length}`);
console.log(failed.length === 0
  ? "\n🎉 All product records passed validation!\n"
  : "\n⚠️  Some records failed validation. Review errors above.\n"
);
