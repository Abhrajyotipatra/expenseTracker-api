const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    userName: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
    password: {
      type: String,
      required: true,
    },
    monthlyIncome: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  },
);

const user = mongoose.model('User', userSchema);

module.exports = user;
