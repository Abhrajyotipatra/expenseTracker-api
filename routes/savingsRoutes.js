const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const { getIncome, getIncomes, updateIncome, getAccounts, addAccount, addEntry, renameAccount, deleteAccount } = require("../controllers/savingsController");

router.get("/income", authMiddleware, getIncome);
router.put("/income", authMiddleware, updateIncome);
router.get("/incomes", authMiddleware, getIncomes);

router.get("/accounts", authMiddleware, getAccounts);
router.post("/accounts", authMiddleware, addAccount);
router.put("/accounts/:id", authMiddleware, renameAccount);
router.delete("/accounts/:id", authMiddleware, deleteAccount);
router.post("/accounts/:id/entries", authMiddleware, addEntry);

module.exports = router;
