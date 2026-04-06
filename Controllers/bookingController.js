const Booking = require("../Models/Booking");
const Vehicle = require("../Models/Vehicle");
const User = require("../Models/User");
const sendEmail = require("../utils/sendEmail");

/* =========================
   HELPERS
========================= */
function getUserId(req) {
  return req.user?.userId || req.user?.id || null;
}

function calcNights(start, end) {
  const s = new Date(start);
  const e = new Date(end);
  const diff = Math.ceil((e - s) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 1;
}

/* =========================
   1️⃣ CREATE BOOKING (USER)
========================= */
exports.createBooking = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: "Unauthorized" });

    const { vehicleId, pickupLocation, pickupDate, returnDate, extras = {} } = req.body;

    if (!vehicleId || !pickupLocation || !pickupDate || !returnDate)
      return res.status(400).json({ message: "Missing required fields" });

    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle)
      return res.status(404).json({ message: "Vehicle not found" });

    if (!vehicle.isAvailable)
      return res.status(400).json({ message: "Vehicle already booked" });

    const nights = calcNights(pickupDate, returnDate);
    const base = (vehicle.pricePerDay || 0) * nights;

    const extrasCost =
      (extras.driver ? 300 : 0) +
      (extras.childSeat ? 100 : 0) +
      (extras.insurance ? 400 : 0);

    const subtotal = base + extrasCost;
    const tax = Math.round(subtotal * 0.18);
    const total = subtotal + tax;

    const booking = await Booking.create({
      vehicle: vehicle._id,
      user: userId,
      pickupLocation,
      pickupDate,
      returnDate,
      nights,
      extras,
      amount: total,
      currency: "INR",
      status: "confirmed",
      payment: {
        gateway: "MockPay",
        status: "created",
      },
    });

    // 🔥 LOCK VEHICLE
    vehicle.isAvailable = false;
    await vehicle.save();

    // 📧 SEND BOOKING CONFIRMATION EMAIL TO patilsoham976@gmail.com ONLY
    const user = await User.findById(userId);

    await sendEmail(
      "patilsoham976@gmail.com", // 👈 UPDATED EMAIL
      "Booking Confirmation – Vehicle Rental Service",
      `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: auto; background-color: #f9f9f9; padding: 20px;">
        
        <div style="background-color: #ffffff; padding: 25px; border-radius: 8px; border: 1px solid #e0e0e0;">
         
         <h2 style="margin-top: 0; color: #2c3e50; text-align: center;">
           🚗 Booking Confirmed
         </h2>

         <p style="font-size: 15px;">Dear <strong>${user.name}</strong>,</p>

         <p style="font-size: 14px; color: #555;">
           Thank you for choosing our Vehicle Rental Service. 
           Your booking has been successfully confirmed. 
           Please find the booking details below:
         </p>

         <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 20px 0;" />

         <table style="width: 100%; font-size: 14px;">
           <tr>
             <td style="padding: 8px 0;"><strong>Vehicle</strong></td>
             <td style="padding: 8px 0;">${vehicle.name}</td>
           </tr>
           <tr>
             <td style="padding: 8px 0;"><strong>Pickup Date</strong></td>
             <td style="padding: 8px 0;">${pickupDate}</td>
           </tr>
           <tr>
             <td style="padding: 8px 0;"><strong>Return Date</strong></td>
             <td style="padding: 8px 0;">${returnDate}</td>
           </tr>
           <tr>
             <td style="padding: 8px 0;"><strong>Total Amount</strong></td>
             <td style="padding: 8px 0; font-weight: bold; color: #27ae60;">
               ₹${total}
             </td>
           </tr>
         </table>

         <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 20px 0;" />

         <p style="font-size: 13px; color: #777;">
           If you have any questions or need assistance, please contact our support team.
         </p>

         <p style="font-size: 14px;">
           We look forward to serving you.<br/><br/>
           <strong>Best Regards,</strong><br/>
           Vehicle Rental Team
         </p>

        </div>

        <p style="text-align: center; font-size: 12px; color: #999; margin-top: 15px;">
         © ${new Date().getFullYear()} Vehicle Rental Service. All rights reserved.
        </p>

      </div>
      `
    );

    res.status(201).json({
      message: "Booking confirmed successfully",
      booking,
    });
  } catch (err) {
    console.error("createBooking error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/* =========================
   2️⃣ CREATE PAYMENT ORDER
========================= */
exports.createPaymentOrder = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { bookingId } = req.body;

    if (!bookingId)
      return res.status(400).json({ message: "Booking ID required" });

    const booking = await Booking.findById(bookingId);
    if (!booking)
      return res.status(404).json({ message: "Booking not found" });

    if (booking.user.toString() !== userId)
      return res.status(403).json({ message: "Not your booking" });

    if (booking.payment?.status === "paid") {
      return res.json({ message: "Already paid", booking });
    }

    const orderId = "ORDER_" + Date.now();

    booking.payment = {
      gateway: "MockPay",
      orderId,
      status: "created",
    };

    await booking.save();

    res.json({
      orderId,
      amount: booking.amount + (booking.cancellationFine || 0), // ✅ Include fine
      currency: booking.currency,
    });
  } catch (err) {
    console.error("createPaymentOrder error:", err);
    res.status(500).json({ message: "Failed to create payment order" });
  }
};

/* =========================
   3️⃣ VERIFY PAYMENT - ✅ FIXED FOR FINE PAYMENTS
========================= */
exports.verifyPayment = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { bookingId, method } = req.body;

    if (!bookingId || !method)
      return res.status(400).json({ message: "Missing payment data" });

    const booking = await Booking.findById(bookingId);
    if (!booking)
      return res.status(404).json({ message: "Booking not found" });

    if (booking.user.toString() !== userId)
      return res.status(403).json({ message: "Not your booking" });

    // 🔥 ✅ FIXED: ALLOW PAYMENT FOR BOTH completed AND cancelled
    if (
      booking.status !== "completed" &&
      booking.status !== "cancelled"
    ) {
      return res.status(400).json({
        message: "Please complete or cancel ride before payment",
      });
    }

    if (booking.payment?.status === "paid") {
      return res.json({ message: "Already paid", booking });
    }

    // 🔥 ✅ SMART TOTAL CALCULATION
    const totalPayable =
      booking.status === "cancelled"
        ? booking.cancellationFine
        : booking.amount + (booking.cancellationFine || 0);

    const transactionId = "TXN_" + Date.now();

    booking.payment.status = "paid";
    booking.payment.method = method;
    booking.payment.transactionId = transactionId;
    booking.payment.paidAt = new Date();
    booking.fineStatus = "paid"; // ✅ Mark fine as paid

    await booking.save();

    // ✅ OPTIONAL — Payment Success Email (TO patilsoham976@gmail.com ONLY)
    await booking.populate("vehicle");
    await booking.populate("user");

    await sendEmail(
      "patilsoham976@gmail.com", // 👈 UPDATED EMAIL
      "Payment Confirmation – Vehicle Rental Service",
      `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: auto; background-color: #f4f6f8; padding: 20px;">
        
        <div style="background-color: #ffffff; padding: 25px; border-radius: 8px; border: 1px solid #e0e0e0;">
         
         <h2 style="margin-top: 0; color: #27ae60; text-align: center;">
           💰 Payment Successful
         </h2>

         <p style="font-size: 15px;">Dear <strong>${booking.user.name}</strong>,</p>

         <p style="font-size: 14px; color: #555;">
           We are pleased to inform you that your payment has been successfully received.
           Below are the transaction details:
         </p>

         <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 20px 0;" />

         <table style="width: 100%; font-size: 14px;">
           <tr>
             <td style="padding: 8px 0;"><strong>Vehicle</strong></td>
             <td style="padding: 8px 0;">${booking.vehicle.name}</td>
           </tr>
           <tr>
             <td style="padding: 8px 0;"><strong>Ride Amount</strong></td>
             <td style="padding: 8px 0;">₹${booking.amount}</td>
           </tr>
           ${booking.cancellationFine ? `
           <tr>
             <td style="padding: 8px 0;"><strong>Cancellation Fine</strong></td>
             <td style="padding: 8px 0; color: #e74c3c;">₹${booking.cancellationFine}</td>
           </tr>
           <tr>
             <td style="padding: 8px 0;"><strong>Total Paid</strong></td>
             <td style="padding: 8px 0; font-weight: bold; color: #27ae60;">₹${totalPayable}</td>
           </tr>
           ` : ''}
           <tr>
             <td style="padding: 8px 0;"><strong>Payment Status</strong></td>
             <td style="padding: 8px 0; color: #27ae60; font-weight: bold;">
               Successful
             </td>
           </tr>
         </table>

         <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 20px 0;" />

         <p style="font-size: 13px; color: #777;">
           Your booking is now fully confirmed. If you have any questions regarding your payment or booking,
           please feel free to contact our support team.
         </p>

         <p style="font-size: 14px;">
           Thank you for choosing our service. We wish you a safe and pleasant ride 🚗<br/><br/>
           <strong>Best Regards,</strong><br/>
           Vehicle Rental Team
         </p>

        </div>

        <p style="text-align: center; font-size: 12px; color: #999; margin-top: 15px;">
         © ${new Date().getFullYear()} Vehicle Rental Service. All rights reserved.
        </p>

      </div>
      `
    );

    res.json({
      message: "Payment successful",
      totalPaid: totalPayable, // ✅ Return total paid
      booking,
    });
  } catch (err) {
    console.error("verifyPayment error:", err);
    res.status(500).json({ message: "Payment verification failed" });
  }
};

/* =========================
   4️⃣ GET SINGLE BOOKING
========================= */
exports.getBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate("vehicle")
      .populate("user", "name email");

    if (!booking)
      return res.status(404).json({ message: "Booking not found" });

    res.json(booking);
  } catch (err) {
    console.error("getBooking error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/* =========================
   5️⃣ LIST USER BOOKINGS
========================= */
exports.listBookingsForUser = async (req, res) => {
  try {
    const bookings = await Booking.find({
      user: req.params.userId,
    })
      .populate("vehicle")
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (err) {
    console.error("listBookingsForUser error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/* =========================
   6️⃣ CANCEL BOOKING
========================= */
exports.cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking)
      return res.status(404).json({ message: "Booking not found" });

    // ✅ CHECK IF ALREADY CANCELLED
    if (booking.status === "cancelled") {
      return res.status(400).json({ message: "Booking already cancelled" });
    }

    // ✅ APPLY CANCELLATION FINE
    booking.status = "cancelled";
    booking.cancellationFine = 150;   // ₹150 fine
    booking.fineStatus = "unpaid";

    await booking.save();

    // ✅ OPTIONAL — Cancellation Email (TO patilsoham976@gmail.com ONLY)
    await booking.populate("vehicle");
    await booking.populate("user");

    await sendEmail(
      "patilsoham976@gmail.com", // 👈 UPDATED EMAIL
      "Booking Cancellation Confirmation – Vehicle Rental Service",
      `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: auto; background-color: #f4f6f8; padding: 20px;">
        
        <div style="background-color: #ffffff; padding: 25px; border-radius: 8px; border: 1px solid #e0e0e0;">
         
         <h2 style="margin-top: 0; color: #e74c3c; text-align: center;">
           ❌ Booking Cancelled
         </h2>

         <p style="font-size: 15px;">Dear <strong>${booking.user.name}</strong>,</p>

         <p style="font-size: 14px; color: #555;">
           This is to confirm that your booking has been successfully cancelled.
           Please find the details below:
         </p>

         <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 20px 0;" />

         <table style="width: 100%; font-size: 14px;">
           <tr>
             <td style="padding: 8px 0;"><strong>Vehicle</strong></td>
             <td style="padding: 8px 0;">${booking.vehicle.name}</td>
           </tr>
           <tr>
             <td style="padding: 8px 0;"><strong>Status</strong></td>
             <td style="padding: 8px 0; font-weight: bold; color: #e74c3c;">
               Cancelled
             </td>
           </tr>
           <tr>
             <td style="padding: 8px 0;"><strong>Cancellation Fine</strong></td>
             <td style="padding: 8px 0; color: #e74c3c; font-weight: bold;">₹150 (Unpaid)</td>
           </tr>
         </table>

         <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 20px 0;" />

         <p style="font-size: 13px; color: #777;">
           Please pay the cancellation fine of ₹150 to complete the cancellation process.
         </p>

         <p style="font-size: 14px;">
           We hope to serve you again in the future.<br/><br/>
           <strong>Best Regards,</strong><br/>
           Vehicle Rental Team
         </p>

        </div>

        <p style="text-align: center; font-size: 12px; color: #999; margin-top: 15px;">
         © ${new Date().getFullYear()} Vehicle Rental Service. All rights reserved.
        </p>

      </div>
      `
    );

    // 🔥 Make vehicle available again
    const vehicle = await Vehicle.findById(booking.vehicle);
    if (vehicle) {
      vehicle.isAvailable = true;
      await vehicle.save();
    }

    res.json({
      message: "Booking cancelled. ₹150 fine applied.",
      fine: booking.cancellationFine,
      booking,
    });
  } catch (err) {
    console.error("cancelBooking error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/* =========================
   7️⃣ LIST ALL BOOKINGS (ADMIN)
========================= */
exports.listAllBookings = async (req, res) => {
  try {
    // Safety check (route also protected)
    if (req.user?.role !== "admin") {
      return res.status(403).json({ message: "Admin access only" });
    }

    const bookings = await Booking.find()
      .populate("vehicle")
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (err) {
    console.error("listAllBookings error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/* =========================
   COMPLETE BOOKING (USER)
========================= */
exports.completeBooking = async (req, res) => {
  try {
    const userId = getUserId(req);

    if (!userId)
      return res.status(401).json({ message: "Unauthorized" });

    const booking = await Booking.findById(req.params.id);

    if (!booking)
      return res.status(404).json({ message: "Booking not found" });

    if (booking.user.toString() !== userId)
      return res.status(403).json({ message: "Not your booking" });

    if (booking.status !== "confirmed")
      return res.status(400).json({ message: "Only confirmed rides can be completed" });

    booking.status = "completed";
    booking.completedAt = new Date();
    await booking.save();

    // 🔥 MAKE VEHICLE AVAILABLE AGAIN
    const vehicle = await Vehicle.findById(booking.vehicle);
    if (vehicle) {
      vehicle.isAvailable = true;
      await vehicle.save();
    }

    res.json({
      message: "Ride completed. Please proceed to payment.",
      booking,
    });
  } catch (err) {
    console.error("completeBooking error:", err);
    res.status(500).json({ message: "Server error" });
  }
};