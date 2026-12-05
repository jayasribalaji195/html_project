const jwt = require("jsonwebtoken");
const User = require("../models/user.models");

const auth_middleware = async (req, res, next) => {
    try {
        const authorization = req.headers.authorization || "";
        const bearer_token = authorization.startsWith("Bearer ")
            ? authorization.slice(7)
            : null;
        const token = bearer_token || req.cookies?.token;

        if (!token) {
            return res.status(401).json({ message: "Access denied. Please login first" });
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET || "dev-secret-change-me"
        );
        const user_id = decoded.id || decoded.user_id;
        const user = await User.findById(user_id).select("-password");
        if (!user) {
            return res.status(401).json({ message: "User not found" });
        }

        req.user = user;
        next();
    } catch (error) {
        return res.status(401).json({ message: "Invalid or expired token" });
    }
};

module.exports = auth_middleware;