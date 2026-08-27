const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    show: { type: mongoose.Schema.Types.ObjectId, ref: "Show", required: true, index: true },
    seats: { type: [String], required: true },
    amount: { type: Number, required: true },
    status: {
      type: String,
      enum: ["PENDING_PAYMENT", "CONFIRMED", "CANCELLED", "PAYMENT_FAILED"],
      default: "PENDING_PAYMENT"
    },
    paymentStatus: {
      type: String,
      enum: ["PENDING", "SUCCESS", "FAILED"],
      default: "PENDING"
    }
  },
  { timestamps: true }
);

bookingSchema.index({ show: 1, seats: 1 });

module.exports = mongoose.model("Booking", bookingSchema);
