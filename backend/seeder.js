const mongoose = require("mongoose");
const dotenv = require("dotenv");
const { seedDatabase } = require("./utils/seedDatabase");

dotenv.config();

const seedData = async () => {
  try {
    const mongoURI =
      process.env.LOCAL_MONGODB === "true"
        ? "mongodb://localhost:27017/ecommerce"
        : process.env.MONGODB_URI;

    if (!mongoURI) {
      throw new Error("MONGODB_URI is not defined in environment variables");
    }

    await mongoose.connect(mongoURI);
    const result = await seedDatabase({ reset: true });
    console.log("Product data seeded successfully!");
    console.log(`Admin login: ${result.adminEmail}`);
    console.log(`Customer login: ${result.customerEmail}`);
    console.log(`Products: ${result.products}`);
    process.exit(0);
  } catch (error) {
    console.error("Error seeding the data:", error);
    process.exit(1);
  }
};

seedData();
