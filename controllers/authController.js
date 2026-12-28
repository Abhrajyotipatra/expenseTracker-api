const userModel = require("../models/User");
const bcrypt = require("bcryptjs");
const { startSession, renewSession, endSession, publicUser } = require("../utils/session");

const registerUser = async (req, res) => {
  try {
    const { userName, email, password } = req.body;
    const existingUser = await userModel.findOne({ email });
    if (existingUser) {
      res.status(400).json({ message: "User already exists" });
    } else {
      const hashedPassword = await bcrypt.hash(password, 10);
      const newUser = await userModel.create({
        userName,
        email,
        password: hashedPassword,
      });
      const session = await startSession(newUser._id);
      res.status(201).json({ User: publicUser(newUser), ...session });
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await userModel.findOne({ email });
    if (!user) {
      res.status(404).json({ message: "User not found" });
    } else {
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        res.status(400).json({ message: "Invalid password" });
      } else {
        const session = await startSession(user._id);
        res.status(200).json({ User: publicUser(user), ...session });
      }
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// the app sends the refresh token when the access token has expired
const refreshSession = async (req, res) => {
  try {
    const renewed = await renewSession(req.body.refreshToken);
    if (!renewed) return res.status(401).json({ message: "Session expired, please login again" });
    res.status(200).json({ token: renewed.token });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const logoutUser = async (req, res) => {
  try {
    await endSession(req.body.refreshToken);
    res.status(200).json({ message: "Logged out" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { registerUser, loginUser, refreshSession, logoutUser };
