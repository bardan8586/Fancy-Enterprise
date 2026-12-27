const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../server");
const connectDB = require("../config/db");
const { seedDatabase } = require("../utils/seedDatabase");

const mongoURI = "mongodb://127.0.0.1:27017/fancy_demo_test";

describe("Demo shopping flow", () => {
  beforeAll(async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || "test_jwt_secret_for_demo_flow";
    process.env.MONGODB_URI = mongoURI;
    process.env.NODE_ENV = "test";
    await connectDB();
    await seedDatabase({ reset: true });
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  });

  test("lists products, opens a product, logs in, and adds to cart", async () => {
    const list = await request(app).get("/api/products?limit=5").expect(200);
    expect(Array.isArray(list.body)).toBe(true);
    expect(list.body.length).toBeGreaterThan(0);

    const productId = list.body[0]._id;
    const detail = await request(app).get(`/api/products/${productId}`).expect(200);
    expect(detail.body._id).toBe(productId);

    const similar = await request(app).get(`/api/products/similar/${productId}`).expect(200);
    expect(Array.isArray(similar.body)).toBe(true);

    const login = await request(app)
      .post("/api/users/login")
      .send({ email: "demo@example.com", password: "Demo1234" })
      .expect(201);

    expect(login.body.token).toBeTruthy();
    expect(login.body.user.email).toBe("demo@example.com");

    const product = detail.body;
    const cart = await request(app)
      .post("/api/cart")
      .send({
        productId,
        quantity: 1,
        size: product.sizes[0],
        color: product.colors[0],
        userId: login.body.user._id,
      })
      .expect(201);

    expect(cart.body.products.length).toBe(1);
    expect(cart.body.totalPrice).toBeGreaterThan(0);
  });
});
