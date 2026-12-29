const dotenv = require("dotenv");
const connectDB = require("./config/db");
const { stopMemoryDb } = require("./config/db");
const { seedDatabase } = require("./utils/seedDatabase");

dotenv.config();

const seedData = async () => {
  try {
    await connectDB();
    const result = await seedDatabase({ reset: true });
    console.log("Product data seeded successfully!");
    console.log(`Admin login: ${result.adminEmail}`);
    console.log(`Customer login: ${result.customerEmail}`);
    console.log(`Products: ${result.products}`);
    await stopMemoryDb();
    process.exit(0);
  } catch (error) {
    console.error("Error seeding the data:", error);
    process.exit(1);
  }
};

seedData();
