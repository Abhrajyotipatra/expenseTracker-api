const recurringModel = require("../models/Recurring");
const expenseModel = require("../models/Expense");

// adds this month's expense for every active recurring item whose day has come
const addRecurringExpenses = async (userId) => {
  const now = new Date();
  const month = now.toISOString().slice(0, 7);
  const items = await recurringModel.find({ userId, active: true });
  for (const item of items) {
    if (item.lastAdded === month || now.getUTCDate() < item.day) continue;
    await expenseModel.create({
      userId,
      amount: item.amount,
      category: item.category,
      paymentMethod: item.paymentMethod,
      description: item.name,
      date: new Date(`${month}-${String(item.day).padStart(2, "0")}`),
      isRecurring: true,
    });
    item.lastAdded = month;
    await item.save();
  }
};

module.exports = addRecurringExpenses;
