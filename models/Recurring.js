const mongoose = require("mongoose");

const recurringSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    category: {
      type: String,
      required: true,
    },
    paymentMethod: {
      type: String,
      default: "Cash",
    },
    day: {
      type: Number,
      required: true,
    },
    active: {
      type: Boolean,
      default: true,
    },
    // last month this item was added as an expense, like "2026-12"
    lastAdded: {
      type: String,
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("Recurring", recurringSchema);
