const router = require("express").Router();
const Show = require("../models/Show");

router.post("/", async (req, res, next) => {
  try {
    const { movie, theatre, startTime, price, rows = ["A", "B", "C"], seatsPerRow = 10 } = req.body;

    const seats = [];
    for (const row of rows) {
      for (let i = 1; i <= seatsPerRow; i++) {
        seats.push({ seatNumber: `${row}${i}`, status: "AVAILABLE" });
      }
    }

    const show = await Show.create({
      movie,
      theatre,
      startTime,
      price,
      seats
    });

    res.status(201).json(show);
  } catch (e) { next(e); }
});

router.get("/:id", async (req, res, next) => {
  try {
    const show = await Show.findById(req.params.id)
      .populate("movie")
      .populate("theatre");

    if (!show) return res.status(404).json({ error: "Show not found" });
    res.json(show);
  } catch (e) { next(e); }
});

module.exports = router;
