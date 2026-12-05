const express = require('express');
const dotenv = require('dotenv');
dotenv.config();

const cors = require('cors');
const cookie_parser = require('cookie-parser');

const connect_db = require('./config/db');

const auth_routes = require('./routes/auth.routes');
const ai_routes = require('./routes/ai.routes');  // NEW

const app = express();

app.use(cors({
    origin: 'http://localhost:5173',
    credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookie_parser());

// Routes
app.use("/api/auth", auth_routes);
app.use("/api/ai", ai_routes);  // NEW

connect_db();

app.get('/', (req, res) => {
    res.status(200).json({
        message: 'Authentication API is running'
    });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});