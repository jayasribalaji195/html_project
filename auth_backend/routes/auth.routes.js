const express = require("express");
const router = express.Router();

const {
    register_user,
    login_user,
    get_profile,
    send_registration_otp,
    verify_registration_otp
} = require("../controller/auth.controller");

const auth_middleware = require("../middlewares/auth.middleware");

router.post("/register", register_user);
router.post("/login", login_user);
router.post("/send-registration-otp", send_registration_otp);
router.post("/verify-registration-otp", verify_registration_otp);
router.get("/profile", auth_middleware, get_profile);

module.exports = router;
