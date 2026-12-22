import { useState } from "react";
import "./SellProduct.css";

function SellProduct() {
  const user = JSON.parse(localStorage.getItem("user") || "null");
  const token = localStorage.getItem("token");

  const [formData, setFormData] = useState({
    name: "",
    category: "",
    price: "",
    condition: "",
    description: "",
    phone: ""
  });

  const [image, setImage] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  }

  function handleImage(e) {
    setImage(e.target.files[0]);
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (!token || !user) {
      setMessage("Please login before selling a product.");
      return;
    }

    if (!image) {
      setMessage("Please upload a product image.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      // Create FormData to send actual image file
      const productData = new FormData();

      Object.keys(formData).forEach((key) => {
        productData.append(key, formData[key]);
      });

      productData.append("image", image);

      // Send product details with JWT token
      const response = await fetch("https://campuscart-backend-gf9fb.onrender.com/api/products", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: productData
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to submit product.");
      }

      setMessage("Product added successfully to CampusCart!");

      setFormData({
        name: "",
        category: "",
        price: "",
        condition: "",
        description: "",
        phone: ""
      });

      setImage(null);
      e.target.reset();

    } catch (error) {
      setMessage("Error: " + error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="sell-product-page">

      <div className="sell-container">

        <h1>Sell Your Product</h1>

        <p className="sell-subtitle">
          List your unused products and connect with campus students.
        </p>

        <form onSubmit={handleSubmit}>

          <h2>Product Information</h2>

          <label>Product Name</label>
          <input
            type="text"
            name="name"
            placeholder="Enter product name"
            value={formData.name}
            onChange={handleChange}
            required
          />

          <label>Category</label>
          <select
            name="category"
            value={formData.category}
            onChange={handleChange}
            required
          >
            <option value="">Select Category</option>
            <option>Books</option>
            <option>Electronics</option>
            <option>Accessories</option>
            <option>Calculators</option>
            <option>Sports</option>
            <option>Others</option>
          </select>

          <label>Price (₹)</label>
          <input
            type="number"
            name="price"
            placeholder="Enter price"
            min="1"
            value={formData.price}
            onChange={handleChange}
            required
          />

          <label>Product Condition</label>
          <select
            name="condition"
            value={formData.condition}
            onChange={handleChange}
            required
          >
            <option value="">Select Condition</option>
            <option>Brand New</option>
            <option>Like New</option>
            <option>Good Condition</option>
            <option>Used</option>
          </select>

          <label>Description</label>
          <textarea
            name="description"
            placeholder="Describe your product..."
            value={formData.description}
            onChange={handleChange}
            required
          />

          <label>Upload Product Image</label>
          <input
            type="file"
            accept="image/*"
            onChange={handleImage}
            required
          />

          {image && (
            <p className="selected-image">
              Selected: {image.name}
            </p>
          )}

          <h2>Seller Information</h2>

          <label>Full Name</label>
          <input
            type="text"
            value={user?.name || ""}
            readOnly
          />

          <label>College Email</label>
          <input
            type="email"
            value={user?.email || ""}
            readOnly
          />

          <label>USN</label>
          <input
            type="text"
            value={user?.usn || ""}
            readOnly
          />

          <label>Contact Number</label>
          <input
            type="tel"
            name="phone"
            placeholder="Enter contact number"
            pattern="[0-9]{10}"
            value={formData.phone}
            onChange={handleChange}
            required
          />

          <button
            type="submit"
            className="submit-product-btn"
            disabled={loading}
          >
            {loading ? "Uploading..." : "Submit Product"}
          </button>

          {message && (
            <p className="sell-message">{message}</p>
          )}

        </form>

      </div>

    </div>
  );
}

export default SellProduct;