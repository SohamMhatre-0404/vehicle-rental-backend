const express = require("express");
const router = express.Router();

const {
  getRoute,
  autocomplete,
} = require("../Controllers/mapController");

router.get("/route", getRoute);
router.get("/autocomplete", autocomplete);

module.exports = router;
