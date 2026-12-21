import React from "react";

function About() {
  return (
    <div className="about-page">

      <section className="about-hero">
        <h1>About CampusCart</h1>
        <p>Your Campus. Your Marketplace.</p>
      </section>

      <section className="about-content">

        <div className="about-section">
          <h2>Who We Are</h2>
          <p>
            CampusCart is a student-focused online marketplace
            designed exclusively for KLE College of Engineering
            students. It provides a platform where students can
            buy, sell and exchange products within their campus.
          </p>
        </div>

        <div className="about-section">
          <h2>Our Mission</h2>
          <p>
            Our mission is to make campus shopping simple,
            affordable and convenient. We want to help students
            find useful products at reasonable prices while
            encouraging reuse and reducing waste.
          </p>
        </div>

        <div className="about-section">
          <h2>What You Can Do</h2>

          <div className="about-cards">

            <div className="about-card">
              <span>📚</span>
              <h3>Buy Products</h3>
              <p>
                Find affordable books, electronics and accessories.
              </p>
            </div>

            <div className="about-card">
              <span>💰</span>
              <h3>Sell Products</h3>
              <p>
                Sell your unused items to other campus students.
              </p>
            </div>

            <div className="about-card">
              <span>♻️</span>
              <h3>Reuse & Exchange</h3>
              <p>
                Give products a second life through reuse and exchange.
              </p>
            </div>

          </div>
        </div>

        <div className="about-section community">
          <h2>Our Campus Community</h2>
          <p>
            CampusCart aims to connect students and create a
            trusted campus marketplace where useful products
            can find new owners.
          </p>
        </div>

      </section>

    </div>
  );
}

export default About;