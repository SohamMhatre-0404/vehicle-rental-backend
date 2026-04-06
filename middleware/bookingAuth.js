// Backend/middleware/bookingAuth.js
const Booking = require("../Models/Booking");

function getLoggedUserId(req) {
  if (!req || !req.user) return null;
  return req.user.userId || req.user.id || req.user._id || null;
}

module.exports.requireBookingOwner = async (req, res, next) => {
  try {
    const bookingId = req.params.id;
    const booking = await Booking.findById(bookingId);

    if (!booking)
      return res.status(404).json({ success: false, message: "Booking not found" });

    const loggedUserId = getLoggedUserId(req);
    if (!loggedUserId)
      return res.status(401).json({ success: false, message: "Unauthorized" });

    if (booking.user.toString() !== loggedUserId.toString())
      return res.status(403).json({
        success: false,
        message: "Access denied — not your booking",
      });

    req.booking = booking;
    next();
  } catch (err) {
    console.error("requireBookingOwner error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports.requireUserBookings = (req, res, next) => {
  try {
    const loggedUserId = getLoggedUserId(req);
    if (!loggedUserId)
      return res.status(401).json({ success: false, message: "Unauthorized" });

    const requestedUserId = req.params.userId;

    if (requestedUserId && requestedUserId !== loggedUserId.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only view your own bookings",
      });
    }

    req.params.userId = loggedUserId.toString();
    next();
  } catch (err) {
    console.error("requireUserBookings error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
