const { faker } = require("@faker-js/faker");

function generateCustomer() {
  const firstName = faker.person.firstName();
  const lastName  = faker.person.lastName();

  return {
    // Personal Info
    customerId:     faker.string.uuid(),
    firstName,
    lastName,
    fullName:       `${firstName} ${lastName}`,
    email:          faker.internet.email({ firstName, lastName }).toLowerCase(),
    phone:          faker.phone.number({ style: "international" }),
    dateOfBirth:    faker.date.birthdate({ min: 18, max: 65, mode: "age" }).toISOString().split("T")[0],
    gender:         faker.person.sex(),
    profilePicture: faker.image.avatar(),

    // Account Info
    username:         faker.internet.username({ firstName, lastName }).toLowerCase(),
    password:         faker.internet.password({ length: 12, memorable: false }),
    accountCreatedAt: faker.date.past({ years: 3 }).toISOString(),
    lastLogin:        faker.date.recent({ days: 30 }).toISOString(),
    isVerified:       faker.datatype.boolean(),
    isActive:         faker.datatype.boolean({ probability: 0.9 }),

    // Shipping Address
    shippingAddress: {
      street:  faker.location.streetAddress(),
      city:    faker.location.city(),
      state:   faker.location.state(),
      zipCode: faker.location.zipCode(),
      country: faker.location.country(),
    },

    // Billing Address
    billingAddress: {
      street:  faker.location.streetAddress(),
      city:    faker.location.city(),
      state:   faker.location.state(),
      zipCode: faker.location.zipCode(),
      country: faker.location.country(),
    },

    // Payment Info
    paymentMethod: {
      type:       faker.helpers.arrayElement(["credit_card", "debit_card", "paypal", "apple_pay", "google_pay"]),
      cardNumber: faker.finance.creditCardNumber({ issuer: "visa" }),
      cardHolder: `${firstName} ${lastName}`,
      expiryDate: faker.date.future({ years: 4 }).toISOString().slice(0, 7).replace("-", "/"),
      cvv:        faker.finance.creditCardCVV(),
    },

    // Mobile Device Info
    device: {
      type:                     faker.helpers.arrayElement(["iOS", "Android"]),
      model:                    faker.helpers.arrayElement(["iPhone 15 Pro", "iPhone 14", "Samsung Galaxy S24", "Google Pixel 8", "OnePlus 12"]),
      appVersion:               faker.system.semver(),
      osVersion:                faker.helpers.arrayElement(["iOS 17.2", "iOS 16.5", "Android 14", "Android 13"]),
      pushNotificationsEnabled: faker.datatype.boolean(),
    },

    // Shopping Preferences
    preferences: {
      favoriteCategories:   faker.helpers.arrayElements(["Electronics", "Fashion", "Home & Kitchen", "Sports", "Beauty", "Books", "Toys", "Grocery"], { min: 1, max: 4 }),
      preferredLanguage:    faker.helpers.arrayElement(["en", "es", "fr", "de", "zh"]),
      currency:             faker.helpers.arrayElement(["USD", "EUR", "GBP", "CAD", "AUD"]),
      newsletterSubscribed: faker.datatype.boolean(),
    },

    // Order History Summary
    orderHistory: {
      totalOrders:    faker.number.int({ min: 0, max: 150 }),
      totalSpent:     parseFloat(faker.finance.amount({ min: 10, max: 5000, dec: 2 })),
      lastOrderDate:  faker.date.recent({ days: 90 }).toISOString().split("T")[0],
      loyaltyPoints:  faker.number.int({ min: 0, max: 10000 }),
      membershipTier: faker.helpers.arrayElement(["Bronze", "Silver", "Gold", "Platinum"]),
    },
  };
}

function generateCustomers(count = 5) {
  return Array.from({ length: count }, generateCustomer);
}

// ── Main ──────────────────────────────────────────────────────────────────────
const customers = generateCustomers(5);

console.log(`\n✅ Generated ${customers.length} Customer Test Records for Mobile eCommerce App\n`);
console.log("=".repeat(70));
console.log(JSON.stringify(customers, null, 2));
console.log("=".repeat(70));
console.log(`\n📊 Summary:`);
console.log(`   Total Customers   : ${customers.length}`);
console.log(`   Active Accounts   : ${customers.filter(c => c.isActive).length}`);
console.log(`   Verified Accounts : ${customers.filter(c => c.isVerified).length}`);
console.log(`   iOS Users         : ${customers.filter(c => c.device.type === "iOS").length}`);
console.log(`   Android Users     : ${customers.filter(c => c.device.type === "Android").length}`);
console.log(`   Gold / Platinum   : ${customers.filter(c => ["Gold", "Platinum"].includes(c.orderHistory.membershipTier)).length}\n`);
