//-----------------------------------------------------------
//imports of config
const express = require('express');
const app = express();

//parse incoming requests with JSON
app.use(express.json());

//imports authentocation routes
const authRoutes = require('./routes/authRoutes');

app.use('/api/auth', authRoutes);

app.get("/api/health", (req, res) => {
    res.status(200).json({ message: "HustleHub+ API running", status: "ok" });
});

module.exports = app;

//-----------------------------------------------------------EOF-----------------------------------------------------------\\