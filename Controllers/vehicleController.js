// controllers/vehicleController.js
const Vehicle = require("../Models/Vehicle");

// Helper to normalize images input
function parseImagesField(imagesField) {
  if (!imagesField) return [];

  if (Array.isArray(imagesField)) return imagesField.filter(Boolean);

  if (typeof imagesField === "string") {
    try {
      // JSON string (["url1","url2"])
      const parsed = JSON.parse(imagesField);
      if (Array.isArray(parsed)) return parsed.filter(Boolean);
    } catch (e) {}

    // comma-separated list
    return imagesField
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }

  return [];
}

/* ============================================================
   CREATE VEHICLE
   Supports:
   - category (Car/Bike/Bus)
   - type (Sedan, Scooter, Mini Bus, etc.)
   - transmission (Manual, Automatic, CVT)
============================================================ */
exports.createVehicle = async (req, res) => {
  try {
    const {
      category,
      type,
      transmission,
      name,
      brand,
      model,
      seats,
      pricePerDay,
      description,
      isAvailable,
    } = req.body;

    // Required fields
    if (!category || !type || !name || !pricePerDay) {
      return res
        .status(400)
        .json({ success: false, message: "Missing required fields" });
    }

    const images = parseImagesField(req.body.images);

    const vehicle = new Vehicle({
      category,
      type,
      transmission,
      name,
      brand,
      model,
      seats: seats ? Number(seats) : undefined,
      pricePerDay: Number(pricePerDay),
      description,
      images,
      isAvailable:
        isAvailable === "false"
          ? false
          : isAvailable === "true"
          ? true
          : undefined,
    });

    await vehicle.save();

    return res.status(201).json({ success: true, vehicle });
  } catch (err) {
    console.error("createVehicle error:", err);
    return res
      .status(500)
      .json({ success: false, message: "Server error creating vehicle" });
  }
};

/* ============================================================
   GET ALL VEHICLES
============================================================ */
exports.getAllVehicles = async (req, res) => {
  try {
    const vehicles = await Vehicle.find().sort({ createdAt: -1 });
    return res.json({ success: true, vehicles });
  } catch (err) {
    console.error("getAllVehicles error:", err);
    return res
      .status(500)
      .json({ success: false, message: "Server error loading vehicles" });
  }
};

/* ============================================================
   GET VEHICLE BY ID
============================================================ */
exports.getVehicleById = async (req, res) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle)
      return res
        .status(404)
        .json({ success: false, message: "Vehicle not found" });

    return res.json({ success: true, vehicle });
  } catch (err) {
    console.error("getVehicleById error:", err);
    return res
      .status(500)
      .json({ success: false, message: "Server error fetching vehicle" });
  }
};

/* ============================================================
   UPDATE VEHICLE
============================================================ */
exports.updateVehicle = async (req, res) => {
  try {
    const update = { ...req.body };

    if (update.images !== undefined) {
      update.images = parseImagesField(update.images);
    }

    if (update.seats) update.seats = Number(update.seats);
    if (update.pricePerDay) update.pricePerDay = Number(update.pricePerDay);

    if (update.isAvailable !== undefined) {
      update.isAvailable =
        update.isAvailable === "false"
          ? false
          : update.isAvailable === "true"
          ? true
          : update.isAvailable;
    }

    const vehicle = await Vehicle.findByIdAndUpdate(
      req.params.id,
      update,
      { new: true }
    );

    if (!vehicle)
      return res
        .status(404)
        .json({ success: false, message: "Vehicle not found" });

    return res.json({ success: true, vehicle });
  } catch (err) {
    console.error("updateVehicle error:", err);
    return res
      .status(500)
      .json({ success: false, message: "Server error updating vehicle" });
  }
};

/* ============================================================
   DELETE VEHICLE
============================================================ */
exports.deleteVehicle = async (req, res) => {
  try {
    const vehicle = await Vehicle.findByIdAndDelete(req.params.id);

    if (!vehicle)
      return res
        .status(404)
        .json({ success: false, message: "Vehicle not found" });

    return res.json({ success: true, message: "Vehicle deleted" });
  } catch (err) {
    console.error("deleteVehicle error:", err);
    return res
      .status(500)
      .json({ success: false, message: "Server error deleting vehicle" });
  }
};
