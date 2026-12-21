const mongoose = require("mongoose");

// Review Schema
const reviewSchema = new mongoose.Schema(
    {
        studentName: {
            type: String,
            required: true
        },

        studentEmail: {
            type: String,
            required: true
        },

        rating: {
            type: Number,
            required: true,
            min: 1,
            max: 5
        },

        comment: {
            type: String,
            required: true,
            trim: true
        }
    },
    {
        timestamps: true
    }
);

// Product Schema
const productSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true
        },

        category: {
            type: String,
            required: true
        },

        price: {
            type: Number,
            required: true
        },

        condition: {
            type: String,
            required: true
        },

        description: {
            type: String,
            required: true
        },

        sellerName: {
            type: String,
            required: true
        },

        email: {
            type: String,
            required: true
        },

        usn: {
            type: String,
            required: true
        },

        phone: {
            type: String,
            required: true
        },

        image: {
            type: String,
            required: true
        },

        // Product Reviews
        reviews: [reviewSchema],

        // Product Availability Status
        status: {
            type: String,
            enum: ["Available", "Sold"],
            default: "Available"
        }
    },
    {
        timestamps: true
    }
);

const Product = mongoose.model("Product", productSchema);

module.exports = Product;