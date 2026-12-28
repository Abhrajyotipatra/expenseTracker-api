const express = require("express");
const router = express.Router();
const {registerUser, loginUser, refreshSession, logoutUser} = require('../controllers/authController');

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/refresh', refreshSession);
router.post('/logout', logoutUser);

module.exports = router;
