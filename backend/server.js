const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const cloudinary = require("cloudinary").v2;
const multer = require("multer");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const Product = require("./models/Product");
const User = require("./models/User");
const PasswordReset = require("./models/PasswordReset");

const app = express();

// ========================================
// MIDDLEWARE
// ========================================

app.use(cors());
app.use(express.json());

app.use("/api/password", require("./routes/passwordReset"));

// ========================================
// CLOUDINARY CONFIGURATION
// ========================================

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

// ========================================
// MULTER CONFIGURATION
// ========================================

const storage = multer.memoryStorage();

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024
    }
});

// ========================================
// TEST ROUTE
// ========================================

app.get("/", (req, res) => {
    res.send("CampusCart Backend Server is Running!");
});

// ========================================
// JWT AUTHENTICATION MIDDLEWARE
// ========================================

const authenticateUser = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Please login to continue."
            });
        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const user = await User.findById(decoded.userId)
            .select("-password");

        if (!user) {
            return res.status(401).json({
                message: "User account not found."
            });
        }

        if (user.isActive === false) {
            return res.status(403).json({
                message: "Your account has been deactivated. Please contact the administrator."
            });
        }

        req.user = user;

        next();

    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired token. Please login again."
        });
    }
};

// ========================================
// ADMIN AUTHORIZATION MIDDLEWARE
// ========================================

const authorizeAdmin = (req, res, next) => {

    if (!req.user || req.user.role !== "admin") {
        return res.status(403).json({
            message: "Access denied. Admin privileges required."
        });
    }

    next();
};

// ========================================
// HELPER: GET CLOUDINARY PUBLIC ID
// ========================================

function getCloudinaryPublicId(imageUrl) {
    try {
        const url = new URL(imageUrl);

        const uploadPath = url.pathname.split("/upload/")[1];

        if (!uploadPath) {
            return null;
        }

        const pathWithoutVersion = uploadPath.replace(/^v\d+\//, "");

        return pathWithoutVersion.replace(/\.[^/.]+$/, "");

    } catch (error) {
        return null;
    }
}

// ========================================
// STUDENT USN VALIDATION
// ========================================

function isValidKLEUSN(usn) {
    const usnPattern = /^01FE\d{2}[A-Z]{3,4}\d{3}$/;
    return usnPattern.test(usn);
}

// ========================================
// STUDENT REGISTRATION API
// ========================================

app.post("/api/register", async (req, res) => {
    try {
        const { name, email, usn, password } = req.body;

        if (!name || !email || !usn || !password) {
            return res.status(400).json({
                message: "Please fill all fields."
            });
        }

        const normalizedName = name.trim();
        const normalizedEmail = email.trim().toLowerCase();
        const normalizedUSN = usn.trim().toUpperCase();

        const emailPattern = /^[a-z0-9]+@kletech\.ac\.in$/i;

        if (!emailPattern.test(normalizedEmail)) {
            return res.status(400).json({
                message: "Only official KLE Technological University email addresses are allowed."
            });
        }

        if (!isValidKLEUSN(normalizedUSN)) {
            return res.status(400).json({
                message: "Invalid USN format."
            });
        }

        const emailUSN = normalizedEmail.split("@")[0].toUpperCase();

        if (emailUSN !== normalizedUSN) {
            return res.status(400).json({
                message: "College email and USN do not match."
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must contain at least 6 characters."
            });
        }

        const existingUser = await User.findOne({
            $or: [
                { email: normalizedEmail },
                { usn: normalizedUSN }
            ]
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email or USN is already registered."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            name: normalizedName,
            email: normalizedEmail,
            usn: normalizedUSN,
            password: hashedPassword
        });

        await newUser.save();

        return res.status(201).json({
            message: "Registration successful!"
        });

    } catch (error) {
        console.error("REGISTRATION ERROR:", error);

        return res.status(500).json({
            message: "Registration failed. Please try again."
        });
    }
});

// ========================================
// STUDENT AND ADMIN LOGIN API
// ========================================

app.post("/api/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Please enter email and password."
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        if (user.isActive === false) {
            return res.status(403).json({
                message: "Your account has been deactivated. Please contact the administrator."
            });
        }

        const role = user.role === "admin" ? "admin" : "student";

        const token = jwt.sign(
            {
                userId: user._id,
                email: user.email,
                role: role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );

        res.status(200).json({
            message: "Login successful!",
            token: token,

            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                usn: user.usn,
                role: role,
                isActive: user.isActive !== false
            }
        });

    } catch (error) {
        console.error("LOGIN ERROR:", error);

        res.status(500).json({
            message: "Login failed.",
            error: error.message
        });
    }
});

// ========================================
// ADMIN DASHBOARD STATISTICS API
// ========================================

app.get(
    "/api/admin/dashboard",
    authenticateUser,
    authorizeAdmin,
    async (req, res) => {
        try {
            const [
                totalUsers,
                totalProducts,
                availableProducts,
                soldProducts
            ] = await Promise.all([
                User.countDocuments(),
                Product.countDocuments(),
                Product.countDocuments({
                    status: { $ne: "Sold" }
                }),
                Product.countDocuments({
                    status: "Sold"
                })
            ]);

            res.status(200).json({
                message: "Admin dashboard data fetched successfully!",
                stats: {
                    totalUsers,
                    totalProducts,
                    availableProducts,
                    soldProducts
                }
            });

        } catch (error) {
            console.error("ADMIN DASHBOARD ERROR:", error);

            res.status(500).json({
                message: "Failed to fetch admin dashboard data."
            });
        }
    }
);

// ========================================
// ADMIN: GET ALL REGISTERED USERS
// ========================================

app.get(
    "/api/admin/users",
    authenticateUser,
    authorizeAdmin,
    async (req, res) => {
        try {
            const users = await User.find()
                .select("name email usn role isActive createdAt")
                .sort({ createdAt: -1 })
                .lean();

            const safeUsers = users.map((user) => ({
                _id: user._id,
                name: user.name,
                email: user.email,
                usn: user.usn,
                role: user.role === "admin" ? "admin" : "student",
                isActive: user.isActive !== false,
                createdAt: user.createdAt
            }));

            res.status(200).json({
                message: "Users fetched successfully!",
                users: safeUsers
            });

        } catch (error) {
            console.error("ADMIN USERS ERROR:", error);

            res.status(500).json({
                message: "Failed to fetch registered users."
            });
        }
    }
);

// ========================================
// ADMIN: ACTIVATE OR DEACTIVATE STUDENT
// ========================================

app.patch(
    "/api/admin/users/:id/status",
    authenticateUser,
    authorizeAdmin,
    async (req, res) => {
        try {
            const { id } = req.params;
            const { isActive } = req.body;

            if (!mongoose.Types.ObjectId.isValid(id)) {
                return res.status(400).json({
                    message: "Invalid user ID."
                });
            }

            if (typeof isActive !== "boolean") {
                return res.status(400).json({
                    message: "isActive must be true or false."
                });
            }

            const student = await User.findById(id);

            if (!student) {
                return res.status(404).json({
                    message: "User not found."
                });
            }

            if (student.role === "admin") {
                return res.status(403).json({
                    message: "Administrator accounts cannot be deactivated here."
                });
            }

            student.isActive = isActive;

            await student.save();

            res.status(200).json({
                message: isActive
                    ? "Student account activated successfully."
                    : "Student account deactivated successfully.",

                user: {
                    _id: student._id,
                    name: student.name,
                    email: student.email,
                    usn: student.usn,
                    role: student.role || "student",
                    isActive: student.isActive
                }
            });

        } catch (error) {
            console.error("UPDATE STUDENT STATUS ERROR:", error);

            res.status(500).json({
                message: "Failed to update student account status."
            });
        }
    }
);

// ========================================
// ADMIN: PERMANENTLY DELETE STUDENT ACCOUNT
// ========================================

app.delete(
    "/api/admin/users/:id",
    authenticateUser,
    authorizeAdmin,
    async (req, res) => {
        try {
            const { id } = req.params;

            if (!mongoose.Types.ObjectId.isValid(id)) {
                return res.status(400).json({
                    message: "Invalid user ID."
                });
            }

            const student = await User.findById(id);

            if (!student) {
                return res.status(404).json({
                    message: "Student account not found."
                });
            }

            if (student.role === "admin") {
                return res.status(403).json({
                    message: "Administrator accounts cannot be permanently deleted here."
                });
            }

            const studentEmail = student.email;

            const studentProducts = await Product.find({
                email: studentEmail
            }).select("_id image");

            const productIds = studentProducts.map(
                (product) => product._id
            );

            const cloudinaryPublicIds = studentProducts
                .map((product) => getCloudinaryPublicId(product.image))
                .filter(
                    (publicId) =>
                        publicId &&
                        publicId.startsWith("campuscart/products/")
                );

            await Product.updateMany(
                { "reviews.studentEmail": studentEmail },
                {
                    $pull: {
                        reviews: { studentEmail: studentEmail }
                    }
                }
            );

            if (productIds.length > 0) {
                await User.updateMany(
                    {},
                    {
                        $pull: {
                            wishlist: { $in: productIds },
                            notifications: {
                                productId: { $in: productIds }
                            }
                        }
                    }
                );
            }

            await Product.deleteMany({
                email: studentEmail
            });

            await PasswordReset.deleteOne({
                email: studentEmail
            });

            await User.findByIdAndDelete(id);

            for (const publicId of cloudinaryPublicIds) {
                try {
                    await cloudinary.uploader.destroy(publicId);
                } catch (imageError) {
                    console.error(
                        `CLOUDINARY IMAGE DELETE ERROR (${publicId}):`,
                        imageError
                    );
                }
            }

            return res.status(200).json({
                message: "Student account and related data permanently deleted successfully."
            });

        } catch (error) {
            console.error("PERMANENT STUDENT DELETE ERROR:", error);

            return res.status(500).json({
                message: "Failed to permanently delete student account.",
                error: error.message
            });
        }
    }
);

// ========================================
// ADMIN: GET ALL PRODUCTS
// ========================================

app.get(
    "/api/admin/products",
    authenticateUser,
    authorizeAdmin,
    async (req, res) => {
        try {
            const products = await Product.find()
                .sort({ createdAt: -1 })
                .lean();

            res.status(200).json({
                message: "Products fetched successfully!",
                products: products
            });

        } catch (error) {
            console.error("ADMIN PRODUCTS ERROR:", error);

            res.status(500).json({
                message: "Failed to fetch products."
            });
        }
    }
);

// ========================================
// ADMIN: DELETE ANY PRODUCT
// ========================================

app.delete(
    "/api/admin/products/:id",
    authenticateUser,
    authorizeAdmin,
    async (req, res) => {
        try {
            const { id } = req.params;

            if (!mongoose.Types.ObjectId.isValid(id)) {
                return res.status(400).json({
                    message: "Invalid product ID."
                });
            }

            const product = await Product.findById(id);

            if (!product) {
                return res.status(404).json({
                    message: "Product not found."
                });
            }

            await Product.findByIdAndDelete(id);

            const publicId = getCloudinaryPublicId(product.image);

            if (
                publicId &&
                publicId.startsWith("campuscart/products/")
            ) {
                try {
                    await cloudinary.uploader.destroy(publicId);
                } catch (imageError) {
                    console.error(
                        "ADMIN CLOUDINARY DELETE ERROR:",
                        imageError
                    );
                }
            }

            res.status(200).json({
                message: "Product deleted successfully!"
            });

        } catch (error) {
            console.error("ADMIN DELETE PRODUCT ERROR:", error);

            res.status(500).json({
                message: "Failed to delete product."
            });
        }
    }
);

// ========================================
// GET ALL PRODUCTS
// ========================================

app.get("/api/products", async (req, res) => {
    try {
        const products = await Product.find()
            .sort({ createdAt: -1 });

        res.status(200).json(products);

    } catch (error) {
        console.error("FETCH PRODUCTS ERROR:", error);

        res.status(500).json({
            message: "Failed to fetch products",
            error: error.message
        });
    }
});

// ========================================
// GET LOGGED-IN STUDENT'S PRODUCTS
// ========================================

app.get("/api/my-products", authenticateUser, async (req, res) => {
    try {
        const products = await Product.find({
            email: req.user.email
        }).sort({ createdAt: -1 });

        res.status(200).json({
            message: "My products fetched successfully!",
            products: products
        });

    } catch (error) {
        console.error("FETCH MY PRODUCTS ERROR:", error);

        res.status(500).json({
            message: "Failed to fetch your products.",
            error: error.message
        });
    }
});

// ========================================
// WISHLIST APIs
// ========================================

app.post("/api/wishlist/:productId", authenticateUser, async (req, res) => {
    try {
        const { productId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({
                message: "Invalid product ID."
            });
        }

        const product = await Product.findById(productId);

        if (!product) {
            return res.status(404).json({
                message: "Product not found."
            });
        }

        if (product.status === "Sold") {
            return res.status(400).json({
                message: "This product has already been sold and cannot be added to Wishlist."
            });
        }

        const alreadySaved = req.user.wishlist.some(
            (id) => id.toString() === productId
        );

        if (alreadySaved) {
            return res.status(400).json({
                message: "Product is already in your Wishlist."
            });
        }

        req.user.wishlist.push(product._id);

        await req.user.save();

        res.status(200).json({
            message: "Product added to Wishlist successfully!"
        });

    } catch (error) {
        console.error("ADD WISHLIST ERROR:", error);

        res.status(500).json({
            message: "Failed to add product to Wishlist.",
            error: error.message
        });
    }
});

app.get("/api/wishlist", authenticateUser, async (req, res) => {
    try {
        const user = await User.findById(req.user._id)
            .populate("wishlist")
            .select("-password");

        if (!user) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        res.status(200).json({
            message: "Wishlist fetched successfully!",
            products: user.wishlist
        });

    } catch (error) {
        console.error("FETCH WISHLIST ERROR:", error);

        res.status(500).json({
            message: "Failed to fetch Wishlist.",
            error: error.message
        });
    }
});

app.delete("/api/wishlist/:productId", authenticateUser, async (req, res) => {
    try {
        const { productId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({
                message: "Invalid product ID."
            });
        }

        req.user.wishlist = req.user.wishlist.filter(
            (id) => id.toString() !== productId
        );

        await req.user.save();

        res.status(200).json({
            message: "Product removed from Wishlist successfully!"
        });

    } catch (error) {
        console.error("REMOVE WISHLIST ERROR:", error);

        res.status(500).json({
            message: "Failed to remove product from Wishlist.",
            error: error.message
        });
    }
});

// ========================================
// PRODUCT REVIEWS APIs
// ========================================

app.post(
    "/api/products/:id/reviews",
    authenticateUser,
    async (req, res) => {
        try {
            const { id } = req.params;
            const { rating, comment } = req.body;

            if (!mongoose.Types.ObjectId.isValid(id)) {
                return res.status(400).json({
                    message: "Invalid product ID."
                });
            }

            if (
                !Number.isInteger(Number(rating)) ||
                Number(rating) < 1 ||
                Number(rating) > 5
            ) {
                return res.status(400).json({
                    message: "Rating must be between 1 and 5."
                });
            }

            if (!comment || !comment.trim()) {
                return res.status(400).json({
                    message: "Please write a review."
                });
            }

            if (comment.trim().length > 500) {
                return res.status(400).json({
                    message: "Review cannot exceed 500 characters."
                });
            }

            const product = await Product.findById(id);

            if (!product) {
                return res.status(404).json({
                    message: "Product not found."
                });
            }

            if (product.email === req.user.email) {
                return res.status(403).json({
                    message: "You cannot review your own product."
                });
            }

            const alreadyReviewed = product.reviews.some(
                (review) => review.studentEmail === req.user.email
            );

            if (alreadyReviewed) {
                return res.status(409).json({
                    message: "You have already reviewed this product."
                });
            }

            product.reviews.push({
                studentName: req.user.name,
                studentEmail: req.user.email,
                rating: Number(rating),
                comment: comment.trim()
            });

            await product.save();

            res.status(201).json({
                message: "Review submitted successfully!",
                reviews: product.reviews
            });

        } catch (error) {
            console.error("ADD REVIEW ERROR:", error);

            res.status(500).json({
                message: "Failed to submit review.",
                error: error.message
            });
        }
    }
);

app.get("/api/products/:id/reviews", async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid product ID."
            });
        }

        const product = await Product.findById(id)
            .select("reviews");

        if (!product) {
            return res.status(404).json({
                message: "Product not found."
            });
        }

        const reviews = product.reviews || [];
        const totalReviews = reviews.length;

        const averageRating = totalReviews > 0
            ? (
                reviews.reduce(
                    (total, review) => total + review.rating,
                    0
                ) / totalReviews
            ).toFixed(1)
            : 0;

        res.status(200).json({
            message: "Reviews fetched successfully!",
            reviews: reviews,
            totalReviews: totalReviews,
            averageRating: Number(averageRating)
        });

    } catch (error) {
        console.error("FETCH REVIEWS ERROR:", error);

        res.status(500).json({
            message: "Failed to fetch reviews.",
            error: error.message
        });
    }
});

// ========================================
// NOTIFICATION APIs
// ========================================

app.get("/api/notifications", authenticateUser, async (req, res) => {
    try {
        const user = await User.findById(req.user._id)
            .select("notifications");

        if (!user) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        const notifications = user.notifications.sort(
            (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
        );

        const unreadCount = notifications.filter(
            notification => !notification.isRead
        ).length;

        res.status(200).json({
            message: "Notifications fetched successfully!",
            notifications: notifications,
            unreadCount: unreadCount
        });

    } catch (error) {
        console.error("FETCH NOTIFICATIONS ERROR:", error);

        res.status(500).json({
            message: "Failed to fetch notifications.",
            error: error.message
        });
    }
});

app.put(
    "/api/notifications/:notificationId/read",
    authenticateUser,
    async (req, res) => {
        try {
            const { notificationId } = req.params;

            if (!mongoose.Types.ObjectId.isValid(notificationId)) {
                return res.status(400).json({
                    message: "Invalid notification ID."
                });
            }

            const notification = req.user.notifications.id(notificationId);

            if (!notification) {
                return res.status(404).json({
                    message: "Notification not found."
                });
            }

            notification.isRead = true;

            await req.user.save();

            res.status(200).json({
                message: "Notification marked as read successfully!"
            });

        } catch (error) {
            console.error("MARK NOTIFICATION READ ERROR:", error);

            res.status(500).json({
                message: "Failed to mark notification as read.",
                error: error.message
            });
        }
    }
);

app.put(
    "/api/notifications/read-all",
    authenticateUser,
    async (req, res) => {
        try {
            req.user.notifications.forEach(notification => {
                notification.isRead = true;
            });

            await req.user.save();

            res.status(200).json({
                message: "All notifications marked as read!"
            });

        } catch (error) {
            console.error("MARK ALL NOTIFICATIONS READ ERROR:", error);

            res.status(500).json({
                message: "Failed to mark all notifications as read.",
                error: error.message
            });
        }
    }
);

// ========================================
// GET SINGLE PRODUCT BY ID
// ========================================

app.get("/api/products/:id", async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.status(200).json(product);

    } catch (error) {
        console.error("FETCH SINGLE PRODUCT ERROR:", error);

        res.status(500).json({
            message: "Failed to fetch product",
            error: error.message
        });
    }
});

// ========================================
// PROTECTED PRODUCT UPLOAD API
// ========================================

app.post(
    "/api/products",
    authenticateUser,
    upload.single("image"),
    async (req, res) => {
        try {
            console.log("AUTHENTICATED STUDENT:", req.user.email);

            if (!req.file) {
                return res.status(400).json({
                    message: "Please upload a product image."
                });
            }

            const {
                name,
                category,
                price,
                condition,
                description,
                phone
            } = req.body;

            if (
                !name ||
                !category ||
                !price ||
                !condition ||
                !description ||
                !phone
            ) {
                return res.status(400).json({
                    message: "Please fill all product fields."
                });
            }

            const imageUpload = await new Promise((resolve, reject) => {
                const stream = cloudinary.uploader.upload_stream(
                    {
                        folder: "campuscart/products"
                    },
                    (error, result) => {
                        if (error) {
                            reject(error);
                        } else {
                            resolve(result);
                        }
                    }
                );

                stream.end(req.file.buffer);
            });

            const newProduct = new Product({
                name,
                category,
                price: Number(price),
                condition,
                description,

                sellerName: req.user.name,
                email: req.user.email,
                usn: req.user.usn,

                phone,
                image: imageUpload.secure_url
            });

            const savedProduct = await newProduct.save();

            res.status(201).json({
                message: "Product added successfully!",
                product: savedProduct
            });

        } catch (error) {
            console.error("PRODUCT UPLOAD ERROR:", error);

            res.status(500).json({
                message: "Failed to add product",
                error: error.message
            });
        }
    }
);

// ========================================
// UPDATE PRODUCT AVAILABILITY STATUS API
// ========================================

app.put(
    "/api/products/:id/status",
    authenticateUser,
    async (req, res) => {
        try {
            const { id } = req.params;
            const { status } = req.body;

            if (!mongoose.Types.ObjectId.isValid(id)) {
                return res.status(400).json({
                    message: "Invalid product ID."
                });
            }

            if (!["Available", "Sold"].includes(status)) {
                return res.status(400).json({
                    message: "Status must be Available or Sold."
                });
            }

            const product = await Product.findById(id);

            if (!product) {
                return res.status(404).json({
                    message: "Product not found."
                });
            }

            if (product.email !== req.user.email) {
                return res.status(403).json({
                    message: "You cannot change another student's product status."
                });
            }

            const previousStatus = product.status;

            product.status = status;

            await product.save();

            if (status === "Sold" && previousStatus !== "Sold") {

                const wishlistUsers = await User.find({
                    wishlist: product._id,
                    _id: { $ne: req.user._id }
                });

                for (const student of wishlistUsers) {

                    student.notifications.push({
                        message: `The product "${product.name}" in your Wishlist has been sold.`,
                        productId: product._id,
                        productName: product.name,
                        type: "product_sold",
                        isRead: false
                    });

                    await student.save();
                }

                console.log(
                    `${wishlistUsers.length} students notified about sold product: ${product.name}`
                );
            }

            res.status(200).json({
                message: `Product marked as ${status} successfully!`,
                product: product
            });

        } catch (error) {
            console.error("UPDATE PRODUCT STATUS ERROR:", error);

            res.status(500).json({
                message: "Failed to update product status.",
                error: error.message
            });
        }
    }
);

// ========================================
// EDIT PRODUCT API
// ========================================

app.put(
    "/api/products/:id",
    authenticateUser,
    upload.single("image"),
    async (req, res) => {
        try {
            const product = await Product.findById(req.params.id);

            if (!product) {
                return res.status(404).json({
                    message: "Product not found."
                });
            }

            if (product.email !== req.user.email) {
                return res.status(403).json({
                    message: "You cannot edit another student's product."
                });
            }

            const {
                name,
                category,
                price,
                condition,
                description,
                phone
            } = req.body;

            if (
                !name ||
                !category ||
                !price ||
                !condition ||
                !description ||
                !phone
            ) {
                return res.status(400).json({
                    message: "Please fill all product fields."
                });
            }

            if (!Number.isFinite(Number(price)) || Number(price) <= 0) {
                return res.status(400).json({
                    message: "Please enter a valid price."
                });
            }

            product.name = name;
            product.category = category;
            product.price = Number(price);
            product.condition = condition;
            product.description = description;
            product.phone = phone;

            let oldImagePublicId = null;

            if (req.file) {

                const imageUpload = await new Promise((resolve, reject) => {
                    const stream = cloudinary.uploader.upload_stream(
                        {
                            folder: "campuscart/products"
                        },
                        (error, result) => {
                            if (error) {
                                reject(error);
                            } else {
                                resolve(result);
                            }
                        }
                    );

                    stream.end(req.file.buffer);
                });

                oldImagePublicId = getCloudinaryPublicId(product.image);

                product.image = imageUpload.secure_url;
            }

            const updatedProduct = await product.save();

            if (oldImagePublicId) {
                try {
                    await cloudinary.uploader.destroy(oldImagePublicId);
                } catch (imageError) {
                    console.error("OLD IMAGE DELETE ERROR:", imageError);
                }
            }

            res.status(200).json({
                message: "Product updated successfully!",
                product: updatedProduct
            });

        } catch (error) {
            console.error("UPDATE PRODUCT ERROR:", error);

            res.status(500).json({
                message: "Failed to update product.",
                error: error.message
            });
        }
    }
);

// ========================================
// DELETE PRODUCT API
// ========================================

app.delete(
    "/api/products/:id",
    authenticateUser,
    async (req, res) => {
        try {
            const product = await Product.findById(req.params.id);

            if (!product) {
                return res.status(404).json({
                    message: "Product not found."
                });
            }

            if (product.email !== req.user.email) {
                return res.status(403).json({
                    message: "You cannot delete another student's product."
                });
            }

            await Product.findByIdAndDelete(req.params.id);

            const publicId = getCloudinaryPublicId(product.image);

            if (publicId && publicId.startsWith("campuscart/products/")) {
                try {
                    await cloudinary.uploader.destroy(publicId);
                } catch (imageError) {
                    console.error("CLOUDINARY IMAGE DELETE ERROR:", imageError);
                }
            }

            res.status(200).json({
                message: "Product deleted successfully!"
            });

        } catch (error) {
            console.error("DELETE PRODUCT ERROR:", error);

            res.status(500).json({
                message: "Failed to delete product.",
                error: error.message
            });
        }
    }
);

// ========================================
// CONNECT MONGODB AND START SERVER
// ========================================

mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB Connected Successfully!");

        const PORT = 5000;

        app.listen(PORT, () => {
            console.log(`CampusCart server running on port ${PORT}`);
        });
    })
    .catch((error) => {
        console.error("MongoDB Connection Failed:", error.message);
    });