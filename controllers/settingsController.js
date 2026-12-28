const userModel = require("../models/User");

const themes = ["midnight", "aurora", "sunset", "royal", "ocean", "graphite", "gold"];
const prefKeys = ["warn", "over", "rec", "big", "goal", "sum"];
const deleteOptions = [0, 7, 30, 90];

const shape = (user) => ({
  userName: user.userName,
  email: user.email,
  theme: user.theme,
  notifPrefs: prefKeys.reduce((acc, k) => ({ ...acc, [k]: user.notifPrefs[k] !== false }), {}),
  alertPercent: user.alertPercent,
  bigLimit: user.bigLimit,
  autoDeleteDays: user.autoDeleteDays,
  hasPin: !!user.pinHash,
  photoUrl: user.photoUrl || "",
  lastBackupAt: user.lastBackupAt || null,
});

const getSettings = async (req, res) => {
  try {
    const user = await userModel.findById(req.user.id);
    res.status(200).json(shape(user));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// only the fields that are sent are changed
const updateSettings = async (req, res) => {
  try {
    const { theme, notifPrefs, alertPercent, bigLimit, autoDeleteDays } = req.body;
    const user = await userModel.findById(req.user.id);
    if (theme !== undefined) {
      if (!themes.includes(theme)) return res.status(400).json({ message: "Unknown theme" });
      user.theme = theme;
    }
    if (notifPrefs !== undefined) {
      for (const k of prefKeys) {
        if (typeof notifPrefs[k] === "boolean") user.notifPrefs[k] = notifPrefs[k];
      }
    }
    if (alertPercent !== undefined) {
      const n = Number(alertPercent);
      if (!(n >= 1 && n <= 99)) return res.status(400).json({ message: "Alert percent must be between 1 and 99" });
      user.alertPercent = n;
    }
    if (bigLimit !== undefined) {
      const n = Number(bigLimit);
      if (!(n >= 0)) return res.status(400).json({ message: "Limit must be 0 or more" });
      user.bigLimit = n;
    }
    if (autoDeleteDays !== undefined) {
      const n = Number(autoDeleteDays);
      if (!deleteOptions.includes(n)) return res.status(400).json({ message: "Auto-delete must be 0, 7, 30 or 90 days" });
      user.autoDeleteDays = n;
    }
    await user.save();
    res.status(200).json(shape(user));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getSettings, updateSettings };
