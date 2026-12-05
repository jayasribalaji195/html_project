const rate_limit = require("express-rate-limit");

const ai_rate_limiter = rate_limit({
    windowMs: 60 * 1000, // 1 minute
    limit: 1,            // 1 request per minute

    handler: (req, res) => {
        return res.status(429).json({
            message: "Too many requests. Try again after 1 minute."
        });
    },

    standardHeaders: true,
    legacyHeaders: false
});

module.exports = ai_rate_limiter;