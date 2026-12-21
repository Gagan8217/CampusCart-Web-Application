const mongoose = require("mongoose");

// ========================================
// NOTIFICATION SCHEMA
// ========================================

const notificationSchema = new mongoose.Schema(
    {
        message: {
            type: String,
            required: true
        },

        productId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product"
        },

        productName: {
            type: String
        },

        type: {
            type: String,
            enum: ["product_sold"],
            default: "product_sold"
        },

        isRead: {
            type: Boolean,
            default: false
        },

        createdAt: {
            type: Date,
            default: Date.now
        }
    }
);

// ========================================
// USER SCHEMA
// ========================================

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        usn: {
            type: String,
            required: true,
            unique: true,
            uppercase: true,
            trim: true
        },

        password: {
            type: String,
            required: true
        },

        // User Role
        role: {
            type: String,
            enum: ["student", "admin"],
            default: "student"
        },

        // Account Activation Status
        isActive: {
            type: Boolean,
            default: true
        },

        // Products saved by the student
        wishlist: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Product"
            }
        ],

        // Notifications received by the student
        notifications: {
            type: [notificationSchema],
            default: []
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("User", userSchema);