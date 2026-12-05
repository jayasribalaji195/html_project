const express = require("express");
const router = express.Router();

const { ask_ai } = require("../controller/ai.controller");
const auth_middleware = require("../middlewares/auth.middleware");
const ai_rate_limiter = require("../middlewares/rate_limit.middleware");

router.post("/ask", auth_middleware, ai_rate_limiter, ask_ai);

module.exports = router;