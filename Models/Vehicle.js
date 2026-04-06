// Backend/Models/Vehicle.js
const mongoose = require("mongoose");

const vehicleSchema = new mongoose.Schema({
  category: { type: String, required: true }, // e.g. "Car", "Bike", "Bus"
  type: { type: String }, // e.g. "Sedan", "SUV", "Scooter", "Mini Bus"
  transmission: { type: String }, // e.g. "Manual", "Automatic", "CVT"
  name: { type: String, required: true },
  brand: { type: String },
  model: { type: String },
  seats: { type: Number, default: 4 },
  pricePerDay: { type: Number, required: true },
  description: { type: String },
  images: [{ type: String }],
  isAvailable: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Vehicle", vehicleSchema);
