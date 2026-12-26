const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const { getIncome, updateIncome } = require("../controllers/savingsController");

router.get("/income", authMiddleware, getIncome);
router.put("/income", authMiddleware, updateIncome);

module.exports = router;
