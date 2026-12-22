import { useState, useEffect } from "react";
import {
  useNavigate,
  useSearchParams
} from "react-router-dom";

function Marketplace() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(
    () => searchParams.get("search") || ""
  );

  const [category, setCategory] = useState("All");

  // Filter states
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [condition, setCondition] = useState("All");
  const [sortBy, setSortBy] = useState("newest");

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [wishlistIds, setWishlistIds] = useState([]);
  const [wishlistMessage, setWishlistMessage] = useState("");
  const [savingId, setSavingId] = useState(null);

  const navigate = useNavigate();

  // Read search term from URL
  useEffect(() => {
    setSearch(searchParams.get("search") || "");
  }, [searchParams]);

  // Fetch products from MongoDB
  useEffect(() => {
    async function fetchProducts() {
      try {
        const response = await fetch(
          "https://campuscart-backend-gf9fb.onrender.com/api/products"
        );

        if (!response.ok) {
          throw new Error("Failed to fetch products");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("Invalid product data received");
        }

        setProducts(data);

      } catch (err) {
        console.error("Product fetch error:", err);
        setError("Unable to load products. Please try again.");

      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, []);

  // Fetch logged-in student's Wishlist
  useEffect(() => {
    async function fetchWishlist() {
      const token = localStorage.getItem("token");

      if (!token) {
        setWishlistIds([]);
        return;
      }

      try {
        const response = await fetch(
          "https://campuscart-backend-gf9fb.onrender.com/api/wishlist",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        if (!response.ok) {
          return;
        }

        const data = await response.json();

        setWishlistIds(
          Array.isArray(data.products)
            ? data.products.map((product) => product._id)
            : []
        );

      } catch (err) {
        console.error("Wishlist fetch error:", err);
      }
    }

    fetchWishlist();
  }, []);

  // Add product to Wishlist
  async function addToWishlist(product) {
    const productId = product._id;

    if (product.status === "Sold") {
      setWishlistMessage("This product has already been sold.");
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      alert("Please login to add products to your Wishlist.");
      navigate("/login");
      return;
    }

    if (wishlistIds.includes(productId)) {
      setWishlistMessage("This product is already in your Wishlist.");
      return;
    }

    try {
      setSavingId(productId);
      setWishlistMessage("");

      const response = await fetch(
        `https://campuscart-backend-gf9fb.onrender.com/api/wishlist/${productId}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to add product.");
      }

      setWishlistIds((previousIds) => [
        ...previousIds,
        productId
      ]);

      setWishlistMessage("❤️ Product added to your Wishlist!");

    } catch (err) {
      setWishlistMessage(err.message);

    } finally {
      setSavingId(null);
    }
  }

  const categories = [
    "All",
    "Books",
    "Electronics",
    "Accessories",
    "Calculators",
    "Sports",
    "Others"
  ];

  // Search, filter and sorting
  const filteredProducts = products
    .filter((product) => {

      const searchValue = search.trim().toLowerCase();

      const matchesSearch =
        searchValue === "" ||
        [
          product.name,
          product.category,
          product.description
        ].some((value) =>
          String(value || "")
            .toLowerCase()
            .includes(searchValue)
        );

      const matchesCategory =
        category === "All" || product.category === category;

      const matchesMinPrice =
        minPrice === "" ||
        Number(product.price) >= Number(minPrice);

      const matchesMaxPrice =
        maxPrice === "" ||
        Number(product.price) <= Number(maxPrice);

      const matchesCondition =
        condition === "All" ||
        product.condition === condition;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesMinPrice &&
        matchesMaxPrice &&
        matchesCondition
      );
    })
    .sort((a, b) => {

      if (sortBy === "lowToHigh") {
        return Number(a.price) - Number(b.price);
      }

      if (sortBy === "highToLow") {
        return Number(b.price) - Number(a.price);
      }

      if (sortBy === "newest") {
        return (
          new Date(b.createdAt || 0) -
          new Date(a.createdAt || 0)
        );
      }

      return 0;
    });

  // Reset all filters
  function resetFilters() {
    setSearch("");
    setCategory("All");
    setMinPrice("");
    setMaxPrice("");
    setCondition("All");
    setSortBy("newest");

    setSearchParams({});
  }

  return (
    <section className="marketplace">

      <h1>Campus Marketplace</h1>

      <p>
        Discover products available from your campus students.
      </p>

      {/* Search */}
      <div className="marketplace-search">

        <input
          type="text"
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

      </div>

      {/* Category Filters */}
      <div className="marketplace-categories">

        {categories.map((item) => (

          <button
            key={item}
            className={
              category === item ? "active-category" : ""
            }
            onClick={() => setCategory(item)}
          >
            {item}
          </button>

        ))}

      </div>

      {/* Advanced Filters */}
      <div className="marketplace-filters">

        <h3>Filter & Sort Products</h3>

        <div className="filter-grid">

          {/* Minimum Price */}
          <div className="filter-group">

            <label>Minimum Price (₹)</label>

            <input
              type="number"
              min="0"
              placeholder="Min price"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
            />

          </div>

          {/* Maximum Price */}
          <div className="filter-group">

            <label>Maximum Price (₹)</label>

            <input
              type="number"
              min="0"
              placeholder="Max price"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
            />

          </div>

          {/* Condition */}
          <div className="filter-group">

            <label>Product Condition</label>

            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
            >
              <option value="All">All Conditions</option>
              <option value="New">New</option>
              <option value="Like New">Like New</option>
              <option value="Used">Used</option>
              <option value="Good Condition">Good Condition</option>
            </select>

          </div>

          {/* Sorting */}
          <div className="filter-group">

            <label>Sort Products</label>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="newest">Newest First</option>
              <option value="lowToHigh">Price: Low to High</option>
              <option value="highToLow">Price: High to Low</option>
            </select>

          </div>

        </div>

        {/* Reset Button */}
        <button
          className="reset-filters-btn"
          onClick={resetFilters}
        >
          Reset All Filters
        </button>

      </div>

      {/* Product Heading */}
      <div className="marketplace-heading">

        <h2>Campus Products</h2>

        <span>
          {filteredProducts.length} Products Found
        </span>

      </div>

      {wishlistMessage && (

        <p className="wishlist-message">
          {wishlistMessage}
        </p>

      )}

      {loading ? (

        <p>Loading products...</p>

      ) : error ? (

        <p className="no-products">{error}</p>

      ) : (

        <div className="marketplace-grid">

          {filteredProducts.length > 0 ? (

            filteredProducts.map((product) => (

              <div
                className="marketplace-card"
                key={product._id}
              >

                <img
                  src={
                    product.image?.startsWith("http")
                      ? product.image
                      : "https://placehold.co/500x350?text=Product+Image"
                  }
                  alt={product.name}
                />

                <div className="marketplace-info">

                  <h3>{product.name}</h3>

                  {/* Product Availability Badge */}
                  <span
                    className={
                      product.status === "Sold"
                        ? "marketplace-status-badge marketplace-sold"
                        : "marketplace-status-badge marketplace-available"
                    }
                  >
                    {product.status || "Available"}
                  </span>

                  <p>{product.condition}</p>

                  <h3 className="price">
                    ₹{product.price}
                  </h3>

                  {/* View Details */}
                  <button
                    onClick={() =>
                      navigate(`/product/${product._id}`)
                    }
                  >
                    View Details
                  </button>

                  {/* Wishlist Button */}
                  {product.status === "Sold" ? (

                    <button
                      className="wishlist-btn sold-product-btn"
                      disabled
                    >
                      Sold Out
                    </button>

                  ) : (

                    <button
                      className="wishlist-btn"
                      onClick={() => addToWishlist(product)}
                      disabled={
                        wishlistIds.includes(product._id) ||
                        savingId === product._id
                      }
                    >
                      {savingId === product._id
                        ? "Saving..."
                        : wishlistIds.includes(product._id)
                        ? "❤️ Saved"
                        : "♡ Add to Wishlist"}
                    </button>

                  )}

                </div>

              </div>

            ))

          ) : (

            <p className="no-products">
              No products found.
            </p>

          )}

        </div>

      )}

    </section>
  );
}

export default Marketplace;