import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function Register() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        usn: "",
        password: "",
        confirmPassword: ""
    });

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: name === "usn" ? value.toUpperCase() : value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setMessage("");
        setError("");

        const name = formData.name.trim();
        const email = formData.email.trim().toLowerCase();
        const usn = formData.usn.trim().toUpperCase();
        const password = formData.password;
        const confirmPassword = formData.confirmPassword;

        if (!name || !email || !usn || !password || !confirmPassword) {
            setError("Please fill all fields.");
            return;
        }

        // College email validation
        const emailPattern = /^[a-z0-9]+@kletech\.ac\.in$/i;

        if (!emailPattern.test(email)) {
            setError("Please use your official KLE Technological University email.");
            return;
        }

        // USN structural validation
        const usnPattern = /^01FE\d{2}[A-Z]{3,4}\d{3}$/;

        if (!usnPattern.test(usn)) {
            setError("Please enter a valid USN format.");
            return;
        }

        // Email and USN must match
        const emailUSN = email.split("@")[0].toUpperCase();

        if (emailUSN !== usn) {
            setError("Your college email and USN do not match.");
            return;
        }

        if (password.length < 6) {
            setError("Password must contain at least 6 characters.");
            return;
        }

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        try {
            setLoading(true);

            const response = await fetch(
                "https://campuscart-backend-gfgb.onrender.com/api/register",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        name,
                        email,
                        usn,
                        password
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Registration failed.");
            }

            setMessage("Registration successful! Redirecting to login...");

            setFormData({
                name: "",
                email: "",
                usn: "",
                password: "",
                confirmPassword: ""
            });

            setTimeout(() => {
                navigate("/login");
            }, 2000);

        } catch (err) {
            setError(err.message || "Something went wrong. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-box">

                <h2>Create Account</h2>

                <form onSubmit={handleSubmit}>

                    <input
                        type="text"
                        name="name"
                        placeholder="Full Name"
                        value={formData.name}
                        onChange={handleChange}
                        required
                    />

                    <input
                        type="email"
                        name="email"
                        placeholder="College Email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                    />

                    <input
                        type="text"
                        name="usn"
                        placeholder="USN"
                        value={formData.usn}
                        onChange={handleChange}
                        required
                    />

                    <input
                        type="password"
                        name="password"
                        placeholder="Password"
                        value={formData.password}
                        onChange={handleChange}
                        required
                    />

                    <input
                        type="password"
                        name="confirmPassword"
                        placeholder="Confirm Password"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        required
                    />

                    {error && (
                        <p style={{ color: "red" }}>{error}</p>
                    )}

                    {message && (
                        <p style={{ color: "green" }}>{message}</p>
                    )}

                    <button type="submit" disabled={loading}>
                        {loading ? "Registering..." : "Register"}
                    </button>

                </form>

                <p>
                    Already have an account?{" "}
                    <Link to="/login">Login</Link>
                </p>

                <Link to="/" className="back-home">
                    Back to Home
                </Link>

            </div>
        </div>
    );
}

export default Register;