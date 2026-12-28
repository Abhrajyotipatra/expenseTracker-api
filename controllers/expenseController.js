const expenseModel = require("../models/Expense");
const addRecurringExpenses = require("../utils/addRecurringExpenses");
const { afterExpenseSaved } = require("../utils/notify");

const createExpense = async (req, res) => {
  try {
    const newExpense = await expenseModel.create({
      ...req.body,
      userId: req.user.id,
    });
    await afterExpenseSaved(req.user.id, newExpense, true); // budget and large expense alerts
    res.status(201).json(newExpense);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getAllExpenses = async (req, res) => {
  try {
    await addRecurringExpenses(req.user.id); // add this month's recurring expenses that are due
     // Pagination parameters
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Filter expenses by userId and optionally by category if provided in query parameters
    const filter = { userId: req.user.id };
    // sort by anythings like amount, date, category, description, createdAt, updatedAt
    const sortField = req.query.sortBy || "date";
    const sortOrder = req.query.order === "asc" ? 1 : -1;

    // Check if category is provided in query parameters and add it to the filter
    if (req.query.category) {
      filter.category = req.query.category;
    }
    //Date range filter
    if (req.query.startDate && req.query.endDate) {
      filter.date = {
        $gte: new Date(req.query.startDate),
        $lte: new Date(req.query.endDate),
      };
    }

    //search by description
    if (req.query.search) {
      filter.description = { $regex: req.query.search, $options: "i" }; // Case-insensitive search
    }

    const expenses = (await expenseModel.find(filter).sort({[sortField]: sortOrder}).skip(skip).limit(limit)); // Apply sorting, pagination, and filtering
    res.status(200).json(expenses);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const updateExpense = async (req, res) => {
  try {
    const expense = await expenseModel.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user.id,
      },
      req.body,
      { new: true },
    );
    if (!expense) {
      res.status(404).json({ message: "Expense not found" });
    } else {
      await afterExpenseSaved(req.user.id, expense, false); // budget alerts after an edit
      res.status(200).json(expense);
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const deleteExpense = async (req, res) => {
  try {
    const expense = await expenseModel.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id,
    });
    if (!expense) {
      res.status(404).json({ message: "Expense not found" });
    } else {
      res.status(200).json({ message: "Expense deleted successfully" });
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  createExpense,
  getAllExpenses,
  updateExpense,
  deleteExpense,
};
