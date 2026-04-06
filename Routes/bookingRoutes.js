const express = require("express");
const router = express.Router();

const bookingController = require("../Controllers/bookingController");
const auth = require("../middleware/authMiddleware"); // main JWT middleware

const {
  requireBookingOwner,
  requireUserBookings,
} = require("../middleware/bookingAuth");

/* =========================
   ADMIN ROUTES (FIRST)
   ========================= */

// ✅ Admin: Get ALL bookings
router.get(
  "/admin/all",
  auth,
  auth.requireAdmin,
  bookingController.listAllBookings
);

/* =========================
   USER ROUTES
   ========================= */

// List logged-in user's bookings
router.get(
  "/user",
  auth,
  requireUserBookings,
  bookingController.listBookingsForUser
);

// List bookings for explicit userId (kept for flexibility)
router.get(
  "/user/:userId",
  auth,
  requireUserBookings,
  bookingController.listBookingsForUser
);

/* =========================
   PAYMENT ROUTES
   ========================= */

// Create payment order (mock gateway)
router.post(
  "/payment/order",
  auth,
  bookingController.createPaymentOrder
);

// Verify / complete payment
router.post(
  "/payment/verify",
  auth,
  bookingController.verifyPayment
);

/* =========================
   BOOKING ROUTES
   ========================= */

// Get single booking by ID
router.get(
  "/:id",
  auth,
  requireBookingOwner,
  bookingController.getBooking
);

router.patch(
  "/:id/complete",
  auth,
  bookingController.completeBooking
);


// Cancel booking
router.put(
  "/:id/cancel",
  auth,
  requireBookingOwner,
  bookingController.cancelBooking
);

// Create booking
router.post(
  "/",
  auth,
  bookingController.createBooking
);

module.exports = router;
