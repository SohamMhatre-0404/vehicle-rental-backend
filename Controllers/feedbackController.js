const Feedback = require("../Models/Feedback");
const Booking = require("../Models/Booking");

/* =========================
   SUBMIT FEEDBACK (USER)
========================= */
exports.submitFeedback = async (req, res) => {
  try {
    const userId = req.user?.userId || req.user?.id || req.user?._id;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const { bookingId, rating, comment } = req.body;

    if (!bookingId || !rating) {
      return res
        .status(400)
        .json({ message: "Booking ID and rating are required" });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5" });
    }

    const booking = await Booking.findById(bookingId);

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    // OWNER CHECK
    if (booking.user.toString() !== userId.toString()) {
      return res.status(403).json({ message: "Not your booking" });
    }

    // STATUS CHECK
if (booking.status !== "completed") {
      return res.status(400).json({
        message: "You can submit feedback only after completing the ride",
      });
    }

    // DUPLICATE CHECK
    const existingFeedback = await Feedback.findOne({ booking: bookingId });
    if (existingFeedback) {
      return res
        .status(400)
        .json({ message: "Feedback already submitted" });
    }

    const feedback = await Feedback.create({
      booking: booking._id,
      user: booking.user,
      vehicle: booking.vehicle,
      rating,
      comment,
    });

    res.status(201).json({
      message: "Feedback submitted successfully",
      feedback,
    });
  } catch (err) {
    console.error("submitFeedback error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/* =========================
   GET MY FEEDBACKS (USER)
========================= */
exports.getMyFeedbacks = async (req, res) => {
  try {
    const userId = req.user?.userId || req.user?.id || req.user?._id;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const feedbacks = await Feedback.find({ user: userId })
      .populate("vehicle", "name brand image")
      .sort({ createdAt: -1 });

    res.json(feedbacks);
  } catch (err) {
    console.error("getMyFeedbacks error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/* =========================
   GET VEHICLE FEEDBACKS (PUBLIC)
========================= */
exports.getVehicleFeedbacks = async (req, res) => {
  try {
    const feedbacks = await Feedback.find({
      vehicle: req.params.vehicleId,
    })
      .populate("user", "name")
      .sort({ createdAt: -1 });

    res.json(feedbacks);
  } catch (err) {
    console.error("getVehicleFeedbacks error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/* =========================
   DELETE FEEDBACK (ADMIN)
========================= */
exports.deleteFeedback = async (req, res) => {
  try {
    if (req.user?.role !== "admin") {
      return res.status(403).json({ message: "Admin only" });
    }

    const feedback = await Feedback.findById(req.params.id);
    if (!feedback) {
      return res.status(404).json({ message: "Feedback not found" });
    }

    await feedback.deleteOne();

    res.json({ message: "Feedback deleted successfully" });
  } catch (err) {
    console.error("deleteFeedback error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

