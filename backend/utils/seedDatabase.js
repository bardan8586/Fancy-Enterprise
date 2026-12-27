const Product = require("../models/Product");
const User = require("../models/User");
const Cart = require("../models/Cart");
const products = require("../data/expandedProducts");

const DEMO_ADMIN = {
  name: "Admin User",
  email: "admin@example.com",
  password: "123456",
  role: "admin",
};

const DEMO_CUSTOMER = {
  name: "Demo Shopper",
  email: "demo@example.com",
  password: "Demo1234",
  role: "customer",
};

async function seedDatabase({ reset = true } = {}) {
  if (reset) {
    await Product.deleteMany();
    await User.deleteMany();
    await Cart.deleteMany();
  }

  let adminUser = await User.findOne({ email: DEMO_ADMIN.email });
  if (!adminUser) {
    adminUser = await User.create(DEMO_ADMIN);
  }

  let customer = await User.findOne({ email: DEMO_CUSTOMER.email });
  if (!customer) {
    customer = await User.create(DEMO_CUSTOMER);
  }

  const productCount = await Product.countDocuments();
  if (productCount === 0) {
    const sampleProducts = products.map((product) => ({
      ...product,
      user: adminUser._id,
      isPublished: true,
    }));
    await Product.insertMany(sampleProducts);
  }

  return {
    adminEmail: DEMO_ADMIN.email,
    customerEmail: DEMO_CUSTOMER.email,
    products: await Product.countDocuments(),
  };
}

async function seedIfEmpty() {
  const productCount = await Product.countDocuments();
  if (productCount > 0) {
    return { seeded: false, products: productCount };
  }
  const result = await seedDatabase({ reset: false });
  return { seeded: true, ...result };
}

module.exports = {
  seedDatabase,
  seedIfEmpty,
  DEMO_ADMIN,
  DEMO_CUSTOMER,
};
