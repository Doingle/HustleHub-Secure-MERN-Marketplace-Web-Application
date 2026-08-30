//-----------------------------------------------------------
//imports of config
const express = require('express');
const app = express();

//parse incoming requests with JSON
app.use(express.json());

//-----------------------------------------------------------
//imports authentocation routes//routes
const authRoutes = require('./routes/authRoutes');

app.use('/api/auth', authRoutes);

app.get("/api/health", (req, res) => {
    res.status(200).json({ message: "HustleHub+ API running", status: "ok" });
});

//-----------------------------------------------------------
//error handling middleware
const errorHandler = require('./middleware/errorMiddleware');
app.use(errorHandler);

module.exports = app;

//-----------------------------------------------------------EOF-----------------------------------------------------------\\