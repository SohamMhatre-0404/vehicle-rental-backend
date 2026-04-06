// Backend/server.js
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const connectDB = require("./database"); // your DB connect file
const vehicleRoutes = require("./Routes/vehicleRoutes");
const authRoutes = require("./Routes/auth");
const bookingRoutes = require("./Routes/bookingRoutes");
const mapRoutes = require("./Routes/mapRoutes");
const feedbackRoutes = require("./Routes/feedbackRoutes");


const app = express();

/**
 * CORS - allow Vite dev origin and required headers/methods.
 * Note: we do NOT call app.options("*", ...) because some path-to-regexp versions parse '*' and throw.
 */
const corsOptions = {
  origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};
app.use(cors(corsOptions)); // this handles preflight and normal requests

// Body parsers
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Serve uploads (optional)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Connect DB
connectDB()
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err);
    process.exit(1);
  });

// Mount routes
app.use("/api/auth", authRoutes);
app.use("/api/vehicles", vehicleRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/maps", mapRoutes); 
app.use("/api/feedback", feedbackRoutes);

// Health
app.get("/", (req, res) => res.send("Vehicle Rental System Backend Running ✔"));

// 404
app.use((req, res, next) => res.status(404).json({ success: false, message: "Route not found" }));

// Error handler
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  const status = err.status || 500;
  res.status(status).json({ success: false, message: err.message || "Server error" });
});

// Start
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚗 Server running on port ${PORT}`));
