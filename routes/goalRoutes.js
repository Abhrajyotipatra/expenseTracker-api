const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const { getGoals, createGoal, addToGoal, markGoalUsed, deleteGoal } = require("../controllers/goalController");

router.get("/", authMiddleware, getGoals);
router.post("/", authMiddleware, createGoal);
router.put("/:id/add", authMiddleware, addToGoal);
router.put("/:id/use", authMiddleware, markGoalUsed);
router.delete("/:id", authMiddleware, deleteGoal);

module.exports = router;
