const mongoose = require("mongoose");

// income of one month, like "2026-12". Each month keeps its own income.
const monthIncomeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    month: {
      type: String,
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    timestamps: true,
  },
);

monthIncomeSchema.index({ userId: 1, month: 1 }, { unique: true });

module.exports = mongoose.model("MonthIncome", monthIncomeSchema);
