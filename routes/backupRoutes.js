const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const { exportData, previewImport, importData } = require("../controllers/backupController");

router.get("/export", authMiddleware, exportData);
router.post("/preview", authMiddleware, previewImport);
router.post("/import", authMiddleware, importData);

module.exports = router;
