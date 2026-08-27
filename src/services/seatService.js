const Show = require("../models/Show");

const lockMinutes = Number(process.env.SEAT_LOCK_MINUTES || 5);

async function lockSeats(showId, seatNumbers, userId) {
  const now = new Date();
  const lockUntil = new Date(now.getTime() + lockMinutes * 60 * 1000);

  // Atomic update: MongoDB evaluates the availability condition and updates
  // the document as one operation. Two users cannot both claim the same seat.
  const show = await Show.findOneAndUpdate(
    {
      _id: showId,
      seats: {
        $not: {
          $elemMatch: {
            seatNumber: { $in: seatNumbers },
            $or: [
              { status: "BOOKED" },
              { status: "LOCKED", lockUntil: { $gt: now } }
            ]
          }
        }
      }
    },
    {
      $set: {
        "seats.$[seat].status": "LOCKED",
        "seats.$[seat].lockedBy": userId,
        "seats.$[seat].lockUntil": lockUntil
      }
    },
    {
      arrayFilters: [{ "seat.seatNumber": { $in: seatNumbers } }],
      new: true
    }
  );

  if (!show) {
    const exists = await Show.exists({ _id: showId });
    if (!exists) {
      const error = new Error("Show not found");
      error.status = 404;
      throw error;
    }
    const error = new Error("One or more seats are already booked or locked");
    error.status = 409;
    throw error;
  }

  return { show, lockUntil };
}

async function confirmSeats(showId, seatNumbers, userId) {
  const now = new Date();

  const show = await Show.findOneAndUpdate(
    {
      _id: showId,
      seats: {
        $not: {
          $elemMatch: {
            seatNumber: { $in: seatNumbers },
            $or: [
              { status: "BOOKED" },
              { status: "LOCKED", lockedBy: { $ne: userId } },
              { status: "LOCKED", lockUntil: { $lte: now } }
            ]
          }
        }
      }
    },
    {
      $set: {
        "seats.$[seat].status": "BOOKED",
        "seats.$[seat].lockedBy": null,
        "seats.$[seat].lockUntil": null
      }
    },
    {
      arrayFilters: [{ "seat.seatNumber": { $in: seatNumbers } }],
      new: true
    }
  );

  if (!show) {
    const error = new Error("Seat lock is invalid or expired");
    error.status = 409;
    throw error;
  }

  return show;
}

async function releaseSeats(showId, seatNumbers, userId) {
  await Show.updateOne(
    { _id: showId },
    {
      $set: {
        "seats.$[seat].status": "AVAILABLE",
        "seats.$[seat].lockedBy": null,
        "seats.$[seat].lockUntil": null
      }
    },
    {
      arrayFilters: [
        {
          "seat.seatNumber": { $in: seatNumbers },
          "seat.status": "LOCKED",
          "seat.lockedBy": userId
        }
      ]
    }
  );
}

module.exports = { lockSeats, confirmSeats, releaseSeats };
