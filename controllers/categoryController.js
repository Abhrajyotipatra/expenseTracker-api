const categoryModel = require("../models/Category");
const expenseModel = require("../models/Expense");

const defaults = ["Food", "Travel", "Shopping", "Bills", "Other"];

const getCategories = async (req, res) => {
  try {
    const categories = await categoryModel.find({ userId: req.user.id }).sort({ createdAt: 1 });
    res.status(200).json(categories);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const createCategory = async (req, res) => {
  try {
    const name = (req.body.name || "").trim();
    const color = req.body.color || "";
    if (!name) {
      return res.status(400).json({ message: "Category name is required" });
    }
    if (!/^#[0-9a-fA-F]{6}$/.test(color)) {
      return res.status(400).json({ message: "Pick a valid colour" });
    }
    const all = defaults.concat((await categoryModel.find({ userId: req.user.id })).map((c) => c.name));
    if (all.some((n) => n.toLowerCase() === name.toLowerCase())) {
      return res.status(400).json({ message: "That category already exists" });
    }
    const category = await categoryModel.create({ userId: req.user.id, name, color });
    res.status(201).json(category);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const deleteCategory = async (req, res) => {
  try {
    const category = await categoryModel.findOne({ _id: req.params.id, userId: req.user.id });
    if (!category) {
      return res.status(404).json({ message: "Category not found" });
    }
    const used = await expenseModel.countDocuments({ userId: req.user.id, category: category.name });
    if (used > 0) {
      return res.status(400).json({ message: `"${category.name}" is used by ${used} expenses. Move or delete them first.` });
    }
    await category.deleteOne();
    res.status(200).json({ message: "Category deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getCategories, createCategory, deleteCategory };
