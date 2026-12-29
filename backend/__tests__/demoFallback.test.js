const mongoose = require("mongoose");
const connectDB = require("../config/db");
const { getDbStatus, stopMemoryDb } = require("../config/db");
const { seedIfEmpty } = require("../utils/seedDatabase");
const Product = require("../models/Product");
const User = require("../models/User");

jest.setTimeout(60000);

describe("Demo database fallback", () => {
  const originalUri = process.env.MONGODB_URI;
  const originalFallback = process.env.DEMO_DB_FALLBACK;

  beforeAll(async () => {
    process.env.MONGODB_URI =
      "mongodb+srv://demo:demo@cluster0.i9ke73s.mongodb.net/fancy";
    process.env.DEMO_DB_FALLBACK = "true";
    await connectDB();
    await seedIfEmpty();
  });

  afterAll(async () => {
    await stopMemoryDb();
    process.env.MONGODB_URI = originalUri;
    process.env.DEMO_DB_FALLBACK = originalFallback;
  });

  test("starts a seeded memory database when Atlas is unreachable", async () => {
    const status = getDbStatus();
    expect(status.ready).toBe(true);
    expect(status.fallback).toBe(true);
    expect(await Product.countDocuments()).toBeGreaterThan(0);
    expect(await User.findOne({ email: "demo@example.com" })).toBeTruthy();
    expect(mongoose.connection.readyState).toBe(1);
  });
});
