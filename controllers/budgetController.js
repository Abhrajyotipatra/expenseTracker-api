const budgetModel = require("../models/Budget");

const getBudgets = async (req, res) => {
  try {
    const budgets = await budgetModel.find({ userId: req.user.id });
    res.status(200).json(budgets);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// set or change the monthly limit of one category
const setBudget = async (req, res) => {
  try {
    const limit = Number(req.body.limit);
    if (!(limit > 0)) {
      return res.status(400).json({ message: "Limit must be greater than 0" });
    }
    const budget = await budgetModel.findOneAndUpdate(
      { userId: req.user.id, category: req.params.category },
      { limit },
      { new: true, upsert: true },
    );
    res.status(200).json(budget);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const removeBudget = async (req, res) => {
  try {
    await budgetModel.findOneAndDelete({ userId: req.user.id, category: req.params.category });
    res.status(200).json({ message: "Budget removed successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getBudgets, setBudget, removeBudget };
