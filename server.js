require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");

console.log("🔥 NEW BUILD RUNNING 🔥"); // 👈 ADD HERE

const connectDB = require("./database");
const vehicleRoutes = require("./Routes/vehicleRoutes");
const authRoutes = require("./Routes/auth");
const bookingRoutes = require("./Routes/bookingRoutes");
const mapRoutes = require("./Routes/mapRoutes");
const feedbackRoutes = require("./Routes/feedbackRoutes");

const app = express();

const corsOptions = {
  origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// TEST ROUTE 👇 (VERY IMPORTANT)
app.get("/test", (req, res) => {
  res.send("TEST WORKING ✅");
});

// Connect DB
connectDB()
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => {
    console.error("❌ MongoDB error:", err);
    process.exit(1);
  });

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/vehicles", vehicleRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/maps", mapRoutes);
app.use("/api/feedback", feedbackRoutes);

// Home
app.get("/", (req, res) => {
  res.send("Vehicle Rental System Backend Running ✔");
});

// 404
app.use((req, res) =>
  res.status(404).json({ success: false, message: "Route not found" })
);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚗 Server running on ${PORT}`));