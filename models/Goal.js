const mongoose = require("mongoose");

const goalSchema = new mongoose.Schema(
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
    target: {
      type: Number,
      required: true,
    },
    saved: {
      type: Number,
      default: 0,
    },
    color: {
      type: String,
    },
    completedOn: {
      type: Date,
    },
    usedOn: {
      type: Date,
    },
    asExpense: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

const Goal = mongoose.model("Goal", goalSchema);

module.exports = Goal;
