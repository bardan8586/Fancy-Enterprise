const mongoose = require("mongoose");

const connectDB = async () => {
  const mongoURI =
    process.env.LOCAL_MONGODB === "true"
      ? "mongodb://localhost:27017/ecommerce"
      : process.env.MONGODB_URI;

  if (!mongoURI) {
    throw new Error("MONGODB_URI is not defined in environment variables");
  }

  await mongoose.connect(mongoURI);
  const dbName =
    mongoURI.includes("localhost") || mongoURI.includes("127.0.0.1")
      ? "local MongoDB"
      : "MongoDB Atlas";
  console.log(`${dbName} connected successfully`);
};

module.exports = connectDB;
