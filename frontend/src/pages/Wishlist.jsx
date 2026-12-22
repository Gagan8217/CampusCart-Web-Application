import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Wishlist.css";

function Wishlist() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [removingId, setRemovingId] = useState(null);

  const navigate = useNavigate();

  // Fetch Wishlist products
  useEffect(() => {
    fetchWishlist();
  }, []);

  async function fetchWishlist() {
    try {
      const token = localStorage.getItem("token");

      if (!token) {
        navigate("/login");
        return;
      }

      const response = await fetch(
        "https://campuscart-backend-gf9fb.onrender.com/api/wishlist",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch Wishlist.");
      }

      setProducts(data.products);

    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  // Remove product from Wishlist
  async function removeFromWishlist(productId) {
    try {
      setRemovingId(productId);
      setMessage("");

      const token = localStorage.getItem("token");

      const response = await fetch(
        `https://campuscart-backend-gf9fb.onrender.com/api/wishlist/${productId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to remove product.");
      }

      setProducts((previousProducts) =>
        previousProducts.filter(
          (product) => product._id !== productId
        )
      );

      setMessage("Product removed from Wishlist!");

    } catch (error) {
      setMessage(error.message);
    } finally {
      setRemovingId(null);
    }
  }

  if (loading) {
    return (
      <h2 className="wishlist-message">
        Loading your Wishlist...
      </h2>
    );
  }

  return (
    <div className="wishlist-page">

      <div className="wishlist-container">

        <h1>❤️ My Wishlist</h1>

        <p className="wishlist-subtitle">
          All your favourite campus products in one place.
        </p>

        {message && (
          <p className="wishlist-status">
            {message}
          </p>
        )}

        {products.length === 0 ? (

          <div className="empty-wishlist">

            <h2>Your Wishlist is Empty!</h2>

            <p>
              You haven't saved any products yet.
            </p>

            <Link to="/marketplace" className="wishlist-shop-btn">
              Explore Marketplace
            </Link>

          </div>

        ) : (

          <div className="wishlist-grid">

            {products.map((product) => (

              <div className="wishlist-card" key={product._id}>

                <img
                  src={
                    product.image ||
                    "https://placehold.co/500x350?text=Product+Image"
                  }
                  alt={product.name}
                  className="wishlist-image"
                />

                <div className="wishlist-details">

                  <h2>{product.name}</h2>

                  <p>{product.category}</p>

                  <h3>₹{product.price}</h3>

                  <p>
                    <strong>Condition:</strong> {product.condition}
                  </p>

                  <div className="wishlist-buttons">

                    <Link
                      to={`/product/${product._id}`}
                      className="wishlist-view-btn"
                    >
                      View Details
                    </Link>

                    <button
                      className="wishlist-remove-btn"
                      onClick={() =>
                        removeFromWishlist(product._id)
                      }
                      disabled={removingId === product._id}
                    >
                      {removingId === product._id
                        ? "Removing..."
                        : "Remove"}
                    </button>

                  </div>

                </div>

              </div>

            ))}

          </div>

        )}

      </div>

    </div>
  );
}

export default Wishlist;