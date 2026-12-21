import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { collection, getDocs } from "firebase/firestore";
import { Star, Clock, ArrowRight, Sparkles } from "lucide-react";
import { db } from "../firebase";
import { products as fallbackProducts } from "../data/products";
import { foodItems as fallbackFood } from "../data/food";
import { useCart } from "../context/CartContext";

const BADGE_TAGS = ["Limited Edition", "Rare Piece", "Pre-Order", "New Arrival"];

export default function Home() {
  const { addToCart } = useCart();
  const [foodList, setFoodList] = useState(fallbackFood);
  const [productList, setProductList] = useState(fallbackProducts);

  useEffect(() => {
    let cancelled = false;
    async function loadCatalog() {
      try {
        const snap = await getDocs(collection(db, "items"));
        if (!cancelled && !snap.empty) {
          const all = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          const liveFood = all.filter((i) => i.type === "food");
          const liveProducts = all.filter((i) => i.type !== "food");
          if (liveFood.length > 0) setFoodList(liveFood);
          if (liveProducts.length > 0) setProductList(liveProducts);
        }
      } catch {
        // Use local fallback catalog when Firestore is empty/unreachable
      }
    }
    loadCatalog();
    return () => {
      cancelled = true;
    };
  }, []);

  const topFood = foodList.slice(0, 4);
  const topProducts = productList.slice(0, 4);

  return (
    <div className="container" style={{ padding: "32px 22px 58px" }}>
      {/* Dual Hero Cards */}
      <section className="hero-grid">
        <div className="hero-card">
          <div>
            <span
              className="lux-pill-tag"
              style={{ display: "inline-flex", alignItems: "center", gap: 5, marginBottom: 12 }}
            >
              <Sparkles size={11} /> Gourmet Delivery
            </span>
            <h2>Fine Dining & Gourmet Delivery</h2>
            <p>Chef-curated meals and signature dishes delivered hot in ~30 mins.</p>
            <Link to="/food" className="btn btn-gold">
              Explore Menu <ArrowRight size={15} />
            </Link>
          </div>
          <div className="hero-media-pair">
            {topFood.slice(0, 2).map((item) => (
              <img key={item.id} src={item.image} alt={item.name} />
            ))}
          </div>
        </div>

        <div className="hero-card">
          <div>
            <span
              className="lux-pill-tag"
              style={{ display: "inline-flex", alignItems: "center", gap: 5, marginBottom: 12 }}
            >
              <Sparkles size={11} /> Curated Store
            </span>
            <h2>Curated Shopping & Flagship Tech</h2>
            <p>Audio, timepieces, flagship gadgets & lifestyle pieces in one cart.</p>
            <Link to="/products" className="btn btn-gold">
              Shop Collection <ArrowRight size={15} />
            </Link>
          </div>
          <div className="hero-media-pair">
            {topProducts.slice(0, 2).map((item) => (
              <img key={item.id} src={item.image} alt={item.name} />
            ))}
          </div>
        </div>
      </section>

      {/* Row 1: Dining */}
      <div className="section-head">
        <h2>Signature Restaurants & Fine Dining</h2>
        <Link to="/food" style={{ color: "var(--gold)", fontSize: "0.85rem", fontWeight: 600 }}>
          View All →
        </Link>
      </div>
      <section className="horizontal-grid">
        {topFood.map((item) => (
          <article key={item.id} className="h-card">
            <img src={item.image} alt={item.name} className="h-card-thumb" />
            <div className="h-card-body">
              <div>
                <h3 style={{ fontSize: "0.9rem", color: "var(--text)", marginBottom: 4 }}>
                  {item.name}
                </h3>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    fontSize: "0.73rem",
                    color: "var(--muted)",
                    marginBottom: 4,
                  }}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                    <Star size={11} fill="#dfc070" color="#dfc070" /> {item.rating || 4.8}
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                    <Clock size={11} color="#dfc070" /> {item.deliveryTime || "25 mins"}
                  </span>
                </div>
                <div style={{ fontSize: "0.74rem", color: "var(--muted)" }}>
                  {item.cuisine || item.category}
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
                <span style={{ color: "var(--gold-bright)", fontWeight: 700, fontSize: "0.88rem" }}>
                  ₹{item.price}
                </span>
                <button
                  type="button"
                  className="btn btn-outline-gold"
                  style={{ padding: "5px 11px", fontSize: "0.72rem" }}
                  onClick={() => addToCart({ ...item, type: "food" })}
                >
                  Order Now
                </button>
              </div>
            </div>
          </article>
        ))}
      </section>

      {/* Row 2: Tech & Lifestyle */}
      <div className="section-head">
        <h2>Exclusive Tech & Lifestyle</h2>
        <Link to="/products" style={{ color: "var(--gold)", fontSize: "0.85rem", fontWeight: 600 }}>
          View All →
        </Link>
      </div>
      <section className="horizontal-grid">
        {topProducts.map((item, idx) => (
          <article key={item.id} className="h-card">
            <img src={item.image} alt={item.name} className="h-card-thumb" />
            <div className="h-card-body">
              <div>
                <span className="lux-pill-tag" style={{ display: "inline-block", marginBottom: 5 }}>
                  {item.tag || BADGE_TAGS[idx % BADGE_TAGS.length]}
                </span>
                <h3 style={{ fontSize: "0.9rem", color: "var(--text)", marginBottom: 4 }}>
                  {item.name}
                </h3>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    fontSize: "0.73rem",
                    color: "var(--muted)",
                  }}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                    <Star size={11} fill="#dfc070" color="#dfc070" /> {item.rating || 4.7}
                  </span>
                  <span>{item.category}</span>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
                <span style={{ color: "var(--gold-bright)", fontWeight: 700, fontSize: "0.9rem" }}>
                  ₹{item.price}
                </span>
                <button
                  type="button"
                  className="btn btn-gold"
                  style={{ padding: "5px 12px", fontSize: "0.72rem" }}
                  onClick={() => addToCart({ ...item, type: "product" })}
                >
                  Shop Now
                </button>
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}