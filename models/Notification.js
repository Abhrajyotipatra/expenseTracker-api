const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // warn = budget almost used, over = budget crossed, rec = recurring added,
    // big = large expense, goal = savings goal reached, sum = monthly summary
    kind: {
      type: String,
      enum: ["warn", "over", "rec", "big", "goal", "sum"],
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    read: {
      type: Boolean,
      default: false,
    },
    // makes sure the same alert is created only once, like "over:Shopping:2026-12"
    key: {
      type: String,
    },
  },
  {
    timestamps: true,
  },
);

notificationSchema.index({ userId: 1, key: 1 }, { unique: true, partialFilterExpression: { key: { $type: "string" } } });

module.exports = mongoose.model("Notification", notificationSchema);
