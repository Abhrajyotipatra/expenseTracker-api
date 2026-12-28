const notificationModel = require("../models/Notification");
const userModel = require("../models/User");
const budgetModel = require("../models/Budget");
const expenseModel = require("../models/Expense");

const inr = (n) => "₹" + Math.round(n).toLocaleString("en-IN");
const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const shortDate = (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

// first moment of a month (UTC); offset -1 = last month
const monthStart = (offset = 0) => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1));
};

const monthKey = (date) => date.toISOString().slice(0, 7);

// creates one notification, only once per key and only if the user wants this type
const createNotification = async (userId, kind, title, message, key, createdAt) => {
  const user = await userModel.findById(userId);
  if (!user || (user.notifPrefs && user.notifPrefs[kind] === false)) return null;
  if (key && (await notificationModel.exists({ userId, key }))) return null;
  try {
    const doc = { userId, kind, title, message, key };
    if (createdAt) doc.createdAt = createdAt;
    return await notificationModel.create(doc);
  } catch (err) {
    if (err.code === 11000) return null; // same alert created at the same moment
    throw err;
  }
};

// budget almost used / crossed, after an expense in this month is saved
const checkBudget = async (userId, expense) => {
  const start = monthStart();
  const end = monthStart(1);
  if (expense.date < start || expense.date >= end) return;
  const budget = await budgetModel.findOne({ userId, category: expense.category });
  if (!budget) return;
  const user = await userModel.findById(userId);
  const rows = await expenseModel.aggregate([
    { $match: { userId: expense.userId, category: expense.category, date: { $gte: start, $lt: end } } },
    { $group: { _id: null, total: { $sum: "$amount" } } },
  ]);
  const spent = rows.length ? rows[0].total : 0;
  const month = monthKey(start);
  const percent = user.alertPercent || 80;
  if (spent >= budget.limit) {
    await createNotification(
      userId,
      "over",
      `${expense.category} budget crossed`,
      `You spent ${inr(spent)} of your ${inr(budget.limit)} ${expense.category} budget, which is ${inr(spent - budget.limit)} over.`,
      `over:${expense.category}:${month}`,
    );
  } else if (spent >= (budget.limit * percent) / 100) {
    await createNotification(
      userId,
      "warn",
      `${expense.category} budget ${percent}% used`,
      `${inr(spent)} of ${inr(budget.limit)} spent this month. ${inr(budget.limit - spent)} left.`,
      `warn:${expense.category}:${month}`,
    );
  }
};

// large expense, only when it is a new expense
const checkLargeExpense = async (userId, expense) => {
  const user = await userModel.findById(userId);
  if (!(expense.amount > user.bigLimit)) return;
  await createNotification(
    userId,
    "big",
    "Large expense added",
    `${inr(expense.amount)} on ${expense.description || expense.category}. This is above your ${inr(user.bigLimit)} limit.`,
    `big:${expense._id}`,
  );
};

// call this after an expense is saved (isNew = created just now)
const afterExpenseSaved = async (userId, expense, isNew) => {
  try {
    await checkBudget(userId, expense);
    if (isNew) await checkLargeExpense(userId, expense);
  } catch (err) {
    console.log("notification check failed:", err.message); // never break saving an expense
  }
};

const notifyRecurringAdded = async (userId, item, expense, month) => {
  try {
    await createNotification(
      userId,
      "rec",
      `${item.name} added automatically`,
      `${inr(item.amount)} recurring expense added for ${shortDate(expense.date)}.`,
      `rec:${item._id}:${month}`,
    );
  } catch (err) {
    console.log("notification check failed:", err.message);
  }
};

const notifyGoalReached = async (userId, goal) => {
  try {
    await createNotification(
      userId,
      "goal",
      `Goal reached: ${goal.name}`,
      `You saved the full ${inr(goal.target)}. Mark it as used when you book it.`,
      `goal:${goal._id}`,
    );
  } catch (err) {
    console.log("notification check failed:", err.message);
  }
};

// last month's summary, created once when the user opens the app in a new month
const ensureMonthlySummary = async (userId) => {
  const thisStart = monthStart();
  const lastStart = monthStart(-1);
  const user = await userModel.findById(userId);
  if (user.lastSummary === monthKey(lastStart)) return; // already done for this month
  const beforeStart = monthStart(-2);
  const total = async (from, to) => {
    const rows = await expenseModel.aggregate([
      { $match: { userId: new (require("mongoose").Types.ObjectId)(userId), date: { $gte: from, $lt: to } } },
      { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]);
    return rows.length ? rows[0] : { total: 0, count: 0 };
  };
  const last = await total(lastStart, thisStart);
  user.lastSummary = monthKey(lastStart);
  await user.save();
  if (!last.count) return;
  const before = await total(beforeStart, lastStart);
  const name = monthNames[lastStart.getUTCMonth()];
  let message = `You spent ${inr(last.total)} in ${name}.`;
  if (before.count) {
    const diff = last.total - before.total;
    const beforeName = monthNames[beforeStart.getUTCMonth()];
    if (diff > 0) message = `You spent ${inr(last.total)} in ${name}, which is ${inr(diff)} more than ${beforeName}.`;
    else if (diff < 0) message = `You spent ${inr(last.total)} in ${name}, which is ${inr(-diff)} less than ${beforeName}.`;
    else message = `You spent ${inr(last.total)} in ${name}, the same as ${beforeName}.`;
  }
  await createNotification(userId, "sum", `${name} summary`, message, `sum:${monthKey(lastStart)}`, thisStart);
};

module.exports = { afterExpenseSaved, notifyRecurringAdded, notifyGoalReached, ensureMonthlySummary };
