import { Link } from "react-router-dom";
import { Star, ArrowRight } from "lucide-react";
import { products } from "../data/products";
import { foodItems } from "../data/food";
import { useCart } from "../context/CartContext";

const productBadges = ["Limited Edition", "Rare Piece", "Pre-Order", "New Arrival"];

export default function Home() {
  const { addToCart } = useCart();

  const featuredFood = foodItems.slice(0, 4);
  const featuredProducts = products.slice(0, 4);

  return (
    <div className="container lux-home">
      {/* Top Dual Luxury Hero Cards */}
      <section className="hero-duo">
        <div className="hero-card">
          <h1 className="hero-card-title">
            Fine Dining & Gourmet Delivery
          </h1>
          <p className="hero-card-sub">
            Chef-crafted meals and signature dishes delivered hot in 30 mins
          </p>

          <div className="hero-media-row">
            {featuredFood.slice(0, 2).map((item) => (
              <div key={item.id} className="hero-media-frame">
                <img src={item.image} alt={item.name} />
              </div>
            ))}
          </div>

          <Link to="/food" className="btn btn-gold">
            Order Food
          </Link>
        </div>

        <div className="hero-card">
          <h1 className="hero-card-title">
            Curated Shopping & Flagship Tech
          </h1>
          <p className="hero-card-sub">
            Exclusive gadgets, fashion & everyday lifestyle essentials
          </p>

          <div className="hero-media-row">
            {featuredProducts.slice(0, 2).map((item) => (
              <div key={item.id} className="hero-media-frame">
                <img src={item.image} alt={item.name} />
              </div>
            ))}
          </div>

          <Link to="/products" className="btn btn-gold">
            Explore Collection
          </Link>
        </div>
      </section>

      {/* Row 1: Signature Restaurants & Fine Dining */}
      <section className="lux-section">
        <div className="lux-sec-head">
          <h2>Signature Restaurants & Fine Dining</h2>
          <Link to="/food" className="lux-see-all">
            Discover All <ArrowRight size={15} />
          </Link>
        </div>

        <div className="lux-row-grid">
          {featuredFood.map((item) => (
            <article key={item.id} className="lux-hcard">
              <img src={item.image} alt={item.name} className="lux-hcard-img" />
              <div className="lux-hcard-body">
                <div>
                  <h3 className="lux-hcard-title">{item.name}</h3>
                  <div className="lux-meta">
                    <Star size={11} fill="#dfc070" color="#dfc070" />
                    <span>
                      {item.rating || 4.8} ({item.deliveryTime || "25 mins"})
                    </span>
                  </div>
                  <div className="lux-desc">{item.cuisine || item.category}</div>
                </div>

                <div className="lux-hcard-foot lux-hcard-foot-end">
                  <button
                    type="button"
                    className="lux-mini-btn outline"
                    onClick={() => addToCart(item)}
                  >
                    Order Now
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Row 2: Exclusive Tech & Lifestyle */}
      <section className="lux-section">
        <div className="lux-sec-head">
          <h2>Exclusive Tech & Lifestyle</h2>
          <Link to="/products" className="lux-see-all">
            View Collection <ArrowRight size={15} />
          </Link>
        </div>

        <div className="lux-row-grid">
          {featuredProducts.map((item, idx) => (
            <article key={item.id} className="lux-hcard">
              <img src={item.image} alt={item.name} className="lux-hcard-img" />
              <div className="lux-hcard-body">
                <div>
                  <div className="lux-hcard-top">
                    <h3 className="lux-hcard-title">{item.name}</h3>
                    <span className="lux-pill-tag">
                      {productBadges[idx % productBadges.length]}
                    </span>
                  </div>
                  <div className="lux-meta">
                    <Star size={11} fill="#dfc070" color="#dfc070" />
                    <span>
                      {item.rating || 4.7} • {item.category}
                    </span>
                  </div>
                </div>

                <div className="lux-hcard-foot">
                  <span className="lux-price">₹{item.price}</span>
                  <button
                    type="button"
                    className="lux-mini-btn solid"
                    onClick={() => addToCart(item)}
                  >
                    Shop Now
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}