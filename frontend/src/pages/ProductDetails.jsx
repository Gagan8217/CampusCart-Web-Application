import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import "./ProductDetails.css";

function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Review states
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [reviewMessage, setReviewMessage] = useState("");

  const token = localStorage.getItem("token");

  let loggedInUser = null;

  try {
    loggedInUser = JSON.parse(
      localStorage.getItem("user") || "null"
    );
  } catch {
    loggedInUser = null;
  }

  // ========================================
  // FETCH PRODUCT DETAILS
  // ========================================

  useEffect(() => {
    async function fetchProduct() {
      try {
        const response = await fetch(
          `https://campuscart-backend-gfgb.onrender.com/api/products/${id}`
        );

        if (!response.ok) {
          throw new Error("Product not found");
        }

        const data = await response.json();
        setProduct(data);

      } catch (err) {
        setError("Unable to load product details.");
      } finally {
        setLoading(false);
      }
    }

    fetchProduct();
  }, [id]);

  // ========================================
  // FETCH PRODUCT REVIEWS
  // ========================================

  async function fetchReviews() {
    try {
      const response = await fetch(
        `https://campuscart-backend-gfgb.onrender.com/api/products/${id}/reviews`
      );

      if (!response.ok) {
        throw new Error("Unable to load reviews");
      }

      const data = await response.json();

      setReviews(data.reviews || []);
      setAverageRating(data.averageRating || 0);
      setTotalReviews(data.totalReviews || 0);

    } catch (err) {
      console.error("Review loading error:", err);
    }
  }

  useEffect(() => {
    fetchReviews();
  }, [id]);

  // ========================================
  // SUBMIT A REVIEW
  // ========================================

  async function handleReviewSubmit(e) {
    e.preventDefault();

    if (!token) {
      alert("Please login to submit a review.");
      navigate("/login");
      return;
    }

    if (!comment.trim()) {
      setReviewMessage("Please enter your review.");
      return;
    }

    try {
      setSubmitting(true);
      setReviewMessage("");

      const response = await fetch(
        `https://campuscart-backend-gfgb.onrender.com/api/products/${id}/reviews`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            rating,
            comment
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to submit review."
        );
      }

      setReviewMessage("Review submitted successfully! ⭐");
      setComment("");
      setRating(5);

      await fetchReviews();

    } catch (err) {
      setReviewMessage(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  // ========================================
  // LOADING AND ERROR
  // ========================================

  if (loading) {
    return (
      <div className="product-status">
        Loading product details...
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="product-status">
        <h2>{error || "Product not found"}</h2>

        <button
          className="back-button"
          onClick={() => navigate("/marketplace")}
        >
          ← Back to Marketplace
        </button>
      </div>
    );
  }

  // ========================================
  // WHATSAPP CONTACT DETAILS
  // ========================================

  const whatsappNumber = (product.phone || "").replace(
    /\D/g,
    ""
  );

  const formattedNumber =
    whatsappNumber.length === 10
      ? "91" + whatsappNumber
      : whatsappNumber;

  const whatsappMessage = encodeURIComponent(
    `Hi ${product.sellerName}, I am interested in your product "${product.name}" listed on CampusCart. Is it still available?`
  );

  const whatsappLink =
    `https://wa.me/${formattedNumber}?text=${whatsappMessage}`;

  // ========================================
  // REVIEW CONDITIONS
  // ========================================

  const alreadyReviewed = reviews.some(
    (review) =>
      review.studentEmail === loggedInUser?.email
  );

  const isSeller =
    loggedInUser?.email === product.email;

  // ========================================
  // RENDER PRODUCT DETAILS
  // ========================================

  return (
    <section className="product-details-page">

      {/* BACK BUTTON */}

      <button
        className="back-button"
        onClick={() => navigate("/marketplace")}
      >
        ← Back to Marketplace
      </button>

      <div className="product-details-container">

        {/* PRODUCT IMAGE */}

        <div className="product-details-image">
          <img
            src={
              product.image?.startsWith("http")
                ? product.image
                : "https://placehold.co/700x550?text=Product+Image"
            }
            alt={product.name}
          />
        </div>

        {/* PRODUCT INFORMATION */}

        <div className="product-details-info">

          <span className="product-category">
            {product.category}
          </span>

          <h1>{product.name}</h1>

          <span
            className={
              product.status === "Sold"
                ? "product-detail-status sold"
                : "product-detail-status available"
            }
          >
            {product.status || "Available"}
          </span>

          <h2 className="product-detail-price">
            ₹{product.price}
          </h2>

          {/* AVERAGE RATING */}

          <div className="product-average-rating">
            <span className="rating-stars">
              {"★".repeat(Math.round(averageRating))}
              {"☆".repeat(5 - Math.round(averageRating))}
            </span>

            <strong>
              {averageRating.toFixed(1)} / 5
            </strong>

            <span>
              ({totalReviews} reviews)
            </span>
          </div>

          <p className="product-condition">
            Condition: <strong>{product.condition}</strong>
          </p>

          <div className="product-description">
            <h3>Product Description</h3>
            <p>{product.description}</p>
          </div>

        </div>

      </div>

      {/* ========================================
          SELLER INFORMATION
      ======================================== */}

      <div className="seller-details-card">

        <h2>Seller Information</h2>

        <div className="seller-details-grid">

          <div>
            <span>Seller Name</span>
            <strong>{product.sellerName}</strong>
          </div>

          {!token ? (

            <div>
              <span>College Email</span>
              <strong>Login to view</strong>
            </div>

          ) : (

            <>
              <div>
                <span>College Email</span>
                <strong>{product.email}</strong>
              </div>

              <div>
                <span>USN</span>
                <strong>{product.usn}</strong>
              </div>

              <div>
                <span>Contact Number</span>
                <strong>{product.phone}</strong>
              </div>
            </>

          )}

        </div>

        {/* CONTACT SELLER BUTTON */}

        {product.status === "Sold" ? (

          <div className="product-sold-message">
            This product has already been sold.
          </div>

        ) : isSeller ? (

          <div className="product-sold-message">
            This is your own product.
          </div>

        ) : !token ? (

          <button
            className="contact-seller-btn"
            onClick={() => navigate("/login")}
          >
            Login to Contact Seller
          </button>

        ) : (

          <a
            href={whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="contact-seller-btn"
          >
            Contact Seller on WhatsApp
          </a>

        )}

      </div>

      {/* ========================================
          PRODUCT REVIEWS
      ======================================== */}

      <div className="reviews-section">

        <h2>⭐ Product Reviews & Ratings</h2>

        <div className="reviews-summary">

          <h1>{averageRating.toFixed(1)} / 5</h1>

          <div className="rating-stars">
            {"★".repeat(Math.round(averageRating))}
            {"☆".repeat(5 - Math.round(averageRating))}
          </div>

          <p>Based on {totalReviews} reviews</p>

        </div>

        {/* SUBMIT REVIEW FORM */}

        {!token ? (

          <div className="review-login-message">

            <p>Please login to write a review.</p>

            <button onClick={() => navigate("/login")}>
              Login to Review
            </button>

          </div>

        ) : isSeller ? (

          <p className="review-info-message">
            You cannot review your own product.
          </p>

        ) : alreadyReviewed ? (

          <p className="review-info-message">
            You have already submitted a review for this product.
          </p>

        ) : (

          <form
            className="review-form"
            onSubmit={handleReviewSubmit}
          >

            <h3>Write Your Review</h3>

            <label>Give Your Rating</label>

            <select
              value={rating}
              onChange={(e) =>
                setRating(Number(e.target.value))
              }
            >
              <option value="5">★★★★★ - Excellent</option>
              <option value="4">★★★★ - Very Good</option>
              <option value="3">★★★ - Good</option>
              <option value="2">★★ - Average</option>
              <option value="1">★ - Poor</option>
            </select>

            <label>Write Your Comment</label>

            <textarea
              placeholder="Share your experience with this product..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={500}
              rows="4"
              required
            />

            <small>{comment.length}/500 characters</small>

            <button
              type="submit"
              disabled={submitting}
            >
              {submitting
                ? "Submitting..."
                : "Submit Review"}
            </button>

            {reviewMessage && (
              <p className="review-message">
                {reviewMessage}
              </p>
            )}

          </form>

        )}

        {/* DISPLAY ALL REVIEWS */}

        <div className="reviews-list">

          <h3>Student Reviews ({totalReviews})</h3>

          {reviews.length === 0 ? (

            <p className="no-reviews">
              No reviews yet. Be the first to review this product!
            </p>

          ) : (

            reviews.map((review) => (

              <div
                className="review-card"
                key={review._id}
              >

                <div className="review-card-header">

                  <strong>{review.studentName}</strong>

                  <span className="rating-stars">
                    {"★".repeat(review.rating)}
                    {"☆".repeat(5 - review.rating)}
                  </span>

                </div>

                <p>{review.comment}</p>

                <small>
                  {new Date(
                    review.createdAt
                  ).toLocaleDateString()}
                </small>

              </div>

            ))

          )}

        </div>

      </div>

    </section>
  );
}

export default ProductDetails;