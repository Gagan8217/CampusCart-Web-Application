const express = require("express");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const nodemailer = require("nodemailer");

const User = require("../models/User");
const PasswordReset = require("../models/PasswordReset");

const router = express.Router();

// ========================================
// CONFIGURATION
// ========================================

const OTP_EXPIRY = 10 * 60 * 1000;
const RESEND_COOLDOWN = 60 * 1000;
const MAX_ATTEMPTS = 5;

// ========================================
// GMAIL SMTP CONFIGURATION
// ========================================

const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    requireTLS: true,

    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD
    },

    tls: {
        minVersion: "TLSv1.2"
    }
});

// ========================================
// GENERATE OTP
// ========================================

function generateOTP() {
    return crypto.randomInt(100000, 1000000).toString();
}

// ========================================
// HASH OTP
// ========================================

function hashOTP(email, otp) {
    const secret =
        process.env.OTP_HASH_SECRET ||
        process.env.JWT_SECRET;

    if (!secret) {
        throw new Error("OTP hashing secret is not configured.");
    }

    return crypto
        .createHmac("sha256", secret)
        .update(`${email}:${otp}`)
        .digest("hex");
}

// ========================================
// SEND PASSWORD RESET OTP
// ========================================

router.post("/forgot", async (req, res) => {
    try {
        const email = String(req.body.email || "")
            .trim()
            .toLowerCase();

        const genericMessage =
            "If an account exists with this email, a password reset code will be sent.";

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({
                message: "Please enter a valid email address."
            });
        }

        if (
            !process.env.EMAIL_USER ||
            !process.env.EMAIL_APP_PASSWORD
        ) {
            return res.status(503).json({
                message: "Email service is not configured."
            });
        }

        const user = await User.findOne({ email });

        // Do not reveal whether an account exists.
        if (!user || user.isActive === false) {
            return res.status(200).json({
                message: genericMessage
            });
        }

        // Check resend cooldown.
        const existingReset = await PasswordReset.findOne({ email });

        if (
            existingReset &&
            Date.now() -
                new Date(existingReset.lastSentAt).getTime()
                < RESEND_COOLDOWN
        ) {
            return res.status(200).json({
                message: genericMessage
            });
        }

        // Generate and hash OTP.
        const otp = generateOTP();
        const otpHash = hashOTP(email, otp);

        // Save OTP details in MongoDB.
        await PasswordReset.findOneAndUpdate(
            { email },
            {
                otpHash,
                expiresAt: new Date(Date.now() + OTP_EXPIRY),
                lastSentAt: new Date(),
                attempts: 0
            },
            {
                upsert: true,
                returnDocument: "after",
                setDefaultsOnInsert: true
            }
        );

        // Send OTP through Gmail.
        try {
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: email,
                subject: "CampusCart Password Reset OTP",

                text: `
Hello ${user.name},

Your CampusCart password reset OTP is:

${otp}

This OTP is valid for 10 minutes.

Do not share this OTP with anyone.

If you did not request a password reset, please ignore this email.

CampusCart Team
                `
            });

        } catch (emailError) {
            await PasswordReset.deleteOne({
                email,
                otpHash
            });

            throw emailError;
        }

        res.status(200).json({
            message: genericMessage
        });

    } catch (error) {
        console.error("SEND OTP ERROR:", error);

        res.status(500).json({
            message: "Unable to send OTP. Please try again later."
        });
    }
});

// ========================================
// VERIFY OTP AND RESET PASSWORD
// ========================================

router.post("/reset", async (req, res) => {
    try {
        const email = String(req.body.email || "")
            .trim()
            .toLowerCase();

        const otp = String(req.body.otp || "").trim();

        const newPassword = String(req.body.newPassword || "");

        // Validate input.
        if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
            !/^\d{6}$/.test(otp) ||
            newPassword.length < 8 ||
            newPassword.length > 128
        ) {
            return res.status(400).json({
                message:
                    "Please enter valid details. Password must be at least 8 characters."
            });
        }

        // Find OTP record.
        const resetRecord = await PasswordReset.findOne({ email });

        if (!resetRecord) {
            return res.status(400).json({
                message:
                    "Invalid or expired OTP. Request a new OTP."
            });
        }

        // Check OTP expiry.
        if (resetRecord.expiresAt <= new Date()) {
            await PasswordReset.deleteOne({ email });

            return res.status(400).json({
                message:
                    "OTP has expired. Please request a new OTP."
            });
        }

        // Check maximum attempts.
        if (resetRecord.attempts >= MAX_ATTEMPTS) {
            await PasswordReset.deleteOne({ email });

            return res.status(429).json({
                message:
                    "Too many incorrect attempts. Please request a new OTP."
            });
        }

        // Verify OTP securely.
        const enteredHash = hashOTP(email, otp);

        const storedBuffer = Buffer.from(
            resetRecord.otpHash,
            "hex"
        );

        const enteredBuffer = Buffer.from(
            enteredHash,
            "hex"
        );

        const isOTPValid =
            storedBuffer.length === enteredBuffer.length &&
            crypto.timingSafeEqual(
                storedBuffer,
                enteredBuffer
            );

        if (!isOTPValid) {
            resetRecord.attempts += 1;

            await resetRecord.save();

            return res.status(400).json({
                message: "Incorrect OTP. Please try again."
            });
        }

        // Find registered student.
        const user = await User.findOne({ email });

        if (!user || user.isActive === false) {
            await PasswordReset.deleteOne({ email });

            return res.status(400).json({
                message: "Unable to reset this account."
            });
        }

        // Hash and update new password.
        user.password = await bcrypt.hash(newPassword, 10);

        await user.save();

        // Delete OTP after successful reset.
        await PasswordReset.deleteOne({ email });

        res.status(200).json({
            message:
                "Password reset successful! Please login with your new password."
        });

    } catch (error) {
        console.error("PASSWORD RESET ERROR:", error);

        res.status(500).json({
            message:
                "Password reset failed. Please try again."
        });
    }
});

// ========================================
// EXPORT ROUTER
// ========================================

module.exports = router;