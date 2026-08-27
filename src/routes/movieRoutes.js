const router = require("express").Router();
const Movie = require("../models/Movie");

router.post("/", async (req, res, next) => {
  try {
    res.status(201).json(await Movie.create(req.body));
  } catch (e) { next(e); }
});

router.get("/", async (req, res, next) => {
  try {
    res.json(await Movie.find().sort({ createdAt: -1 }));
  } catch (e) { next(e); }
});

module.exports = router;
