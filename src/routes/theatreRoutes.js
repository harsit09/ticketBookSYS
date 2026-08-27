const router = require("express").Router();
const Theatre = require("../models/Theatre");

router.post("/", async (req, res, next) => {
  try {
    res.status(201).json(await Theatre.create(req.body));
  } catch (e) { next(e); }
});

router.get("/", async (req, res, next) => {
  try {
    const filter = req.query.city ? { city: req.query.city } : {};
    res.json(await Theatre.find(filter).sort({ name: 1 }));
  } catch (e) { next(e); }
});

module.exports = router;
