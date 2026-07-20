const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const mongoose = require("mongoose");
const connectDB = require("./config/db");

dotenv.config();

// Connect Database (Initial check)
connectDB().catch(err => console.error("Initial connection error:", err.message));

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Database connection middleware for Serverless/cold starts
app.use(async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (err) {
        console.error("Database middleware connection failure:", err.message);
        res.status(500).json({
            message: "Database connection failed",
            error: err.message
        });
    }
});

// Routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/outlets", require("./routes/outlets"));
app.use("/api/products", require("./routes/products"));
app.use("/api/sales", require("./routes/sales"));
app.use("/api/orders", require("./routes/orders"));

// Test Route
app.get("/", (req, res) => {
    res.send("Metro Retail Inventory Dashboard API is Running...");
});

// Health check endpoint
app.get("/health", (req, res) => {
    res.json({
        status: "ok",
        database: mongoose.connection.readyState === 1 ? "connected" : "disconnected"
    });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

module.exports = app;