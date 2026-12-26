const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const expenseRoutes = require('./routes/expenseRoutes'); //import routes from routes/expenseRoutes.js
const authRoutes = require('./routes/authRoutes'); //import routes from routes/authRoutes.js
const summaryRoutes = require('./routes/summaryRoutes'); //import routes from routes/summaryRoutes.js
const savingsRoutes = require('./routes/savingsRoutes'); //import routes from routes/savingsRoutes.js
const goalRoutes = require('./routes/goalRoutes'); //import routes from routes/goalRoutes.js
const categoryRoutes = require('./routes/categoryRoutes'); //import routes from routes/categoryRoutes.js
const budgetRoutes = require('./routes/budgetRoutes'); //import routes from routes/budgetRoutes.js
const recurringRoutes = require('./routes/recurringRoutes'); //import routes from routes/recurringRoutes.js

const connectDB = require('./config/db'); //import connectDB function from config/db.js

// Connect to database
connectDB();  //server start hobar aga database connect hobe


const app = express(); //express app create

app.use(cors());

// Middleware
app.use(express.json()); //body parser

// Routes
app.use('/api/expenses', expenseRoutes); //use routes from routes/expenseRoutes.js
app.use('/api/auth', authRoutes); //use routes from routes/authRoutes.js
app.use('/api/summary', summaryRoutes); //use routes from routes/summaryRoutes.js
app.use('/api/savings', savingsRoutes); //use routes from routes/savingsRoutes.js
app.use('/api/goals', goalRoutes); //use routes from routes/goalRoutes.js
app.use('/api/categories', categoryRoutes); //use routes from routes/categoryRoutes.js
app.use('/api/budgets', budgetRoutes); //use routes from routes/budgetRoutes.js
app.use('/api/recurring', recurringRoutes); //use routes from routes/recurringRoutes.js


app.listen(process.env.PORT || 3003, ()=>{
    console.log(`server is running on port ${process.env.PORT || 3003}`);
})