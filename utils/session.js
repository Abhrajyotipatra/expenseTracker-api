const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const refreshTokenModel = require("../models/RefreshToken");

const REFRESH_DAYS = 60;
const DAY = 24 * 60 * 60 * 1000;

const hash = (token) => crypto.createHash("sha256").update(token).digest("hex");
const expiry = () => new Date(Date.now() + REFRESH_DAYS * DAY);

// short life access token (15 minutes); the refresh token gets a new one when it expires
const signAccessToken = (userId) => jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: "15m" });

// login: a new refresh token for this device, valid 60 days
const startSession = async (userId) => {
  const refreshToken = crypto.randomBytes(48).toString("hex");
  await refreshTokenModel.create({ userId, tokenHash: hash(refreshToken), expiresAt: expiry() });
  return { token: signAccessToken(userId), refreshToken };
};

// every refresh moves the 60 days forward, so using the app regularly never logs you out
const renewSession = async (refreshToken) => {
  const row = await refreshTokenModel.findOne({ tokenHash: hash(String(refreshToken || "")) });
  if (!row || row.expiresAt < new Date()) return null;
  row.expiresAt = expiry();
  await row.save();
  return { userId: row.userId, token: signAccessToken(row.userId) };
};

const endSession = (refreshToken) => refreshTokenModel.deleteMany({ tokenHash: hash(String(refreshToken || "")) });

const endAllSessions = (userId) => refreshTokenModel.deleteMany({ userId });

// the user fields the app is allowed to see (never the password or PIN hash)
const publicUser = (user) => ({ _id: user._id, userName: user.userName, email: user.email });

module.exports = { startSession, renewSession, endSession, endAllSessions, publicUser };
