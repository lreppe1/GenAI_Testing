import { faker } from "@faker-js/faker";
import fs from "fs";

const ORDER_STATUSES   = ["PENDING", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"];
const PAYMENT_STATUSES = ["SUCCESS", "PENDING", "FAILED"];
const SHIPPING_METHODS = ["Standard", "Express", "Next Day"];
const PLATFORMS        = ["iOS", "Android"];
const DEVICE_MODELS    = ["iPhone 13", "iPhone 15 Pro", "Samsung S21", "Samsung Galaxy S24", "Google Pixel 8"];
const WALLET_PROVIDERS = ["PayPal", "Google Pay", "Apple Pay", "Amazon Pay"];

const getPaymentMethods = () => ({
  CREDIT_CARD: {
    type:       "CREDIT_CARD",
    cardNumber: faker.finance.creditCardNumber(),
    expiryDate: faker.date.future({ years: 4 }).toISOString().slice(0, 7),
    cardHolder: faker.person.fullName(),
  },
  DEBIT_CARD: {
    type:       "DEBIT_CARD",
    cardNumber: faker.finance.creditCardNumber(),
    expiryDate: faker.date.future({ years: 4 }).toISOString().slice(0, 7),
    bankName:   faker.company.name(),
  },
  UPI: {
    type:  "UPI",
    upiId: `${faker.internet.username()}@upi`,
  },
  WALLET: {
    type:           "WALLET",
    walletProvider: faker.helpers.arrayElement(WALLET_PROVIDERS),
  },
});

const generateTransaction = () => {
  const paymentMethods = getPaymentMethods();
  const paymentMethod  = faker.helpers.arrayElement(Object.values(paymentMethods));
  const orderStatus    = faker.helpers.arrayElement(ORDER_STATUSES);
  const itemCount      = faker.number.int({ min: 1, max: 5 });
  const orderDate      = faker.date.recent({ days: 90 });

  const items = Array.from({ length: itemCount }, () => ({
    productId:   faker.string.uuid(),
    productName: faker.commerce.productName(),
    quantity:    faker.number.int({ min: 1, max: 5 }),
    unitPrice:   parseFloat(faker.commerce.price({ min: 5, max: 500, dec: 2 })),
    category:    faker.commerce.department(),
  }));

  const subtotal     = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const tax          = subtotal * 0.08;
  const shippingCost = parseFloat(faker.commerce.price({ min: 10, max: 50, dec: 2 }));
  const total        = subtotal + tax + shippingCost;

  return {
    transactionId: faker.string.uuid(),
    orderId:       `ORD-${faker.string.alphanumeric({ length: 8, casing: "upper" })}`,
    customerId:    faker.string.uuid(),
    customerDetails: {
      name:  faker.person.fullName(),
      email: faker.internet.email().toLowerCase(),
      phone: faker.phone.number({ style: "international" }),
    },
    orderDate: orderDate.toISOString(),
    items,
    billing: {
      subtotal:     parseFloat(subtotal.toFixed(2)),
      tax:          parseFloat(tax.toFixed(2)),
      shippingCost: parseFloat(shippingCost.toFixed(2)),
      total:        parseFloat(total.toFixed(2)),
      currency:     "USD",
    },
    payment: {
      method:  paymentMethod.type,
      details: paymentMethod,
      status:  faker.helpers.arrayElement(PAYMENT_STATUSES),
      paidAt:  faker.date.between({ from: orderDate, to: new Date() }).toISOString(),
    },
    shipping: {
      address: {
        street:  faker.location.streetAddress(),
        city:    faker.location.city(),
        state:   faker.location.state(),
        zipCode: faker.location.zipCode(),
        country: faker.location.country(),
      },
      method:            faker.helpers.arrayElement(SHIPPING_METHODS),
      trackingNumber:    faker.string.alphanumeric({ length: 12, casing: "upper" }),
      estimatedDelivery: faker.date.future({ years: 1 }).toISOString(),
    },
    status: orderStatus,
    statusHistory: [
      { status: "PENDING",   timestamp: orderDate.toISOString(), comment: "Order placed successfully" },
      { status: orderStatus, timestamp: faker.date.between({ from: orderDate, to: new Date() }).toISOString(), comment: `Order ${orderStatus.toLowerCase()}` },
    ],
    metadata: {
      deviceInfo: {
        platform:    faker.helpers.arrayElement(PLATFORMS),
        deviceModel: faker.helpers.arrayElement(DEVICE_MODELS),
        ipAddress:   faker.internet.ipv4(),
      },
      userAgent: faker.internet.userAgent(),
      sessionId: faker.string.uuid(),
    },
  };
};

const generateTransactions = (count) => Array.from({ length: count }, generateTransaction);

const transactionData = generateTransactions(50);
fs.writeFileSync("transaction_test_data.json", JSON.stringify(transactionData, null, 2), "utf-8");

const byStatus  = ORDER_STATUSES.reduce((acc, s) => ({ ...acc, [s]: transactionData.filter(t => t.status === s).length }), {});
const byPayment = ["CREDIT_CARD", "DEBIT_CARD", "UPI", "WALLET"].reduce((acc, m) => ({ ...acc, [m]: transactionData.filter(t => t.payment.method === m).length }), {});
const totalAmt  = parseFloat(transactionData.reduce((sum, t) => sum + t.billing.total, 0).toFixed(2));

console.log(`\n✅ Generated ${transactionData.length} Transaction Test Records for Mobile eCommerce App\n`);
console.log("=".repeat(65));
console.log(`\n💰 Amount Summary:`);
console.log(`   Total Transaction Value : $${totalAmt}`);
console.log(`   Avg Transaction Value   : $${(totalAmt / transactionData.length).toFixed(2)}`);
console.log(`\n📊 By Order Status:`);
Object.entries(byStatus).filter(([, v]) => v > 0).forEach(([k, v]) => console.log(`   ${k.padEnd(15)}: ${v}`));
console.log(`\n💳 By Payment Method:`);
Object.entries(byPayment).filter(([, v]) => v > 0).forEach(([k, v]) => console.log(`   ${k.padEnd(15)}: ${v}`));
console.log(`\n📁 Saved to              : transaction_test_data.json\n`);
console.log("=".repeat(65));
