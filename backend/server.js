const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const dotenv = require("dotenv");

dotenv.config();

const connectDB = require("./config/db");
const { getDbStatus } = require("./config/db");
const { seedIfEmpty } = require("./utils/seedDatabase");
const crypto = require("crypto");

const { errorHandler, notFound } = require("./middleware/errorHandler");
const {
  generalLimiter,
  securityHeaders,
  sanitizeInput,
} = require("./middleware/security");

const userRoutes = require("./routes/userRoutes");
const productRoutes = require("./routes/productRoutes");
const cartRoutes = require("./routes/cartRoutes");
const checkoutRoutes = require("./routes/checkoutRoutes");
const orderRoutes = require("./routes/orderRoutes");
const adminRoutes = require("./routes/adminRoutes");
const adminOrderRoutes = require("./routes/adminOrderRoutes");
const productAdminRoutes = require("./routes/productAdminRoutes");
const subscribeRoutes = require("./routes/subscribeRoute");
const uploadRoutes = require("./routes/uploadRoutes");

const app = express();
const path = require("path");

app.set("trust proxy", 1);
app.use(securityHeaders);

const normalizeOrigin = (value) =>
  String(value || "")
    .trim()
    .replace(/\/$/, "");

const allowedOrigins = () => {
  const configured = [
    process.env.FRONTEND_URL,
    ...(process.env.FRONTEND_URLS || "").split(","),
  ]
    .map(normalizeOrigin)
    .filter(Boolean);

  return [
    ...configured,
    "http://localhost:5173",
    "http://localhost:3000",
    "http://localhost:5174",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:3000",
  ];
};

app.use("/uploads", (req, res, next) => {
  const origin = normalizeOrigin(req.headers.origin);
  const origins = allowedOrigins();

  if (process.env.NODE_ENV === "production") {
    if (origin && origins.includes(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
    } else if (!origin) {
      res.setHeader("Access-Control-Allow-Origin", "*");
    }
  } else {
    res.setHeader("Access-Control-Allow-Origin", origin || "*");
  }

  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Credentials", "true");

  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }

  next();
}, express.static(path.join(__dirname, "uploads")));

if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
} else {
  app.use(morgan("combined"));
}

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin) {
      return callback(null, true);
    }

    const requestOrigin = normalizeOrigin(origin);
    const origins = allowedOrigins();

    if (process.env.NODE_ENV === "production") {
      if (!process.env.FRONTEND_URL && !process.env.FRONTEND_URLS) {
        console.error("FRONTEND_URL is required in production");
        return callback(new Error("Server misconfiguration: FRONTEND_URL not set"));
      }
      if (origins.includes(requestOrigin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    }

    if (origins.includes(requestOrigin)) {
      return callback(null, true);
    }

    if (
      requestOrigin.startsWith("http://localhost:") ||
      requestOrigin.startsWith("http://127.0.0.1:")
    ) {
      return callback(null, true);
    }

    callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
  optionsSuccessStatus: 200,
};
app.use(cors(corsOptions));

app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.set("Pragma", "no-cache");
  res.set("Expires", "0");
  next();
});

app.use(sanitizeInput);
app.use(generalLimiter);

const PORT = process.env.PORT || 3000;

app.get("/", (req, res) => {
  res.send("Welcome to Fancy API!");
});

app.get("/health", (req, res) => {
  const db = getDbStatus();
  res.status(db.ready ? 200 : 503).json({
    success: db.ready,
    message: db.ready ? "Server is healthy" : "Database is not connected",
    database: db.mode,
    demoFallback: db.fallback,
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
  });
});

app.use("/api/users", userRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/checkout", checkoutRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/admin/orders", adminOrderRoutes);
app.use("/api/admin/products", productAdminRoutes);
app.use("/api/subscribe", subscribeRoutes);
app.use("/api/upload", uploadRoutes);

app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
  try {
    const db = await connectDB();
    if (!process.env.JWT_SECRET) {
      if (db.fallback) {
        process.env.JWT_SECRET = crypto.randomBytes(32).toString("hex");
        console.warn("JWT_SECRET missing; generated a temporary demo secret");
      } else {
        console.error("JWT_SECRET is not defined in environment variables");
        process.exit(1);
      }
    }
    if (process.env.SEED_ON_START === "true" || db.fallback) {
      const seedResult = await seedIfEmpty();
      if (seedResult.seeded) {
        console.log(`Seeded empty catalog with ${seedResult.products} products`);
      }
    }
  } catch (err) {
    console.error("MongoDB connection failed", err);
    process.exit(1);
  }

  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`
Server running in ${process.env.NODE_ENV || "development"} mode
URL: http://0.0.0.0:${PORT}
Health check: http://0.0.0.0:${PORT}/health
Started at: ${new Date().toISOString()}
  `);
  });

  process.on("SIGTERM", () => {
    console.log("SIGTERM received. Shutting down gracefully...");
    server.close(() => {
      console.log("Process terminated");
    });
  });

  process.on("SIGINT", () => {
    console.log("SIGINT received. Shutting down gracefully...");
    server.close(() => {
      console.log("Process terminated");
    });
  });
};

if (require.main === module) {
  startServer();
}

module.exports = app;
