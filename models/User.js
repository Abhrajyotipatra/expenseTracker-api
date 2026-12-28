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
    // app look: midnight, aurora, sunset, royal, ocean, graphite, gold
    theme: {
      type: String,
      default: "midnight",
    },
    // which notification types the user wants to see
    notifPrefs: {
      warn: { type: Boolean, default: true },
      over: { type: Boolean, default: true },
      rec: { type: Boolean, default: true },
      big: { type: Boolean, default: true },
      goal: { type: Boolean, default: true },
      sum: { type: Boolean, default: true },
    },
    // alert when a category budget reaches this percent
    alertPercent: {
      type: Number,
      default: 80,
    },
    // one expense above this amount is a "large expense"
    bigLimit: {
      type: Number,
      default: 5000,
    },
    // last month that already got its summary notification, like "2026-11"
    lastSummary: {
      type: String,
    },
    // app lock PIN (4 digits, stored as a hash) and wrong tries in a row
    pinHash: {
      type: String,
    },
    pinFails: {
      type: Number,
      default: 0,
    },
    // profile photo kept on ImageKit
    photoUrl: {
      type: String,
    },
    photoFileId: {
      type: String,
    },
    // when the JSON backup was last downloaded
    lastBackupAt: {
      type: Date,
    },
    // old notifications are deleted after this many days (0 = keep forever)
    autoDeleteDays: {
      type: Number,
      default: 30,
    },
  },
  {
    timestamps: true,
  },
);

const user = mongoose.model('User', userSchema);

module.exports = user;
