const mongoose = require("mongoose");

const connect_db = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("MongoDB connected");
    } catch (error) {
        console.error("Database connection failed:", error.message);
    }
};

module.exports = connect_db;