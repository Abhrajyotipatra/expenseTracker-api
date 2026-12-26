const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const { getRecurring, createRecurring, toggleRecurring, deleteRecurring } = require("../controllers/recurringController");

router.get("/", authMiddleware, getRecurring);
router.post("/", authMiddleware, createRecurring);
router.put("/:id/toggle", authMiddleware, toggleRecurring);
router.delete("/:id", authMiddleware, deleteRecurring);

module.exports = router;
