const mongoose = require("mongoose");

const seatSchema = new mongoose.Schema(
  {
    seatNumber: { type: String, required: true },
    status: {
      type: String,
      enum: ["AVAILABLE", "LOCKED", "BOOKED"],
      default: "AVAILABLE"
    },
    lockedBy: { type: String, default: null },
    lockUntil: { type: Date, default: null }
  },
  { _id: false }
);

const showSchema = new mongoose.Schema(
  {
    movie: { type: mongoose.Schema.Types.ObjectId, ref: "Movie", required: true, index: true },
    theatre: { type: mongoose.Schema.Types.ObjectId, ref: "Theatre", required: true, index: true },
    startTime: { type: Date, required: true, index: true },
    price: { type: Number, required: true },
    seats: { type: [seatSchema], required: true }
  },
  { timestamps: true }
);

showSchema.index({ movie: 1, theatre: 1, startTime: 1 });

module.exports = mongoose.model("Show", showSchema);
