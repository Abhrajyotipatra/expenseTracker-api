const notificationModel = require("../models/Notification");
const userModel = require("../models/User");
const addRecurringExpenses = require("../utils/addRecurringExpenses");
const { ensureMonthlySummary } = require("../utils/notify");

// the user's notifications, newest first, only the types they have switched on
const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await userModel.findById(userId);
    await addRecurringExpenses(userId); // so auto-added expenses show up on the bell too
    await ensureMonthlySummary(userId);
    if (user.autoDeleteDays > 0) {
      const cutoff = new Date(Date.now() - user.autoDeleteDays * 24 * 60 * 60 * 1000);
      await notificationModel.deleteMany({ userId, createdAt: { $lt: cutoff } });
    }
    const on = Object.keys(user.notifPrefs.toObject ? user.notifPrefs.toObject() : user.notifPrefs).filter(
      (k) => user.notifPrefs[k] !== false,
    );
    const items = await notificationModel.find({ userId, kind: { $in: on } }).sort({ createdAt: -1 }).limit(100);
    res.status(200).json({ items, unread: items.filter((n) => !n.read).length });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const markRead = async (req, res) => {
  try {
    const n = await notificationModel.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { read: true },
      { new: true },
    );
    if (!n) return res.status(404).json({ message: "Notification not found" });
    res.status(200).json(n);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const markAllRead = async (req, res) => {
  try {
    await notificationModel.updateMany({ userId: req.user.id, read: false }, { read: true });
    res.status(200).json({ message: "All notifications marked as read" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const deleteNotification = async (req, res) => {
  try {
    const n = await notificationModel.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!n) return res.status(404).json({ message: "Notification not found" });
    res.status(200).json({ message: "Notification deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const clearAll = async (req, res) => {
  try {
    await notificationModel.deleteMany({ userId: req.user.id });
    res.status(200).json({ message: "All notifications cleared" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getNotifications, markRead, markAllRead, deleteNotification, clearAll };
