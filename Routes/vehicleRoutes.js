// routes/vehicleRoutes.js
const express = require("express");
const router = express.Router();
const vehicleController = require("../Controllers/vehicleController");
// const auth = require("../middleware/authMiddleware"); // <- change

// Public
router.get("/", vehicleController.getAllVehicles);
router.get("/:id", vehicleController.getVehicleById);

// // Protected (real JWT)
// router.post("/", auth, auth.requireAdmin, vehicleController.createVehicle);
// router.put("/:id", auth, auth.requireAdmin, vehicleController.updateVehicle);
// router.delete("/:id", auth, auth.requireAdmin, vehicleController.deleteVehicle);

module.exports = router;
