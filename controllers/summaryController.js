const expenseModel = require("../models/Expense");
const mongoose = require("mongoose");

// New function to get total spent
const getTotalSpent = async (req, res) => {
    try{
        const totalSpent = await expenseModel.aggregate([
            {$match: {userId: new mongoose.Types.ObjectId(req.user.id)}},
            {$group: {_id: null, total: {$sum: "$amount"}}}
        ])
        const total = totalSpent.length > 0 ? totalSpent[0].total : 0;
        res.status(200).json({ totalSpent: total });

    }catch(err){
        res.status(500).json({ message: err.message });
    }
}

// New function to get category-wise total
const getCategoryWiseTotal = async (req, res) => {
    try{
        const categoryWiseTotal = await expenseModel.aggregate([
            {$match: {userId: new mongoose.Types.ObjectId(req.user.id)}},
            {$group: {_id: "$category", total: {$sum: "$amount"}}}
        ])
        const result = categoryWiseTotal.map(item => ({ category: item._id, total: item.total }));
        res.status(200).json(result);

    }catch(err){
        res.status(500).json({ message: err.message });
    }

}

// New function to get monthly total
const getMonthlyTotal = async (req, res) => {
    try{
        const monthlyTotal = await expenseModel.aggregate([
            {$match: {userId: new mongoose.Types.ObjectId(req.user.id)}},
            { $group: { _id: { year: { $year: "$date" }, month: { $month: "$date" } }, total: { $sum: "$amount" } } }
        ]);
        const result = monthlyTotal.map(item => ({ year: item._id.year, month: item._id.month, total: item.total }));
        res.status(200).json(result);

    }catch(err){
        res.status(500).json({ message: err.message });
    }
}

module.exports = {
    getTotalSpent,
    getCategoryWiseTotal,
    getMonthlyTotal
}
