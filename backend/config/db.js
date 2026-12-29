const mongoose = require("mongoose");

let memoryServer = null;
let connectionInfo = {
  mode: "disconnected",
  fallback: false,
};

const allowDemoFallback = () => process.env.DEMO_DB_FALLBACK !== "false";

const configuredMongoURI = () => {
  if (process.env.LOCAL_MONGODB === "true") {
    return "mongodb://localhost:27017/ecommerce";
  }
  return process.env.MONGODB_URI;
};

const describeConfiguredDb = (mongoURI) =>
  mongoURI.includes("localhost") || mongoURI.includes("127.0.0.1")
    ? "local MongoDB"
    : "MongoDB Atlas";

async function connectConfiguredDb(mongoURI) {
  await mongoose.connect(mongoURI, {
    serverSelectionTimeoutMS: 8000,
  });
  connectionInfo = {
    mode: describeConfiguredDb(mongoURI),
    fallback: false,
  };
  console.log(`${connectionInfo.mode} connected successfully`);
  return connectionInfo;
}

async function connectMemoryDb() {
  const { MongoMemoryServer } = require("mongodb-memory-server");
  memoryServer = await MongoMemoryServer.create({
    instance: {
      dbName: "fancy_demo",
      args: ["--wiredTigerCacheSizeGB", "0.25"],
    },
  });
  await mongoose.connect(memoryServer.getUri());
  connectionInfo = {
    mode: "demo memory MongoDB",
    fallback: true,
  };
  console.log("Configured MongoDB unavailable. Using seeded demo memory database.");
  return connectionInfo;
}

const connectDB = async () => {
  const mongoURI = configuredMongoURI();

  if (mongoURI) {
    try {
      return await connectConfiguredDb(mongoURI);
    } catch (err) {
      if (!allowDemoFallback()) {
        throw err;
      }
      console.error("MongoDB connection failed:", err.message);
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
      }
    }
  } else if (!allowDemoFallback()) {
    throw new Error("MONGODB_URI is not defined in environment variables");
  }

  return connectMemoryDb();
};

const getDbStatus = () => ({
  ready: mongoose.connection.readyState === 1,
  ...connectionInfo,
});

const stopMemoryDb = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  connectionInfo = { mode: "disconnected", fallback: false };
};

module.exports = connectDB;
module.exports.connectDB = connectDB;
module.exports.getDbStatus = getDbStatus;
module.exports.stopMemoryDb = stopMemoryDb;
module.exports.allowDemoFallback = allowDemoFallback;
