const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const { getBudgets, setBudget, removeBudget } = require("../controllers/budgetController");

router.get("/", authMiddleware, getBudgets);
router.put("/:category", authMiddleware, setBudget);
router.delete("/:category", authMiddleware, removeBudget);

module.exports = router;
