const express = require("express");
const router = express.Router();
const scoreController = require("./scoreController");
const { scoreLimiter } = require("../../middleware/rateLimiter");

router.post("/score-update", scoreLimiter, scoreController.updateScore);

module.exports = router;
