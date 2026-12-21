import { useState } from "react";
import { useNavigate } from "react-router-dom";

function Hero() {
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  function handleSearch(e) {
    e.preventDefault();

    const searchValue = search.trim();

    if (!searchValue) {
      navigate("/marketplace");
      return;
    }

    navigate(`/marketplace?search=${encodeURIComponent(searchValue)}`);
  }

  return (
    <section className="hero">
      <div className="hero-content">

        <h1>
          Buy, Sell & Exchange
          <span> Within Your Campus.</span>
        </h1>

        <p>
          Your campus marketplace for books, electronics,
          accessories and everything students need.
        </p>

        <form className="search-box" onSubmit={handleSearch}>

          <input
            type="text"
            placeholder="Search for books, electronics..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <button type="submit">Search</button>

        </form>

        <p className="hero-note">
          Exclusively for KLE College of Engineering students.
        </p>

      </div>
    </section>
  );
}

export default Hero;