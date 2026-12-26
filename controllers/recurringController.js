const recurringModel = require("../models/Recurring");
const addRecurringExpenses = require("../utils/addRecurringExpenses");

const getRecurring = async (req, res) => {
  try {
    await addRecurringExpenses(req.user.id);
    const items = await recurringModel.find({ userId: req.user.id }).sort({ createdAt: 1 });
    res.status(200).json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const createRecurring = async (req, res) => {
  try {
    const name = (req.body.name || "").trim();
    const amount = Number(req.body.amount);
    const day = Number(req.body.day);
    if (!name) {
      return res.status(400).json({ message: "Name is required" });
    }
    if (!(amount > 0)) {
      return res.status(400).json({ message: "Amount must be greater than 0" });
    }
    if (!(Number.isInteger(day) && day >= 1 && day <= 28)) {
      return res.status(400).json({ message: "Day must be between 1 and 28" });
    }
    if (!req.body.category) {
      return res.status(400).json({ message: "Category is required" });
    }
    const today = new Date();
    const item = await recurringModel.create({
      userId: req.user.id,
      name,
      amount,
      day,
      category: req.body.category,
      paymentMethod: req.body.paymentMethod,
      // if the day has already passed this month, it starts from next month
      lastAdded: today.getUTCDate() >= day ? today.toISOString().slice(0, 7) : undefined,
    });
    res.status(201).json(item);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const toggleRecurring = async (req, res) => {
  try {
    const item = await recurringModel.findOne({ _id: req.params.id, userId: req.user.id });
    if (!item) {
      return res.status(404).json({ message: "Recurring expense not found" });
    }
    item.active = !item.active;
    await item.save();
    res.status(200).json(item);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const deleteRecurring = async (req, res) => {
  try {
    const item = await recurringModel.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!item) {
      return res.status(404).json({ message: "Recurring expense not found" });
    }
    res.status(200).json({ message: "Recurring expense deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getRecurring, createRecurring, toggleRecurring, deleteRecurring };
