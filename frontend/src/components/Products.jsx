import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const navigate = useNavigate();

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
        console.error("Featured products error:", err);
        setError("Unable to load featured products.");

      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, []);

  // Display only available products, newest first
  const featuredProducts = products
    .filter((product) => product.status !== "Sold")
    .sort((a, b) => {
      return (
        new Date(b.createdAt || 0) -
        new Date(a.createdAt || 0)
      );
    })
    .slice(0, 3);

  return (
    <section className="products">

      <div className="section-heading">

        <h2>Featured Products</h2>

        <Link to="/marketplace">
          View All →
        </Link>

      </div>

      {loading ? (

        <p>Loading featured products...</p>

      ) : error ? (

        <p className="no-products">{error}</p>

      ) : featuredProducts.length > 0 ? (

        <div className="product-container">

          {featuredProducts.map((product) => (

            <div className="product-card" key={product._id}>

              <img
                src={
                  product.image?.startsWith("http")
                    ? product.image
                    : "https://placehold.co/500x350?text=Product+Image"
                }
                alt={product.name}
              />

              <div className="product-info">

                <h3>{product.name}</h3>

                <p>{product.condition}</p>

                <h3 className="price">
                  ₹{product.price}
                </h3>

                <button
                  onClick={() =>
                    navigate(`/product/${product._id}`)
                  }
                >
                  View Details
                </button>

              </div>

            </div>

          ))}

        </div>

      ) : (

        <p className="no-products">
          No featured products available.
        </p>

      )}

    </section>
  );
}

export default Products;