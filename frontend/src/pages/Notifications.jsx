import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import "./Notifications.css";

function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const token = localStorage.getItem("token");

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      const response = await fetch(
        "https://campuscart-backend-gf9fb.onrender.com/api/notifications",
        {
          headers: {
            Authorization: "Bearer " + token
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch notifications");
      }

      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
      setError("");

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  // Mark individual notification as read
  const markAsRead = async (notificationId) => {
    try {
      const response = await fetch(
        `https://campuscart-backend-gf9fb.onrender.com/api/notifications/${notificationId}/read`,
        {
          method: "PUT",
          headers: {
            Authorization: "Bearer " + token
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to mark as read");
      }

      fetchNotifications();

    } catch (err) {
      alert(err.message);
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    try {
      const response = await fetch(
        "https://campuscart-backend-gf9fb.onrender.com/api/notifications/read-all",
        {
          method: "PUT",
          headers: {
            Authorization: "Bearer " + token
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to mark all as read");
      }

      fetchNotifications();

    } catch (err) {
      alert(err.message);
    }
  };

  // Loading screen
  if (loading) {
    return (
      <div className="notifications-container">
        <h2>Loading Notifications...</h2>
      </div>
    );
  }

  return (
    <div className="notifications-container">

      <div className="notifications-header">

        <div>
          <h2>🔔 Notifications</h2>
          <p>
            You have {unreadCount} unread notification(s).
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            className="mark-all-btn"
            onClick={markAllAsRead}
          >
            Mark All as Read
          </button>
        )}

      </div>

      {error && (
        <p className="notification-error">{error}</p>
      )}

      {notifications.length === 0 ? (

        <div className="no-notifications">
          <h3>🔔 No Notifications Yet</h3>
          <p>
            When a product in your Wishlist is sold,
            you will receive a notification here.
          </p>
          <Link to="/marketplace">
            Explore Marketplace
          </Link>
        </div>

      ) : (

        <div className="notification-list">

          {notifications.map((notification) => (

            <div
              className={`notification-card ${
                notification.isRead ? "read" : "unread"
              }`}
              key={notification._id}
            >

              <div className="notification-content">

                <h3>
                  {notification.type === "product_sold"
                    ? "📦 Product Sold"
                    : "🔔 Notification"}
                </h3>

                <p>{notification.message}</p>

                {notification.productName && (
                  <p className="notification-product">
                    Product: {notification.productName}
                  </p>
                )}

                <small>
                  {new Date(notification.createdAt).toLocaleString()}
                </small>

                <div className="notification-actions">

                  {notification.productId && (
                    <Link
                      to={`/product/${
                        typeof notification.productId === "object"
                          ? notification.productId._id
                          : notification.productId
                      }`}
                      className="view-product-btn"
                    >
                      View Product
                    </Link>
                  )}

                  {!notification.isRead && (
                    <button
                      className="mark-read-btn"
                      onClick={() => markAsRead(notification._id)}
                    >
                      Mark as Read
                    </button>
                  )}

                  {notification.isRead && (
                    <span className="read-label">
                      ✓ Read
                    </span>
                  )}

                </div>

              </div>

            </div>

          ))}

        </div>

      )}

    </div>
  );
}

export default Notifications;