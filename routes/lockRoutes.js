const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const { setPin, verifyPin, removePin } = require("../controllers/lockController");

router.post("/pin", authMiddleware, setPin);
router.post("/verify", authMiddleware, verifyPin);
router.delete("/pin", authMiddleware, removePin);

module.exports = router;
