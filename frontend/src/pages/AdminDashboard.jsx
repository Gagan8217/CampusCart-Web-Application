import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminDashboard.css";

function AdminDashboard() {
    const [stats, setStats] = useState({
        totalUsers: 0,
        totalProducts: 0,
        availableProducts: 0,
        soldProducts: 0
    });

    const [users, setUsers] = useState([]);
    const [products, setProducts] = useState([]);

    const [studentSearch, setStudentSearch] = useState("");
    const [productSearch, setProductSearch] = useState("");

    const [loading, setLoading] = useState(true);
    const [usersLoading, setUsersLoading] = useState(true);
    const [productsLoading, setProductsLoading] = useState(true);

    const [error, setError] = useState("");
    const [usersError, setUsersError] = useState("");
    const [productsError, setProductsError] = useState("");
    const [productActionError, setProductActionError] = useState("");
    const [studentActionMessage, setStudentActionMessage] = useState("");

    const [deletingId, setDeletingId] = useState(null);
    const [updatingUserId, setUpdatingUserId] = useState(null);
    const [deletingStudentId, setDeletingStudentId] = useState(null);

    const navigate = useNavigate();

    let user = {};

    try {
        user = JSON.parse(localStorage.getItem("user") || "{}");
    } catch {
        user = {};
    }

    // ========================================
    // FETCH DASHBOARD STATISTICS
    // ========================================

    async function fetchDashboardData() {
        try {
            setLoading(true);
            setError("");

            const token = localStorage.getItem("token");

            if (!token) {
                navigate("/login");
                return;
            }

            const response = await fetch(
                "https://campuscart-backend-gfgb.onrender.com/api/admin/dashboard",
                {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (response.status === 401) {
                localStorage.removeItem("token");
                localStorage.removeItem("user");
                navigate("/login");
                return;
            }

            if (response.status === 403) {
                setError("Access denied. Admin privileges required.");
                return;
            }

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to load dashboard."
                );
            }

            setStats(data.stats);

        } catch (err) {
            console.error("Dashboard error:", err);
            setError(err.message || "Unable to connect to server.");

        } finally {
            setLoading(false);
        }
    }

    // ========================================
    // FETCH REGISTERED USERS
    // ========================================

    async function fetchUsers() {
        try {
            setUsersLoading(true);
            setUsersError("");

            const token = localStorage.getItem("token");

            if (!token) {
                navigate("/login");
                return;
            }

            const response = await fetch(
                "https://campuscart-backend-gfgb.onrender.com/api/admin/users",
                {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (response.status === 401) {
                localStorage.removeItem("token");
                localStorage.removeItem("user");
                navigate("/login");
                return;
            }

            if (response.status === 403) {
                setUsersError("Access denied. Admin privileges required.");
                return;
            }

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to fetch users."
                );
            }

            setUsers(data.users || []);

        } catch (err) {
            console.error("Fetch users error:", err);
            setUsersError(err.message || "Unable to load registered users.");

        } finally {
            setUsersLoading(false);
        }
    }

    // ========================================
    // FETCH ALL PRODUCTS
    // ========================================

    async function fetchProducts() {
        try {
            setProductsLoading(true);
            setProductsError("");

            const token = localStorage.getItem("token");

            if (!token) {
                navigate("/login");
                return;
            }

            const response = await fetch(
                "https://campuscart-backend-gfgb.onrender.com/api/admin/products",
                {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (response.status === 401) {
                localStorage.removeItem("token");
                localStorage.removeItem("user");
                navigate("/login");
                return;
            }

            if (response.status === 403) {
                setProductsError(
                    "Access denied. Admin privileges required."
                );
                return;
            }

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to fetch products."
                );
            }

            setProducts(data.products || []);

        } catch (err) {
            console.error("Fetch products error:", err);
            setProductsError(err.message || "Unable to load products.");

        } finally {
            setProductsLoading(false);
        }
    }

    // ========================================
    // INITIAL DATA FETCH
    // ========================================

    useEffect(() => {
        fetchDashboardData();
        fetchUsers();
        fetchProducts();
    }, []);

    // ========================================
    // RECENT FIVE STUDENT REGISTRATIONS
    // ========================================

    const recentRegistrations = users
        .filter((student) => student.role !== "admin")
        .sort((a, b) => {
            return new Date(b.createdAt || 0) -
                new Date(a.createdAt || 0);
        })
        .slice(0, 5);

    // ========================================
    // RECENT FIVE PRODUCT LISTINGS
    // ========================================

    const recentProducts = [...products]
        .sort((a, b) => {
            return new Date(b.createdAt || 0) -
                new Date(a.createdAt || 0);
        })
        .slice(0, 5);

    // ========================================
    // SEARCH STUDENTS
    // ========================================

    const filteredUsers = users.filter((student) => {
        const search = studentSearch.toLowerCase().trim();

        return (
            student.name?.toLowerCase().includes(search) ||
            student.email?.toLowerCase().includes(search) ||
            student.usn?.toLowerCase().includes(search) ||
            student.role?.toLowerCase().includes(search)
        );
    });

    // ========================================
    // SEARCH PRODUCTS
    // ========================================

    const filteredProducts = products.filter((product) => {
        const search = productSearch.toLowerCase().trim();

        return (
            product.name?.toLowerCase().includes(search) ||
            product.category?.toLowerCase().includes(search) ||
            product.sellerName?.toLowerCase().includes(search) ||
            product.email?.toLowerCase().includes(search) ||
            product.status?.toLowerCase().includes(search)
        );
    });

    // ========================================
    // ACTIVATE OR DEACTIVATE STUDENT
    // ========================================

    async function toggleStudentStatus(student) {

        if (student.role === "admin") {
            return;
        }

        const newStatus = student.isActive === false;

        const action = newStatus
            ? "activate"
            : "deactivate";

        const confirmed = window.confirm(
            `Are you sure you want to ${action} the account of ${student.name}?`
        );

        if (!confirmed) {
            return;
        }

        try {
            setUpdatingUserId(student._id);
            setStudentActionMessage("");
            setUsersError("");

            const token = localStorage.getItem("token");

            const response = await fetch(
                `https://campuscart-backend-gfgb.onrender.com/api/admin/users/${student._id}/status`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        isActive: newStatus
                    })
                }
            );

            const data = await response.json();

            if (response.status === 401) {
                localStorage.removeItem("token");
                localStorage.removeItem("user");
                navigate("/login");
                return;
            }

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to update student account."
                );
            }

            setUsers((previousUsers) =>
                previousUsers.map((item) =>
                    item._id === student._id
                        ? {
                            ...item,
                            isActive: data.user.isActive
                        }
                        : item
                )
            );

            setStudentActionMessage(data.message);

        } catch (err) {
            console.error("STUDENT STATUS ERROR:", err);
            setUsersError(err.message);

        } finally {
            setUpdatingUserId(null);
        }
    }

    // ========================================
    // PERMANENTLY DELETE STUDENT ACCOUNT
    // ========================================

    async function deleteStudent(student) {
        if (!student || student.role === "admin") {
            return;
        }

        const confirmed = window.confirm(
            `PERMANENTLY DELETE ${student.name}'s account?\n\nThis will delete the student's account, their products and related data. This action cannot be undone.`
        );

        if (!confirmed) {
            return;
        }

        try {
            setDeletingStudentId(student._id);
            setStudentActionMessage("");
            setUsersError("");

            const token = localStorage.getItem("token");

            const response = await fetch(
                `https://campuscart-backend-gfgb.onrender.com/api/admin/users/${student._id}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (response.status === 401) {
                localStorage.removeItem("token");
                localStorage.removeItem("user");
                navigate("/login");
                return;
            }

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to permanently delete student account."
                );
            }

            setUsers((previousUsers) =>
                previousUsers.filter((item) => item._id !== student._id)
            );

            setStudentActionMessage(
                data.message || "Student account permanently deleted."
            );

            await Promise.all([
                fetchDashboardData(),
                fetchProducts()
            ]);

        } catch (err) {
            console.error("PERMANENT STUDENT DELETE ERROR:", err);
            setUsersError(
                err.message || "Failed to permanently delete student account."
            );

        } finally {
            setDeletingStudentId(null);
        }
    }

    // ========================================
    // DELETE PRODUCT
    // ========================================

    async function deleteProduct(productId, productName) {

        const confirmed = window.confirm(
            `Are you sure you want to delete "${productName}"?\n\nThis action cannot be undone.`
        );

        if (!confirmed) {
            return;
        }

        try {
            setDeletingId(productId);
            setProductActionError("");

            const token = localStorage.getItem("token");

            const response = await fetch(
                `https://campuscart-backend-gfgb.onrender.com/api/admin/products/${productId}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (response.status === 401) {
                localStorage.removeItem("token");
                localStorage.removeItem("user");
                navigate("/login");
                return;
            }

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to delete product."
                );
            }

            setProducts((previousProducts) =>
                previousProducts.filter(
                    (product) => product._id !== productId
                )
            );

            alert("Product deleted successfully!");

            fetchDashboardData();

        } catch (err) {
            console.error("Delete product error:", err);
            setProductActionError(err.message);

        } finally {
            setDeletingId(null);
        }
    }

    // ========================================
    // REFRESH ALL DATA
    // ========================================

    async function refreshDashboard() {
        await Promise.all([
            fetchDashboardData(),
            fetchUsers(),
            fetchProducts()
        ]);
    }

    // ========================================
    // FORMAT DATE
    // ========================================

    function formatDate(date) {
        if (!date) return "-";

        return new Date(date).toLocaleDateString("en-IN");
    }

    // ========================================
    // RENDER DASHBOARD
    // ========================================

    return (
        <div className="admin-dashboard">

            {/* HEADER */}

            <div className="admin-dashboard-header">

                <div>
                    <h1>Admin Dashboard</h1>

                    <p>
                        Welcome back, {user.name || "Administrator"}!
                    </p>
                </div>

                <button
                    className="admin-refresh-btn"
                    onClick={refreshDashboard}
                    disabled={loading || usersLoading || productsLoading}
                >
                    {loading || usersLoading || productsLoading
                        ? "Loading..."
                        : "↻ Refresh"}
                </button>

            </div>

            {/* WELCOME SECTION */}

            <div className="admin-welcome-box">

                <h2>CampusCart Administration</h2>

                <p>
                    Monitor users, products and marketplace activity
                    from your administration panel.
                </p>

            </div>

            {/* DASHBOARD STATISTICS */}

            <h2 className="admin-section-title">
                Dashboard Overview
            </h2>

            {loading ? (

                <p className="admin-loading">
                    Loading dashboard statistics...
                </p>

            ) : error ? (

                <div className="admin-error">
                    {error}
                </div>

            ) : (

                <div className="admin-stats-grid">

                    <div className="admin-stat-card blue">
                        <div className="admin-stat-icon">👥</div>
                        <h3>Total Users</h3>
                        <p>{stats.totalUsers}</p>
                    </div>

                    <div className="admin-stat-card purple">
                        <div className="admin-stat-icon">📦</div>
                        <h3>Total Products</h3>
                        <p>{stats.totalProducts}</p>
                    </div>

                    <div className="admin-stat-card green">
                        <div className="admin-stat-icon">✅</div>
                        <h3>Available Products</h3>
                        <p>{stats.availableProducts}</p>
                    </div>

                    <div className="admin-stat-card orange">
                        <div className="admin-stat-icon">🏷️</div>
                        <h3>Sold Products</h3>
                        <p>{stats.soldProducts}</p>
                    </div>

                </div>

            )}

            {/* ADMIN INFORMATION */}

            <div className="admin-info-section">

                <h2>Administrator Information</h2>

                <div className="admin-info-card">

                    <p>
                        <strong>Name:</strong> {user.name || "Admin"}
                    </p>

                    <p>
                        <strong>Email:</strong> {user.email || "Not available"}
                    </p>

                    <p>
                        <strong>Role:</strong> Administrator
                    </p>

                </div>

            </div>

            {/* ========================================
                RECENT ACTIVITY
            ======================================== */}

            <h2 className="admin-section-title recent-activity-heading">
                Recent Activity
            </h2>

            <div className="admin-recent-grid">

                {/* RECENT REGISTRATIONS */}

                <div className="admin-recent-card">

                    <div className="admin-recent-header">
                        <div>
                            <h3>Recent Registrations</h3>
                            <p>Latest five student registrations</p>
                        </div>

                        <a href="/admin-dashboard#students">
                            View All →
                        </a>
                    </div>

                    {usersLoading ? (

                        <p className="admin-loading">
                            Loading registrations...
                        </p>

                    ) : usersError ? (

                        <p className="admin-recent-error">
                            Unable to load registrations.
                        </p>

                    ) : recentRegistrations.length === 0 ? (

                        <p className="admin-recent-empty">
                            No student registrations available.
                        </p>

                    ) : (

                        <div className="admin-recent-list">

                            {recentRegistrations.map((student) => (

                                <div
                                    className="admin-recent-item"
                                    key={student._id}
                                >

                                    <div className="admin-recent-avatar">
                                        {student.name?.charAt(0).toUpperCase()}
                                    </div>

                                    <div className="admin-recent-details">

                                        <h4>{student.name}</h4>

                                        <p>{student.email}</p>

                                        <span>
                                            USN: {student.usn || "-"}
                                        </span>

                                    </div>

                                    <div className="admin-recent-date">
                                        {formatDate(student.createdAt)}
                                    </div>

                                </div>

                            ))}

                        </div>

                    )}

                </div>

                {/* RECENT PRODUCT LISTINGS */}

                <div className="admin-recent-card">

                    <div className="admin-recent-header">
                        <div>
                            <h3>Recent Product Listings</h3>
                            <p>Latest five uploaded products</p>
                        </div>

                        <a href="/admin-dashboard#products">
                            View All →
                        </a>
                    </div>

                    {productsLoading ? (

                        <p className="admin-loading">
                            Loading product listings...
                        </p>

                    ) : productsError ? (

                        <p className="admin-recent-error">
                            Unable to load product listings.
                        </p>

                    ) : recentProducts.length === 0 ? (

                        <p className="admin-recent-empty">
                            No product listings available.
                        </p>

                    ) : (

                        <div className="admin-recent-list">

                            {recentProducts.map((product) => (

                                <div
                                    className="admin-recent-item"
                                    key={product._id}
                                >

                                    <img
                                        src={
                                            product.image?.startsWith("http")
                                                ? product.image
                                                : "https://placehold.co/100x100?text=Product"
                                        }
                                        alt={product.name}
                                        className="admin-recent-product-image"
                                    />

                                    <div className="admin-recent-details">

                                        <h4>{product.name}</h4>

                                        <p>
                                            Seller: {product.sellerName}
                                        </p>

                                        <span>
                                            ₹{product.price} • {product.category}
                                        </span>

                                    </div>

                                    <div className="admin-recent-date">

                                        {formatDate(product.createdAt)}

                                        <span
                                            className={
                                                product.status === "Sold"
                                                    ? "admin-product-sold"
                                                    : "admin-product-available"
                                            }
                                        >
                                            {product.status || "Available"}
                                        </span>

                                    </div>

                                </div>

                            ))}

                        </div>

                    )}

                </div>

            </div>

            {/* ========================================
                MANAGE STUDENTS
            ======================================== */}

            <div className="admin-students-section" id="students">

                <div className="admin-students-header">

                    <div>
                        <h2>Manage Students</h2>

                        <p>
                            View, search and manage registered CampusCart accounts.
                        </p>
                    </div>

                    <button
                        className="admin-refresh-btn"
                        onClick={fetchUsers}
                        disabled={usersLoading}
                    >
                        {usersLoading ? "Loading..." : "↻ Refresh Users"}
                    </button>

                </div>

                <div className="admin-student-search">

                    <input
                        type="text"
                        placeholder="Search by name, email, USN or role..."
                        value={studentSearch}
                        onChange={(e) =>
                            setStudentSearch(e.target.value)
                        }
                    />

                </div>

                <div className="admin-user-count">
                    Showing {filteredUsers.length} of {users.length} accounts
                </div>

                {studentActionMessage && (
                    <div className="admin-success">
                        {studentActionMessage}
                    </div>
                )}

                {usersLoading ? (

                    <p className="admin-loading">
                        Loading registered accounts...
                    </p>

                ) : usersError ? (

                    <div className="admin-error">
                        {usersError}
                    </div>

                ) : filteredUsers.length === 0 ? (

                    <div className="admin-no-users">
                        No registered accounts found.
                    </div>

                ) : (

                    <div className="admin-table-container">

                        <table className="admin-users-table">

                            <thead>
                                <tr>
                                    <th>Sl. No.</th>
                                    <th>Student Name</th>
                                    <th>Email</th>
                                    <th>USN</th>
                                    <th>Role</th>
                                    <th>Account Status</th>
                                    <th>Registered On</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>

                                {filteredUsers.map((student, index) => {

                                    const isActive = student.isActive !== false;
                                    const isAdmin = student.role === "admin";

                                    return (

                                        <tr key={student._id}>

                                            <td>{index + 1}</td>
                                            <td>{student.name}</td>
                                            <td>{student.email}</td>
                                            <td>{student.usn || "-"}</td>

                                            <td>
                                                <span
                                                    className={
                                                        isAdmin
                                                            ? "admin-role-badge"
                                                            : "student-role-badge"
                                                    }
                                                >
                                                    {student.role}
                                                </span>
                                            </td>

                                            <td>
                                                <span
                                                    className={
                                                        isActive
                                                            ? "account-active-badge"
                                                            : "account-inactive-badge"
                                                    }
                                                >
                                                    {isActive ? "Active" : "Inactive"}
                                                </span>
                                            </td>

                                            <td>
                                                {formatDate(student.createdAt)}
                                            </td>

                                            <td>

                                                {isAdmin ? (

                                                    <span className="admin-protected-label">
                                                        Protected
                                                    </span>

                                                ) : (

                                                    <div style={{
                                                        display: "flex",
                                                        flexDirection: "column",
                                                        gap: "8px",
                                                        alignItems: "center"
                                                    }}>
                                                        <button
                                                            className={
                                                                isActive
                                                                    ? "deactivate-user-btn"
                                                                    : "activate-user-btn"
                                                            }
                                                            disabled={
                                                                updatingUserId === student._id ||
                                                                deletingStudentId === student._id
                                                            }
                                                            onClick={() =>
                                                                toggleStudentStatus(student)
                                                            }
                                                        >
                                                            {updatingUserId === student._id
                                                                ? "Updating..."
                                                                : isActive
                                                                    ? "Deactivate"
                                                                    : "Activate"}
                                                        </button>

                                                        <button
                                                            type="button"
                                                            className="admin-delete-product-btn"
                                                            style={{
                                                                backgroundColor: "#dc2626",
                                                                color: "#ffffff",
                                                                border: "none",
                                                                padding: "8px 12px",
                                                                borderRadius: "6px",
                                                                cursor: "pointer",
                                                                fontWeight: "600"
                                                            }}
                                                            disabled={
                                                                deletingStudentId === student._id ||
                                                                updatingUserId === student._id
                                                            }
                                                            onClick={() => deleteStudent(student)}
                                                        >
                                                            {deletingStudentId === student._id
                                                                ? "Deleting..."
                                                                : "Delete Account"}
                                                        </button>
                                                    </div>

                                                )}

                                            </td>

                                        </tr>

                                    );
                                })}

                            </tbody>

                        </table>

                    </div>

                )}

            </div>

            {/* ========================================
                MANAGE PRODUCTS
            ======================================== */}

            <div className="admin-products-section" id="products">

                <div className="admin-products-header">

                    <div>
                        <h2>Manage Products</h2>

                        <p>
                            View and manage all products listed by students.
                        </p>
                    </div>

                    <button
                        className="admin-refresh-btn"
                        onClick={fetchProducts}
                        disabled={productsLoading}
                    >
                        {productsLoading
                            ? "Loading..."
                            : "↻ Refresh Products"}
                    </button>

                </div>

                <div className="admin-product-search">

                    <input
                        type="text"
                        placeholder="Search by product name, category or seller..."
                        value={productSearch}
                        onChange={(e) =>
                            setProductSearch(e.target.value)
                        }
                    />

                </div>

                <div className="admin-product-count">
                    Showing {filteredProducts.length} of {products.length} products
                </div>

                {productActionError && (
                    <div className="admin-error">
                        {productActionError}
                    </div>
                )}

                {productsLoading ? (

                    <p className="admin-loading">
                        Loading products...
                    </p>

                ) : productsError ? (

                    <div className="admin-error">
                        {productsError}
                    </div>

                ) : filteredProducts.length === 0 ? (

                    <div className="admin-no-products">
                        No products found.
                    </div>

                ) : (

                    <div className="admin-products-table-container">

                        <table className="admin-products-table">

                            <thead>
                                <tr>
                                    <th>Sl. No.</th>
                                    <th>Image</th>
                                    <th>Product</th>
                                    <th>Category</th>
                                    <th>Price</th>
                                    <th>Condition</th>
                                    <th>Seller</th>
                                    <th>Status</th>
                                    <th>Listed On</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>

                                {filteredProducts.map((product, index) => (

                                    <tr key={product._id}>

                                        <td>{index + 1}</td>

                                        <td>
                                            <img
                                                src={
                                                    product.image?.startsWith("http")
                                                        ? product.image
                                                        : "https://placehold.co/100x100?text=No+Image"
                                                }
                                                alt={product.name}
                                                className="admin-product-image"
                                            />
                                        </td>

                                        <td className="admin-product-name">
                                            {product.name}
                                        </td>

                                        <td>{product.category}</td>
                                        <td>₹{product.price}</td>
                                        <td>{product.condition}</td>

                                        <td>
                                            <strong>{product.sellerName}</strong>
                                            <br />
                                            <small>{product.email}</small>
                                        </td>

                                        <td>
                                            <span
                                                className={
                                                    product.status === "Sold"
                                                        ? "admin-product-sold"
                                                        : "admin-product-available"
                                                }
                                            >
                                                {product.status || "Available"}
                                            </span>
                                        </td>

                                        <td>
                                            {formatDate(product.createdAt)}
                                        </td>

                                        <td>
                                            <button
                                                className="admin-delete-product-btn"
                                                disabled={deletingId === product._id}
                                                onClick={() =>
                                                    deleteProduct(
                                                        product._id,
                                                        product.name
                                                    )
                                                }
                                            >
                                                {deletingId === product._id
                                                    ? "Deleting..."
                                                    : "Delete"}
                                            </button>
                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                )}

            </div>

        </div>
    );
}

export default AdminDashboard;