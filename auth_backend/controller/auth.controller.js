const bcrypt = require("bcryptjs");
const User = require("../models/user.models");
const Otp = require("../models/otp.models");
const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer");

const create_mail_transporter = () => {
    if (!process.env.SMTP_HOST) {
        return null;
    }

    return nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === "true",
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
        }
    });
};

const send_registration_otp = async (req, res) => {
    try {
        const email = String(req.body.email || "").trim().toLowerCase();
        if (!email) {
            return res.status(400).json({ success: false, message: "Email is required" });
        }

        const existing_user = await User.findOne({ email });
        if (existing_user) {
            return res.status(409).json({ success: false, message: "Email already registered" });
        }

        const otp = String(Math.floor(100000 + Math.random() * 900000));
        const otpHash = await bcrypt.hash(otp, 10);

        await Otp.findOneAndUpdate(
            { email },
            {
                otpHash,
                expiresAt: new Date(Date.now() + 10 * 60 * 1000),
                verified: false
            },
            { upsert: true, setDefaultsOnInsert: true }
        );

        const transporter = create_mail_transporter();
        if (!transporter) {
            console.log(`Registration OTP for ${email}: ${otp}`);
            return res.status(200).json({
                success: true,
                message: "OTP generated. Configure SMTP_HOST to send it by email.",
                developmentOtp: otp
            });
        }

        await transporter.sendMail({
            from: process.env.SMTP_FROM || process.env.SMTP_USER,
            to: email,
            subject: "Your registration verification code",
            text: `Your one-time verification code is ${otp}. It expires in 10 minutes.`,
            html: `<p>Your one-time verification code is <strong>${otp}</strong>.</p><p>It expires in 10 minutes.</p>`
        });

        res.status(200).json({ success: true, message: "OTP sent to your email" });
    } catch (error) {
        console.log("Send OTP error:", error.message);
        res.status(500).json({ success: false, message: "Could not send OTP" });
    }
};

const verify_registration_otp = async (req, res) => {
    try {
        const email = String(req.body.email || "").trim().toLowerCase();
        const otp = String(req.body.otp || "").trim();

        if (!email || !/^\d{6}$/.test(otp)) {
            return res.status(400).json({ success: false, message: "Email and a 6-digit OTP are required" });
        }

        const otpRecord = await Otp.findOne({ email });
        if (!otpRecord || otpRecord.expiresAt <= new Date()) {
            return res.status(400).json({ success: false, message: "OTP expired or not requested" });
        }

        const isValid = await bcrypt.compare(otp, otpRecord.otpHash);
        if (!isValid) {
            return res.status(401).json({ success: false, message: "Invalid OTP" });
        }

        otpRecord.verified = true;
        otpRecord.expiresAt = new Date(Date.now() + 10 * 60 * 1000);
        await otpRecord.save();

        res.status(200).json({ success: true, message: "Email verified" });
    } catch (error) {
        console.log("Verify OTP error:", error.message);
        res.status(500).json({ success: false, message: "Could not verify OTP" });
    }
};

// ================= REGISTER USER =================

const register_user = async (req, res) => {
    try {
        const { name, email, password } = req.body;
        const normalizedEmail = String(email || "").trim().toLowerCase();

        // Check required fields
        if (!name || !normalizedEmail || !password) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        // Check existing user
        const existing_user = await User.findOne({ email: normalizedEmail });

        if (existing_user) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        const otpRecord = await Otp.findOne({
            email: normalizedEmail,
            verified: true,
            expiresAt: { $gt: new Date() }
        });
        if (!otpRecord) {
            return res.status(403).json({
                success: false,
                message: "Please verify your email with the OTP first"
            });
        }

        // Hash password
        const hashed_password = await bcrypt.hash(password, 10);

        // Create user
        const new_user = await User.create({
            name,
            email: normalizedEmail,
            password: hashed_password
        });
        await Otp.deleteOne({ email: normalizedEmail });

        res.status(201).json({
            success: true,
            message: "Registration successful",
            user: {
                id: new_user._id,
                name: new_user.name,
                email: new_user.email,
                role: new_user.role
            }
        });

    } catch (error) {
        console.log("Registration error:", error.message);

        res.status(500).json({
            success: false,
            message: "Something went wrong"
        });
    }
};


// ================= LOGIN USER =================

const login_user = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Check required fields
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        // Find user by email
        const existing_user = await User.findOne({ email });

        if (!existing_user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        
        const is_password_valid = await bcrypt.compare(
            password,
            existing_user.password
        );

        if (!is_password_valid) {
            return res.status(401).json({
                success: false,
                message: "Invalid password"
            });
        }

        
        const token = jwt.sign(
            {
                user_id: existing_user._id,
                role: existing_user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );

        // Store token in cookie
        res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 24 * 60 * 60 * 1000
        });

        // Send response
        res.status(200).json({
            success: true,
            message: "Login successful",
            user: {
                id: existing_user._id,
                name: existing_user.name,
                email: existing_user.email,
                role: existing_user.role
            }
        });

    } catch (error) {
        console.log("Login error:", error.message);

        res.status(500).json({
            success: false,
            message: "Something went wrong"
        });
    }
};

const get_profile = async (req, res) => {
    return res.status(200).json({
        success: true,
        user: req.user
    });
};

module.exports = {
    register_user,
    login_user,
    get_profile,
    send_registration_otp,
    verify_registration_otp
};