// Backend/database.js
const mongoose = require("mongoose");
require("dotenv").config();

const connectDB = async () => {
  try {
    // NOTE: don't pass deprecated options here
    await mongoose.connect(process.env.MONGO_URL);
    console.log("✅ MongoDB Connected Successfully");
  } catch (error) {
    console.error("❌ Database Connection Failed:", error);
    process.exit(1);
  }
};

module.exports = connectDB;
