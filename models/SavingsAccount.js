const mongoose = require("mongoose");

// one place where the user keeps savings outside the app (bank, FD, cash).
// only a name and a balance are kept, never an account number.
const entrySchema = new mongoose.Schema(
  {
    // dep = deposit, wd = withdraw, fix = balance corrected to match the bank
    kind: {
      type: String,
      enum: ["dep", "wd", "fix"],
      required: true,
    },
    // fix entries store the difference (can be negative)
    amount: {
      type: Number,
      required: true,
    },
    note: {
      type: String,
      default: "",
    },
    date: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true },
);

const savingsAccountSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ["Bank", "FD", "Cash", "Other"],
      default: "Bank",
    },
    balance: {
      type: Number,
      default: 0,
      min: 0,
    },
    entries: [entrySchema],
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("SavingsAccount", savingsAccountSchema);
