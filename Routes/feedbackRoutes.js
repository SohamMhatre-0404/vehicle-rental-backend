const express = require("express");
const router = express.Router();

const {
  submitFeedback,
  getMyFeedbacks,
  getVehicleFeedbacks,
  deleteFeedback,
} = require("../Controllers/feedbackController");

const authMiddleware = require("../middleware/authMiddleware");

// USER
router.post("/", authMiddleware, submitFeedback);
router.get("/my", authMiddleware, getMyFeedbacks);

// PUBLIC
router.get("/vehicle/:vehicleId", getVehicleFeedbacks);

// ADMIN
router.delete("/:id", authMiddleware, deleteFeedback);

module.exports = router;
