import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

// Local backend for testing
const API_URL = "https://campuscart-backend-gfgb.onrender.com";

async function apiRequest(url, options) {
  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, 20000);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Request failed.");
    }

    return data;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error(
        "Request timed out. Check whether your backend is running."
      );
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [view, setView] = useState("login");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("error");
  const [loading, setLoading] = useState(false);

  // NORMAL LOGIN
  const handleLogin = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      setLoading(true);

      const data = await apiRequest(`${API_URL}/api/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email,
          password
        })
      });

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      setMessage("Login successful!");
      setMessageType("success");

      setTimeout(() => {
        if (data.user.role === "admin") {
          navigate("/admin-dashboard");
        } else {
          navigate("/");
        }
      }, 1000);

    } catch (error) {
      setMessage(error.message || "Unable to connect to server.");
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  };

  // SEND PASSWORD RESET OTP
  const handleSendOTP = async (e) => {
    e.preventDefault();

    setMessage("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setMessage("Please enter your registered email.");
      setMessageType("error");
      return;
    }

    try {
      setLoading(true);

      const data = await apiRequest(
        `${API_URL}/api/password/forgot`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            email: cleanEmail
          })
        }
      );

      setEmail(cleanEmail);
      setView("reset");
      setMessage(data.message);
      setMessageType("success");

    } catch (error) {
      setMessage(error.message || "Unable to send OTP.");
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  };

  // VERIFY OTP AND RESET PASSWORD
  const handleResetPassword = async (e) => {
    e.preventDefault();

    setMessage("");

    if (newPassword !== confirmPassword) {
      setMessage("Passwords do not match.");
      setMessageType("error");
      return;
    }

    if (newPassword.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      setMessageType("error");
      return;
    }

    try {
      setLoading(true);

      const data = await apiRequest(
        `${API_URL}/api/password/reset`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            email,
            otp,
            newPassword
          })
        }
      );

      setPassword("");
      setOtp("");
      setNewPassword("");
      setConfirmPassword("");

      setView("login");

      setMessage(data.message);
      setMessageType("success");

    } catch (error) {
      setMessage(error.message || "Password reset failed.");
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  };

  // RETURN TO LOGIN
  const goToLogin = () => {
    setView("login");
    setMessage("");
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
  };

  return (
    <div className="auth-container">
      <div className="auth-box">

        <h1>
          Campus<span>Cart</span>
        </h1>

        {/* LOGIN PAGE */}
        {view === "login" && (
          <>
            <h2>Welcome Back!</h2>

            <p>Login to your campus marketplace account.</p>

            <form onSubmit={handleLogin}>
              <label>College Email</label>

              <input
                type="email"
                placeholder="Enter your college email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <label>Password</label>

              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <div style={{
                textAlign: "right",
                marginBottom: "15px"
              }}>
                <button
                  type="button"
                  onClick={() => {
                    setView("forgot");
                    setMessage("");
                  }}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#2563eb",
                    cursor: "pointer",
                    padding: "0",
                    fontSize: "14px"
                  }}
                >
                  Forgot Password?
                </button>
              </div>

              {message && (
                <p style={{
                  color: messageType === "success" ? "green" : "red"
                }}>
                  {message}
                </p>
              )}

              <button type="submit" disabled={loading}>
                {loading ? "Logging in..." : "Login"}
              </button>
            </form>

            <p className="auth-link">
              Don't have an account?
              <Link to="/register"> Register</Link>
            </p>
          </>
        )}

        {/* FORGOT PASSWORD PAGE */}
        {view === "forgot" && (
          <>
            <h2>Forgot Password?</h2>

            <p>
              Enter your registered email to receive a password reset OTP.
            </p>

            <form onSubmit={handleSendOTP}>
              <label>Registered Email</label>

              <input
                type="email"
                placeholder="Enter your registered email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              {message && (
                <p style={{
                  color: messageType === "success" ? "green" : "red"
                }}>
                  {message}
                </p>
              )}

              <button type="submit" disabled={loading}>
                {loading ? "Sending OTP..." : "Send OTP"}
              </button>
            </form>

            <p className="auth-link">
              <button
                type="button"
                onClick={goToLogin}
                style={{
                  background: "none",
                  border: "none",
                  color: "#2563eb",
                  cursor: "pointer"
                }}
              >
                ← Back to Login
              </button>
            </p>
          </>
        )}

        {/* RESET PASSWORD PAGE */}
        {view === "reset" && (
          <>
            <h2>Reset Password</h2>

            <p>Enter the OTP sent to your registered email.</p>

            <form onSubmit={handleResetPassword}>
              <label>Registered Email</label>

              <input
                type="email"
                value={email}
                disabled
              />

              <label>Enter 6-Digit OTP</label>

              <input
                type="text"
                placeholder="Enter OTP"
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                inputMode="numeric"
                maxLength="6"
                required
              />

              <label>New Password</label>

              <input
                type="password"
                placeholder="Enter new password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength="8"
                maxLength="128"
                required
              />

              <label>Confirm New Password</label>

              <input
                type="password"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength="8"
                maxLength="128"
                required
              />

              {message && (
                <p style={{
                  color: messageType === "success" ? "green" : "red"
                }}>
                  {message}
                </p>
              )}

              <button type="submit" disabled={loading}>
                {loading ? "Resetting Password..." : "Reset Password"}
              </button>
            </form>

            <p className="auth-link">
              <button
                type="button"
                onClick={goToLogin}
                style={{
                  background: "none",
                  border: "none",
                  color: "#2563eb",
                  cursor: "pointer"
                }}
              >
                ← Back to Login
              </button>
            </p>
          </>
        )}

        <Link to="/" className="back-home">
          ← Back to Home
        </Link>

      </div>
    </div>
  );
}

export default Login;