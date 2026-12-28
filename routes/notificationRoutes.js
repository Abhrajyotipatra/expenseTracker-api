const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const { getNotifications, markRead, markAllRead, deleteNotification, clearAll } = require("../controllers/notificationController");

router.get("/", authMiddleware, getNotifications);
router.put("/read-all", authMiddleware, markAllRead);
router.put("/:id/read", authMiddleware, markRead);
router.delete("/", authMiddleware, clearAll);
router.delete("/:id", authMiddleware, deleteNotification);

module.exports = router;
