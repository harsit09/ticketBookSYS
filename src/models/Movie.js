const mongoose = require("mongoose");

const movieSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, index: true },
    language: { type: String, default: "English" },
    durationMinutes: Number
  },
  { timestamps: true }
);

module.exports = mongoose.model("Movie", movieSchema);
