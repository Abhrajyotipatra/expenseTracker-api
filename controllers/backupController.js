const userModel = require("../models/User");
const expenseModel = require("../models/Expense");
const categoryModel = require("../models/Category");
const budgetModel = require("../models/Budget");
const recurringModel = require("../models/Recurring");
const goalModel = require("../models/Goal");
const monthIncomeModel = require("../models/MonthIncome");
const accountModel = require("../models/SavingsAccount");
const notificationModel = require("../models/Notification");
const { runInTransaction } = require("../utils/transaction");

const FORMAT = "expense-tracker-export";
const VERSION = 2;
const MAX_ROWS = 50000;
const KINDS = ["expenses", "categories", "budgets", "recurring", "goals", "incomes", "accounts"];

// ---------- export ----------
const pick = (doc, fields) => fields.reduce((o, f) => (doc[f] === undefined || doc[f] === null ? o : { ...o, [f]: doc[f] }), {});

const exportData = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await userModel.findById(userId);
    const [expenses, categories, budgets, recurring, goals, incomes, accounts] = await Promise.all([
      expenseModel.find({ userId }),
      categoryModel.find({ userId }),
      budgetModel.find({ userId }),
      recurringModel.find({ userId }),
      goalModel.find({ userId }),
      monthIncomeModel.find({ userId }).sort({ month: 1 }),
      accountModel.find({ userId }).sort({ createdAt: 1 }),
    ]);
    user.lastBackupAt = new Date();
    await user.save();
    res.status(200).json({
      format: FORMAT,
      version: VERSION,
      exportedAt: user.lastBackupAt,
      userName: user.userName,
      settings: {
        monthlyIncome: user.monthlyIncome,
        theme: user.theme,
        notifPrefs: {
          warn: user.notifPrefs.warn,
          over: user.notifPrefs.over,
          rec: user.notifPrefs.rec,
          big: user.notifPrefs.big,
          goal: user.notifPrefs.goal,
          sum: user.notifPrefs.sum,
        },
        alertPercent: user.alertPercent,
        bigLimit: user.bigLimit,
        autoDeleteDays: user.autoDeleteDays,
      },
      categories: categories.map((d) => pick(d, ["name", "color"])),
      budgets: budgets.map((d) => pick(d, ["category", "limit"])),
      recurring: recurring.map((d) => pick(d, ["name", "amount", "category", "paymentMethod", "day", "active", "lastAdded"])),
      goals: goals.map((d) => pick(d, ["name", "target", "saved", "color", "completedOn", "usedOn", "asExpense"])),
      incomes: incomes.map((d) => pick(d, ["month", "amount"])),
      accounts: accounts.map((d) => ({
        name: d.name,
        type: d.type,
        balance: d.balance,
        entries: d.entries.map((e) => pick(e, ["kind", "amount", "note", "date"])),
      })),
      expenses: expenses.map((d) => pick(d, ["amount", "category", "date", "description", "paymentMethod", "isRecurring"])),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ---------- reading a file ----------
const isStr = (v) => typeof v === "string" && v.trim() !== "";
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const toDate = (v) => {
  const d = new Date(v);
  return v && !Number.isNaN(d.getTime()) ? d : null;
};
const optDate = (v) => (v ? toDate(v) || undefined : undefined);

// each cleaner returns a safe object, or null when the row is broken (that row is skipped)
const cleaners = {
  expenses: (r) => {
    const date = toDate(r.date);
    if (!isNum(r.amount) || r.amount < 0 || !isStr(r.category) || !date) return null;
    return {
      amount: r.amount,
      category: r.category.trim(),
      date,
      description: typeof r.description === "string" ? r.description : "",
      paymentMethod: isStr(r.paymentMethod) ? r.paymentMethod : "Cash",
      isRecurring: r.isRecurring === true,
    };
  },
  categories: (r) => (isStr(r.name) && isStr(r.color) ? { name: r.name.trim(), color: r.color.trim() } : null),
  budgets: (r) => (isStr(r.category) && isNum(r.limit) && r.limit >= 0 ? { category: r.category.trim(), limit: r.limit } : null),
  recurring: (r) =>
    isStr(r.name) && isNum(r.amount) && r.amount >= 0 && isStr(r.category) && isNum(r.day) && r.day >= 1 && r.day <= 31
      ? {
          name: r.name.trim(),
          amount: r.amount,
          category: r.category.trim(),
          paymentMethod: isStr(r.paymentMethod) ? r.paymentMethod : "Cash",
          day: r.day,
          active: r.active !== false,
          lastAdded: isStr(r.lastAdded) ? r.lastAdded : undefined,
        }
      : null,
  goals: (r) =>
    isStr(r.name) && isNum(r.target) && r.target > 0
      ? {
          name: r.name.trim(),
          target: r.target,
          saved: isNum(r.saved) && r.saved >= 0 ? r.saved : 0,
          color: isStr(r.color) ? r.color : undefined,
          completedOn: optDate(r.completedOn),
          usedOn: optDate(r.usedOn),
          asExpense: r.asExpense === true,
        }
      : null,
  incomes: (r) => (isStr(r.month) && /^\d{4}-(0[1-9]|1[0-2])$/.test(r.month) && isNum(r.amount) && r.amount >= 0 ? { month: r.month, amount: r.amount } : null),
  accounts: (r) => {
    if (!isStr(r.name) || !isNum(r.balance) || r.balance < 0) return null;
    const entries = (Array.isArray(r.entries) ? r.entries : [])
      .slice(0, 2000)
      .map((e) => {
        const date = e && optDate(e.date);
        return e && ["dep", "wd", "fix"].includes(e.kind) && isNum(e.amount) ? { kind: e.kind, amount: e.amount, note: typeof e.note === "string" ? e.note.slice(0, 120) : "", date: date || new Date() } : null;
      })
      .filter(Boolean);
    return { name: r.name.trim().slice(0, 60), type: ["Bank", "FD", "Cash", "Other"].includes(r.type) ? r.type : "Other", balance: r.balance, entries };
  },
};

// what makes two rows "the same thing" when merging
const keys = {
  expenses: (r) => [r.amount, r.category, new Date(r.date).toISOString(), r.description || "", r.paymentMethod || "Cash"].join("|"),
  categories: (r) => r.name.toLowerCase(),
  budgets: (r) => r.category.toLowerCase(),
  recurring: (r) => [r.name.toLowerCase(), r.amount, r.category, r.day].join("|"),
  goals: (r) => [r.name.toLowerCase(), r.target].join("|"),
  incomes: (r) => r.month,
  accounts: (r) => r.name.toLowerCase(),
};

const models = { expenses: expenseModel, categories: categoryModel, budgets: budgetModel, recurring: recurringModel, goals: goalModel, incomes: monthIncomeModel, accounts: accountModel };

const cleanSettings = (s) => {
  const out = {};
  if (!s || typeof s !== "object") return out;
  if (isNum(s.monthlyIncome) && s.monthlyIncome >= 0) out.monthlyIncome = s.monthlyIncome;
  if (["midnight", "aurora", "sunset", "royal", "ocean", "graphite", "gold"].includes(s.theme)) out.theme = s.theme;
  if (s.notifPrefs && typeof s.notifPrefs === "object") {
    ["warn", "over", "rec", "big", "goal", "sum"].forEach((k) => {
      if (typeof s.notifPrefs[k] === "boolean") out[`notifPrefs.${k}`] = s.notifPrefs[k];
    });
  }
  if ([50, 70, 80, 90].includes(s.alertPercent)) out.alertPercent = s.alertPercent;
  if (isNum(s.bigLimit) && s.bigLimit >= 0) out.bigLimit = s.bigLimit;
  if ([0, 7, 30, 90].includes(s.autoDeleteDays)) out.autoDeleteDays = s.autoDeleteDays;
  return out;
};

// checks the whole file; returns { error } or { rows, settings, bad }
const readFile = (data) => {
  if (!data || typeof data !== "object" || data.format !== FORMAT) return { error: "This is not an Expense Tracker backup file" };
  if (!isNum(data.version) || data.version > VERSION) return { error: "This backup is from a newer version of the app" };
  const rows = {};
  const bad = {};
  for (const kind of KINDS) {
    const list = data[kind] === undefined ? [] : data[kind];
    if (!Array.isArray(list)) return { error: `The backup file is damaged (${kind})` };
    if (list.length > MAX_ROWS) return { error: `Too many ${kind} in the file` };
    rows[kind] = [];
    bad[kind] = 0;
    for (const r of list) {
      const clean = r && typeof r === "object" ? cleaners[kind](r) : null;
      if (clean) rows[kind].push(clean);
      else bad[kind] += 1;
    }
  }
  return { rows, bad, settings: cleanSettings(data.settings) };
};

// splits the file rows into new ones and ones that are already in the account.
// counting (not just "seen") so two identical real expenses are not mixed up
const splitNew = async (userId, kind, fileRows) => {
  const existing = await models[kind].find({ userId });
  const left = {};
  existing.forEach((d) => {
    const k = keys[kind](d);
    left[k] = (left[k] || 0) + 1;
  });
  const fresh = [];
  let already = 0;
  fileRows.forEach((r) => {
    const k = keys[kind](r);
    if (left[k] > 0) {
      // names (categories, budgets, goals) are one per name; expenses can really repeat
      if (kind === "expenses" || kind === "recurring") left[k] -= 1;
      already += 1;
    } else {
      fresh.push(r);
      if (kind !== "expenses" && kind !== "recurring") left[k] = 1;
    }
  });
  return { fresh, already };
};

// ---------- preview ----------
const previewImport = async (req, res) => {
  try {
    const file = readFile(req.body.data);
    if (file.error) return res.status(400).json({ message: file.error });
    const counts = {};
    for (const kind of KINDS) {
      const { fresh, already } = await splitNew(req.user.id, kind, file.rows[kind]);
      counts[kind] = { inFile: file.rows[kind].length, fresh: fresh.length, already, skipped: file.bad[kind] };
    }
    res.status(200).json({
      counts,
      exportedAt: req.body.data.exportedAt || null,
      version: req.body.data.version,
      hasSettings: Object.keys(file.settings).length > 0,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ---------- import ----------
const importData = async (req, res) => {
  try {
    const userId = req.user.id;
    const { mode } = req.body;
    if (mode !== "merge" && mode !== "replace") return res.status(400).json({ message: "Mode must be merge or replace" });
    const file = readFile(req.body.data);
    if (file.error) return res.status(400).json({ message: file.error });

    const added = {};
    const skipped = {};

    if (mode === "merge") {
      for (const kind of KINDS) {
        const { fresh, already } = await splitNew(userId, kind, file.rows[kind]);
        if (fresh.length) await models[kind].insertMany(fresh.map((r) => ({ ...r, userId })));
        added[kind] = fresh.length;
        skipped[kind] = already;
      }
      // merging only fills the income in when it is still empty
      const user = await userModel.findById(userId);
      if (!user.monthlyIncome && file.settings.monthlyIncome) {
        user.monthlyIncome = file.settings.monthlyIncome;
        await user.save();
      }
    } else {
      // all or nothing: if anything fails, the old data stays
      await runInTransaction(async (session) => {
        for (const kind of KINDS) {
          await models[kind].deleteMany({ userId }, { session });
          if (file.rows[kind].length) await models[kind].insertMany(file.rows[kind].map((r) => ({ ...r, userId })), { session });
          added[kind] = file.rows[kind].length;
          skipped[kind] = 0;
        }
        await notificationModel.deleteMany({ userId }, { session });
        if (Object.keys(file.settings).length) await userModel.updateOne({ _id: userId }, { $set: file.settings }, { session });
      });
    }
    res.status(200).json({ mode, added, skipped });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { exportData, previewImport, importData };
