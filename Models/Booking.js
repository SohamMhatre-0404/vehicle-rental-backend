const mongoose = require("mongoose");

const ExtrasSchema = new mongoose.Schema(
  {
    driver: Boolean,
    childSeat: Boolean,
    insurance: Boolean,
  },
  { _id: false }
);

const PaymentSchema = new mongoose.Schema(
  {
    gateway: { type: String, default: "MockPay" },
    method: { type: String }, // UPI | CARD | NETBANKING
    orderId: { type: String },
    transactionId: { type: String },
    status: {
      type: String,
      enum: ["created", "paid", "failed"],
      default: "created",
    },
    paidAt: Date,
  },
  { _id: false }
);

const BookingSchema = new mongoose.Schema(
  {
    vehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      required: true,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    pickupLocation: String,
    pickupDate: Date,
    returnDate: Date,
    nights: Number,

    extras: ExtrasSchema,

    amount: Number,
    currency: { type: String, default: "INR" },

    /* ✅ CANCELLATION FINE SUPPORT */
    cancellationFine: {
      type: Number,
      default: 0,
    },

    fineStatus: {
      type: String,
      enum: ["unpaid", "paid"],
      default: "unpaid",
    },

    status: {
      type: String,
      enum: ["pending", "confirmed", "completed", "cancelled"],
      default: "pending",
    },

    completedAt: Date,

    payment: PaymentSchema,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Booking", BookingSchema);