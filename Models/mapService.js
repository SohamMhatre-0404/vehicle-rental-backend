const mongoose = require("mongoose");

const mapServiceSchema = new mongoose.Schema(
  {
    start: {
      lat: Number,
      lng: Number,
    },
    end: {
      lat: Number,
      lng: Number,
    },
    distanceKm: Number,
    durationMin: Number,
  },
  { timestamps: true }
);

module.exports = mongoose.model("MapService", mapServiceSchema);
