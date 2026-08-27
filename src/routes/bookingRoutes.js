const router = require("express").Router();
const Booking = require("../models/Booking");
const Show = require("../models/Show");
const { lockSeats, confirmSeats, releaseSeats } = require("../services/seatService");

function requireUser(req, res, next) {
  const userId = req.header("x-user-id");
  if (!userId) return res.status(400).json({ error: "x-user-id header is required" });
  req.userId = userId;
  next();
}

// 1. Lock seats for a short period.
router.post("/lock", requireUser, async (req, res, next) => {
  try {
    const { showId, seats } = req.body;
    if (!showId || !Array.isArray(seats) || seats.length === 0) {
      return res.status(400).json({ error: "showId and seats[] are required" });
    }

    const uniqueSeats = [...new Set(seats)];
    const { show, lockUntil } = await lockSeats(showId, uniqueSeats, req.userId);

    res.json({
      message: "Seats locked",
      showId,
      seats: uniqueSeats,
      lockUntil,
      pricePerSeat: show.price,
      amount: show.price * uniqueSeats.length
    });
  } catch (e) { next(e); }
});

// 2. Create a pending booking from the user's lock.
router.post("/", requireUser, async (req, res, next) => {
  try {
    const { showId, seats } = req.body;
    const show = await Show.findById(showId);
    if (!show) return res.status(404).json({ error: "Show not found" });

    const requested = [...new Set(seats || [])];
    const lockedSeats = show.seats.filter(
      s => requested.includes(s.seatNumber) &&
           s.status === "LOCKED" &&
           s.lockedBy === req.userId &&
           s.lockUntil > new Date()
    );

    if (lockedSeats.length !== requested.length) {
      return res.status(409).json({ error: "Seats are not currently locked by this user" });
    }

    const booking = await Booking.create({
      userId: req.userId,
      show: showId,
      seats: requested,
      amount: show.price * requested.length
    });

    res.status(201).json(booking);
  } catch (e) { next(e); }
});

// 3. Mock payment endpoint. Real payment gateway can replace this later.
router.post("/:bookingId/payment", requireUser, async (req, res, next) => {
  try {
    const { success = true } = req.body;

    const booking = await Booking.findOne({
      _id: req.params.bookingId,
      userId: req.userId
    });

    if (!booking) return res.status(404).json({ error: "Booking not found" });
    if (booking.status !== "PENDING_PAYMENT") {
      return res.status(409).json({ error: `Booking is already ${booking.status}` });
    }

    if (!success) {
      booking.paymentStatus = "FAILED";
      booking.status = "PAYMENT_FAILED";
      await booking.save();
      await releaseSeats(booking.show, booking.seats, req.userId);
      return res.json(booking);
    }

    await confirmSeats(booking.show, booking.seats, req.userId);

    booking.paymentStatus = "SUCCESS";
    booking.status = "CONFIRMED";
    await booking.save();

    res.json(booking);
  } catch (e) { next(e); }
});

router.get("/:bookingId", requireUser, async (req, res, next) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.bookingId,
      userId: req.userId
    }).populate({
      path: "show",
      populate: [{ path: "movie" }, { path: "theatre" }]
    });

    if (!booking) return res.status(404).json({ error: "Booking not found" });
    res.json(booking);
  } catch (e) { next(e); }
});

module.exports = router;
