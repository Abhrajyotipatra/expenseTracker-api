const userModel = require("../models/User");

const getIncome = async (req, res) => {
  try {
    const user = await userModel.findById(req.user.id);
    res.status(200).json({ monthlyIncome: user.monthlyIncome || 0 });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const updateIncome = async (req, res) => {
  try {
    const monthlyIncome = Number(req.body.monthlyIncome);
    if (!(monthlyIncome >= 0)) {
      return res.status(400).json({ message: "Income must be 0 or more" });
    }
    await userModel.findByIdAndUpdate(req.user.id, { monthlyIncome });
    res.status(200).json({ monthlyIncome });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getIncome, updateIncome };
