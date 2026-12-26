const express = require('express');
const router = express.Router();
const { getTotalSpent, getCategoryWiseTotal, getMonthlyTotal } = require('../controllers/summaryController');
const authMiddleware = require('../middleware/authMiddleware');


// Add the new route for total spent
router.get('/total-spent', authMiddleware, getTotalSpent);

// Add the new route for category-wise total
router.get('/category-wise', authMiddleware, getCategoryWiseTotal);

// Add the new route for monthly total
router.get('/monthly', authMiddleware, getMonthlyTotal);

module.exports = router;