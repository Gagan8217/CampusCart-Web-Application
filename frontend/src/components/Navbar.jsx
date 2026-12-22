import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";

function Navbar() {
    const navigate = useNavigate();
    const location = useLocation();

    const [user, setUser] = useState(null);
    const [unreadCount, setUnreadCount] = useState(0);

    // ========================================
    // CHECK LOGIN AND USER ROLE
    // ========================================

    useEffect(() => {
        const token = localStorage.getItem("token");
        const savedUser = localStorage.getItem("user");

        if (token && savedUser) {
            try {
                const parsedUser = JSON.parse(savedUser);

                setUser(parsedUser);

                // Admins do not need student notifications
                if (parsedUser.role === "admin") {
                    setUnreadCount(0);
                    return;
                }

                // Fetch student notification count
                fetch("https://campuscart-backend-gf9fb.onrender.com/api/notifications", {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                })
                    .then(response => {
                        if (!response.ok) {
                            throw new Error("Failed to fetch notifications");
                        }

                        return response.json();
                    })
                    .then(data => {
                        if (data.unreadCount !== undefined) {
                            setUnreadCount(data.unreadCount);
                        }
                    })
                    .catch(error => {
                        console.error("Notification error:", error);
                    });

            } catch (error) {
                localStorage.removeItem("user");
                localStorage.removeItem("token");

                setUser(null);
                setUnreadCount(0);
            }

        } else {
            setUser(null);
            setUnreadCount(0);
        }

    }, [location.pathname]);

    // ========================================
    // ADMIN SECTION NAVIGATION
    // ========================================

    useEffect(() => {
        if (location.pathname !== "/admin-dashboard") {
            return;
        }

        const sectionSelectors = {
            "#students": ".admin-students-section",
            "#products": ".admin-products-section"
        };

        const selector = sectionSelectors[location.hash];

        const timeout = setTimeout(() => {
            if (selector) {
                const section = document.querySelector(selector);

                if (section) {
                    section.scrollIntoView({
                        behavior: "smooth",
                        block: "start"
                    });
                }
            } else if (!location.hash) {
                window.scrollTo({
                    top: 0,
                    behavior: "smooth"
                });
            }
        }, 150);

        return () => clearTimeout(timeout);

    }, [location.pathname, location.hash]);

    // ========================================
    // LOGOUT FUNCTION
    // ========================================

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        setUser(null);
        setUnreadCount(0);

        alert("You have been logged out successfully!");

        navigate("/");
    };

    const isAdmin = user?.role === "admin";

    // ========================================
    // ADMIN NAVBAR
    // ========================================

    if (isAdmin) {
        return (
            <nav className="navbar">

                <div className="logo">
                    Campus<span>Cart</span>
                </div>

                <div className="nav-links">

                    <Link to="/admin-dashboard">
                        Dashboard
                    </Link>

                    <Link to="/admin-dashboard#students">
                        Manage Students
                    </Link>

                    <Link to="/admin-dashboard#products">
                        Manage Products
                    </Link>

                    <Link to="/">
                        View Website
                    </Link>

                </div>

                <div className="nav-buttons">

                    <span className="welcome-user">
                        Hi, {user.name}
                    </span>

                    <button
                        onClick={handleLogout}
                        className="login-btn"
                    >
                        Logout
                    </button>

                </div>

            </nav>
        );
    }

    // ========================================
    // STUDENT AND PUBLIC NAVBAR
    // ========================================

    return (
        <nav className="navbar">

            {/* Logo */}

            <div className="logo">
                Campus<span>Cart</span>
            </div>

            {/* Navigation Links */}

            <div className="nav-links">

                <Link to="/">
                    Home
                </Link>

                <Link to="/marketplace">
                    Marketplace
                </Link>

                <Link to="/about">
                    About
                </Link>

                {user && (
                    <>

                        <Link to="/my-products">
                            My Products
                        </Link>

                        <Link to="/wishlist">
                            ❤️ Wishlist
                        </Link>

                        {/* Notification Bell */}

                        <Link
                            to="/notifications"
                            style={{
                                position: "relative",
                                textDecoration: "none",
                                fontSize: "22px",
                                marginLeft: "10px"
                            }}
                            title="Notifications"
                        >

                            🔔

                            {unreadCount > 0 && (
                                <span
                                    style={{
                                        position: "absolute",
                                        top: "-8px",
                                        right: "-10px",
                                        backgroundColor: "red",
                                        color: "white",
                                        borderRadius: "50%",
                                        minWidth: "18px",
                                        height: "18px",
                                        fontSize: "11px",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        padding: "2px"
                                    }}
                                >
                                    {unreadCount > 99
                                        ? "99+"
                                        : unreadCount}
                                </span>
                            )}

                        </Link>

                    </>
                )}

            </div>

            {/* Navigation Buttons */}

            <div className="nav-buttons">

                {user ? (

                    <>

                        <span className="welcome-user">
                            Hi, {user.name}
                        </span>

                        <button
                            onClick={handleLogout}
                            className="login-btn"
                        >
                            Logout
                        </button>

                    </>

                ) : (

                    <>

                        <Link
                            to="/login"
                            className="login-btn"
                        >
                            Login
                        </Link>

                        <Link
                            to="/register"
                            className="login-btn"
                        >
                            Register
                        </Link>

                    </>

                )}

                {/* Sell Product - Students Only */}

                <Link
                    to="/sell"
                    className="sell-btn"
                >
                    + Sell Product
                </Link>

            </div>

        </nav>
    );
}

export default Navbar;