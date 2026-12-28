const bcrypt = require("bcryptjs");
const userModel = require("../models/User");
const { endAllSessions } = require("../utils/session");

const MAX_TRIES = 5;
const validPin = (pin) => /^\d{4}$/.test(String(pin));

// set the PIN the first time, or change it (then the current PIN is needed)
const setPin = async (req, res) => {
  try {
    const { pin, currentPin } = req.body;
    if (!validPin(pin)) return res.status(400).json({ message: "PIN must be 4 digits" });
    const user = await userModel.findById(req.user.id);
    if (user.pinHash && !(await bcrypt.compare(String(currentPin || ""), user.pinHash))) {
      return res.status(400).json({ message: "Current PIN is wrong" });
    }
    user.pinHash = await bcrypt.hash(String(pin), 10);
    user.pinFails = 0;
    await user.save();
    res.status(200).json({ hasPin: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// checks the PIN on the lock screen. 5 wrong tries in a row log the user out everywhere.
const verifyPin = async (req, res) => {
  try {
    const user = await userModel.findById(req.user.id);
    if (!user.pinHash) return res.status(400).json({ message: "No PIN is set" });
    if (await bcrypt.compare(String(req.body.pin || ""), user.pinHash)) {
      if (user.pinFails) {
        user.pinFails = 0;
        await user.save();
      }
      return res.status(200).json({ ok: true });
    }
    user.pinFails += 1;
    if (user.pinFails >= MAX_TRIES) {
      user.pinFails = 0;
      await user.save();
      await endAllSessions(user._id);
      return res.status(423).json({ message: "Too many wrong PINs. Please login again.", loggedOut: true });
    }
    await user.save();
    res.status(400).json({ message: "Wrong PIN", triesLeft: MAX_TRIES - user.pinFails });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// turn the lock off (needs the current PIN)
const removePin = async (req, res) => {
  try {
    const user = await userModel.findById(req.user.id);
    if (user.pinHash && !(await bcrypt.compare(String(req.body.pin || ""), user.pinHash))) {
      return res.status(400).json({ message: "PIN is wrong" });
    }
    user.pinHash = undefined;
    user.pinFails = 0;
    await user.save();
    res.status(200).json({ hasPin: false });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { setPin, verifyPin, removePin };
