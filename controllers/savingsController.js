const userModel = require("../models/User");
const monthIncomeModel = require("../models/MonthIncome");
const accountModel = require("../models/SavingsAccount");

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const TYPES = ["Bank", "FD", "Cash", "Other"];
const MAX_ENTRIES = 2000;

const thisMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

// income of one month: that month's own income, else the latest earlier month,
// else the old single "monthly income" the user had before months were separate
const incomeOf = (items, legacy, month) => {
  const exact = items.find((i) => i.month === month);
  if (exact) return { amount: exact.amount, own: true, from: null };
  const earlier = items.filter((i) => i.month < month).sort((a, b) => (a.month < b.month ? 1 : -1))[0];
  if (earlier) return { amount: earlier.amount, own: false, from: earlier.month };
  return { amount: legacy, own: false, from: null };
};

// income of one month (the current month when no month is given)
const getIncome = async (req, res) => {
  try {
    const month = req.query.month || thisMonth();
    if (!MONTH.test(month)) return res.status(400).json({ message: "Month must look like 2026-12" });
    const [user, items] = await Promise.all([userModel.findById(req.user.id), monthIncomeModel.find({ userId: req.user.id })]);
    const found = incomeOf(items, user.monthlyIncome || 0, month);
    res.status(200).json({ month, monthlyIncome: found.amount, own: found.own, from: found.from });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// every month that has its own income, plus the old single income as the fallback
const getIncomes = async (req, res) => {
  try {
    const [user, items] = await Promise.all([userModel.findById(req.user.id), monthIncomeModel.find({ userId: req.user.id }).sort({ month: 1 })]);
    res.status(200).json({ legacy: user.monthlyIncome || 0, items: items.map((i) => ({ month: i.month, amount: i.amount })) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// sets the income of one month only; other months are not touched
const updateIncome = async (req, res) => {
  try {
    const month = req.body.month || thisMonth();
    const monthlyIncome = Number(req.body.monthlyIncome);
    if (!MONTH.test(month)) return res.status(400).json({ message: "Month must look like 2026-12" });
    if (!(monthlyIncome >= 0)) {
      return res.status(400).json({ message: "Income must be 0 or more" });
    }
    await monthIncomeModel.findOneAndUpdate({ userId: req.user.id, month }, { amount: monthlyIncome }, { upsert: true, setDefaultsOnInsert: true });
    res.status(200).json({ month, monthlyIncome });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ---------- savings accounts ----------
// newest entry first
const shape = (a) => ({
  _id: a._id,
  name: a.name,
  type: a.type,
  balance: a.balance,
  updatedAt: a.updatedAt,
  entries: [...a.entries].reverse().map((e) => ({ _id: e._id, kind: e.kind, amount: e.amount, note: e.note, date: e.date })),
});

const getAccounts = async (req, res) => {
  try {
    const list = await accountModel.find({ userId: req.user.id }).sort({ createdAt: 1 });
    res.status(200).json(list.map(shape));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const addAccount = async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const type = TYPES.includes(req.body.type) ? req.body.type : "Bank";
    const balance = Number(req.body.balance) || 0;
    if (!name) return res.status(400).json({ message: "Enter an account name" });
    if (name.length > 60) return res.status(400).json({ message: "Name is too long" });
    if (balance < 0) return res.status(400).json({ message: "Balance must be 0 or more" });
    const entries = balance > 0 ? [{ kind: "dep", amount: balance, note: "Opening balance" }] : [];
    const created = await accountModel.create({ userId: req.user.id, name, type, balance, entries });
    res.status(201).json(shape(created));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// deposit, withdraw or "fix balance" on one account
const addEntry = async (req, res) => {
  try {
    const { kind } = req.body;
    const amount = Number(req.body.amount);
    const note = String(req.body.note || "").trim().slice(0, 120);
    if (!["dep", "wd", "fix"].includes(kind)) return res.status(400).json({ message: "Kind must be dep, wd or fix" });
    if (!Number.isFinite(amount) || amount < 0 || (kind !== "fix" && amount === 0)) {
      return res.status(400).json({ message: kind === "fix" ? "Enter the balance shown in your bank" : "Enter an amount greater than 0" });
    }
    const where = { _id: req.params.id, userId: req.user.id };
    const account = await accountModel.findOne(where);
    if (!account) return res.status(404).json({ message: "Account not found" });
    if (account.entries.length >= MAX_ENTRIES) return res.status(400).json({ message: "This account has too many entries. Add a new account instead." });

    let updated;
    if (kind === "dep") {
      updated = await accountModel.findOneAndUpdate(where, { $inc: { balance: amount }, $push: { entries: { kind, amount, note } } }, { new: true });
    } else if (kind === "wd") {
      // the balance check is part of the update, so two withdrawals cannot go below 0 together
      updated = await accountModel.findOneAndUpdate({ ...where, balance: { $gte: amount } }, { $inc: { balance: -amount }, $push: { entries: { kind, amount, note } } }, { new: true });
      if (!updated) return res.status(400).json({ message: "Withdrawal is more than the balance" });
    } else {
      const diff = amount - account.balance;
      if (diff === 0) return res.status(400).json({ message: "That is already the balance" });
      updated = await accountModel.findOneAndUpdate(where, { $set: { balance: amount }, $push: { entries: { kind, amount: diff, note: note || "Balance corrected" } } }, { new: true });
    }
    res.status(200).json(shape(updated));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const renameAccount = async (req, res) => {
  try {
    const update = {};
    if (req.body.name !== undefined) {
      const name = String(req.body.name).trim();
      if (!name || name.length > 60) return res.status(400).json({ message: "Enter a valid account name" });
      update.name = name;
    }
    if (req.body.type !== undefined) {
      if (!TYPES.includes(req.body.type)) return res.status(400).json({ message: "Wrong account type" });
      update.type = req.body.type;
    }
    const updated = await accountModel.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, update, { new: true });
    if (!updated) return res.status(404).json({ message: "Account not found" });
    res.status(200).json(shape(updated));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const deleteAccount = async (req, res) => {
  try {
    const removed = await accountModel.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!removed) return res.status(404).json({ message: "Account not found" });
    res.status(200).json({ message: "Account deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getIncome, getIncomes, updateIncome, getAccounts, addAccount, addEntry, renameAccount, deleteAccount };
