const goalModel = require("../models/Goal");
const expenseModel = require("../models/Expense");
const { notifyGoalReached } = require("../utils/notify");

const colors = ["#22D3EE", "#A78BFA", "#34D399", "#FBBF24", "#F472B6"];

const getGoals = async (req, res) => {
  try {
    const goals = await goalModel.find({ userId: req.user.id }).sort({ createdAt: 1 });
    res.status(200).json(goals);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const createGoal = async (req, res) => {
  try {
    const name = (req.body.name || "").trim();
    const target = Number(req.body.target);
    if (!name) {
      return res.status(400).json({ message: "Goal name is required" });
    }
    if (!(target > 0)) {
      return res.status(400).json({ message: "Target must be greater than 0" });
    }
    const count = await goalModel.countDocuments({ userId: req.user.id });
    const goal = await goalModel.create({
      userId: req.user.id,
      name,
      target,
      color: colors[count % colors.length],
    });
    res.status(201).json(goal);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const addToGoal = async (req, res) => {
  try {
    const amount = Number(req.body.amount);
    if (!(amount > 0)) {
      return res.status(400).json({ message: "Amount must be greater than 0" });
    }
    const goal = await goalModel.findOne({ _id: req.params.id, userId: req.user.id });
    if (!goal) {
      return res.status(404).json({ message: "Goal not found" });
    }
    if (goal.completedOn) {
      return res.status(400).json({ message: "Goal is already reached" });
    }
    goal.saved += amount;
    if (goal.saved >= goal.target) {
      goal.completedOn = new Date();
    }
    await goal.save();
    if (goal.completedOn) await notifyGoalReached(req.user.id, goal);
    res.status(200).json(goal);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const markGoalUsed = async (req, res) => {
  try {
    const { asExpense, category } = req.body;
    const goal = await goalModel.findOne({ _id: req.params.id, userId: req.user.id });
    if (!goal) {
      return res.status(404).json({ message: "Goal not found" });
    }
    if (!goal.completedOn) {
      return res.status(400).json({ message: "Goal is not reached yet" });
    }
    if (goal.usedOn) {
      return res.status(400).json({ message: "Goal is already used" });
    }
    if (asExpense) {
      if (!category) {
        return res.status(400).json({ message: "Category is required" });
      }
      await expenseModel.create({
        userId: req.user.id,
        amount: goal.saved,
        category,
        date: new Date(),
        description: goal.name,
      });
    }
    goal.usedOn = new Date();
    goal.asExpense = !!asExpense;
    await goal.save();
    res.status(200).json(goal);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const deleteGoal = async (req, res) => {
  try {
    const goal = await goalModel.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!goal) {
      return res.status(404).json({ message: "Goal not found" });
    }
    res.status(200).json({ message: "Goal deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getGoals, createGoal, addToGoal, markGoalUsed, deleteGoal };
