import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import "./MyProducts.css";

function MyProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const [editingProduct, setEditingProduct] = useState(null);
  const [editFormData, setEditFormData] = useState({});
  const [editImage, setEditImage] = useState(null);

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [statusUpdatingId, setStatusUpdatingId] = useState(null);

  useEffect(() => {
    fetchMyProducts();
  }, []);

  // Fetch logged-in user's products
  async function fetchMyProducts() {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        "https://campuscart-backend-gf9fb.onrender.com/api/my-products",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch products.");
      }

      setProducts(data.products);
      setMessage("");

    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  // Change Product Availability Status
  async function handleStatusChange(product) {
    const newStatus =
      product.status === "Sold" ? "Available" : "Sold";

    const confirmChange = window.confirm(
      `Are you sure you want to mark this product as ${newStatus}?`
    );

    if (!confirmChange) {
      return;
    }

    try {
      setStatusUpdatingId(product._id);
      setMessage("");

      const token = localStorage.getItem("token");

      const response = await fetch(
        `https://campuscart-backend-gf9fb.onrender.com/api/products/${product._id}/status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            status: newStatus
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update product status.");
      }

      setProducts((previousProducts) =>
        previousProducts.map((item) =>
          item._id === product._id
            ? { ...item, status: newStatus }
            : item
        )
      );

      setMessage(`Product marked as ${newStatus} successfully!`);

    } catch (error) {
      setMessage(error.message);
    } finally {
      setStatusUpdatingId(null);
    }
  }

  // Open edit form
  function handleEdit(product) {
    setEditingProduct(product);

    setEditFormData({
      name: product.name,
      category: product.category,
      price: product.price,
      condition: product.condition,
      description: product.description,
      phone: product.phone || ""
    });

    setEditImage(null);
    setMessage("");
  }

  // Handle input changes
  function handleEditChange(event) {
    const { name, value } = event.target;

    setEditFormData({
      ...editFormData,
      [name]: value
    });
  }

  // Update product
  async function handleUpdate(event) {
    event.preventDefault();

    try {
      setSaving(true);
      setMessage("");

      const token = localStorage.getItem("token");

      const formData = new FormData();

      formData.append("name", editFormData.name);
      formData.append("category", editFormData.category);
      formData.append("price", editFormData.price);
      formData.append("condition", editFormData.condition);
      formData.append("description", editFormData.description);
      formData.append("phone", editFormData.phone);

      if (editImage) {
        formData.append("image", editImage);
      }

      const response = await fetch(
        `https://campuscart-backend-gf9fb.onrender.com/api/products/${editingProduct._id}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`
          },
          body: formData
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update product.");
      }

      setMessage("Product updated successfully!");
      setEditingProduct(null);
      setEditImage(null);

      await fetchMyProducts();

    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  // Delete product
  async function handleDelete(productId) {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this product? This action cannot be undone."
    );

    if (!confirmDelete) {
      return;
    }

    try {
      setDeletingId(productId);
      setMessage("");

      const token = localStorage.getItem("token");

      const response = await fetch(
        `https://campuscart-backend-gf9fb.onrender.com/api/products/${productId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete product.");
      }

      setProducts((previousProducts) =>
        previousProducts.filter(
          (product) => product._id !== productId
        )
      );

      setMessage("Product deleted successfully!");

    } catch (error) {
      setMessage(error.message);
    } finally {
      setDeletingId(null);
    }
  }

  if (loading) {
    return (
      <h2 className="my-products-message">
        Loading your products...
      </h2>
    );
  }

  return (
    <div className="my-products-page">

      <div className="my-products-container">

        <h1>My Products</h1>

        <p className="my-products-subtitle">
          Manage the products you have listed on CampusCart.
        </p>

        {message && (
          <p className="my-products-error">
            {message}
          </p>
        )}

        {products.length === 0 ? (

          <div className="empty-products">

            <h2>No Products Listed Yet!</h2>

            <p>
              You haven't uploaded any products to CampusCart.
            </p>

            <Link to="/sell" className="add-product-btn">
              + Sell Your First Product
            </Link>

          </div>

        ) : (

          <div className="my-products-grid">

            {products.map((product) => (

              <div className="my-product-card" key={product._id}>

                <img
                  src={product.image}
                  alt={product.name}
                  className="my-product-image"
                />

                <div className="my-product-details">

                  <h2>{product.name}</h2>

                  {/* Product Status Badge */}
                  <span
                    className={
                      product.status === "Sold"
                        ? "product-status-badge sold-badge"
                        : "product-status-badge available-badge"
                    }
                  >
                    {product.status || "Available"}
                  </span>

                  <p className="my-product-category">
                    {product.category}
                  </p>

                  <h3>₹{product.price}</h3>

                  <p>
                    <strong>Condition:</strong> {product.condition}
                  </p>

                  <p className="my-product-description">
                    {product.description}
                  </p>

                  <Link
                    to={`/product/${product._id}`}
                    className="view-product-btn"
                  >
                    View Product
                  </Link>

                  {/* Product Status Button */}
                  <button
                    className={
                      product.status === "Sold"
                        ? "mark-available-btn"
                        : "mark-sold-btn"
                    }
                    onClick={() => handleStatusChange(product)}
                    disabled={statusUpdatingId === product._id}
                  >
                    {statusUpdatingId === product._id
                      ? "Updating..."
                      : product.status === "Sold"
                      ? "Mark as Available"
                      : "Mark as Sold"}
                  </button>

                  {/* Edit and Delete Buttons */}
                  <div className="product-management-buttons">

                    <button
                      className="edit-product-btn"
                      onClick={() => handleEdit(product)}
                    >
                      Edit
                    </button>

                    <button
                      className="delete-product-btn"
                      onClick={() => handleDelete(product._id)}
                      disabled={deletingId === product._id}
                    >
                      {deletingId === product._id
                        ? "Deleting..."
                        : "Delete"}
                    </button>

                  </div>

                </div>

              </div>

            ))}

          </div>

        )}

        {/* Edit Product Form */}

        {editingProduct && (

          <div className="edit-product-overlay">

            <div className="edit-product-modal">

              <h2>Edit Product</h2>

              <form onSubmit={handleUpdate}>

                <label>Product Name</label>
                <input
                  type="text"
                  name="name"
                  value={editFormData.name}
                  onChange={handleEditChange}
                  required
                />

                <label>Category</label>
                <input
                  type="text"
                  name="category"
                  value={editFormData.category}
                  onChange={handleEditChange}
                  required
                />

                <label>Price (₹)</label>
                <input
                  type="number"
                  name="price"
                  value={editFormData.price}
                  onChange={handleEditChange}
                  min="1"
                  required
                />

                <label>Condition</label>
                <select
                  name="condition"
                  value={editFormData.condition}
                  onChange={handleEditChange}
                  required
                >
                  <option value="">Select Condition</option>
                  <option value="New">New</option>
                  <option value="Like New">Like New</option>
                  <option value="Good">Good</option>
                  <option value="Good Condition">Good Condition</option>
                  <option value="Fair">Fair</option>
                  <option value="Used">Used</option>
                </select>

                <label>Description</label>
                <textarea
                  name="description"
                  value={editFormData.description}
                  onChange={handleEditChange}
                  required
                />

                <label>Phone Number</label>
                <input
                  type="tel"
                  name="phone"
                  value={editFormData.phone}
                  onChange={handleEditChange}
                  required
                />

                <label>Change Product Image (Optional)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(event) =>
                    setEditImage(event.target.files[0])
                  }
                />

                <div className="edit-product-buttons">

                  <button
                    type="submit"
                    className="save-product-btn"
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>

                  <button
                    type="button"
                    className="cancel-edit-btn"
                    onClick={() => setEditingProduct(null)}
                    disabled={saving}
                  >
                    Cancel
                  </button>

                </div>

              </form>

            </div>

          </div>

        )}

      </div>

    </div>
  );
}

export default MyProducts;