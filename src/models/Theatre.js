const mongoose = require("mongoose");

const theatreSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    city: { type: String, required: true, index: true },
    address: String
  },
  { timestamps: true }
);

module.exports = mongoose.model("Theatre", theatreSchema);
