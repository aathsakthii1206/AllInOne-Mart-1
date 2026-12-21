import { useEffect, useMemo, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { Search, Star, Clock, Utensils } from "lucide-react";
import { db } from "../firebase";
import { foodItems as fallbackFood } from "../data/food";
import { useCart } from "../context/CartContext";

export default function Food() {
  const { addToCart } = useCart();

  const [items, setItems] = useState(fallbackFood);
  const [searchText, setSearchText] = useState("");
  const [dietFilter, setDietFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function loadFood() {
      try {
        const q = query(collection(db, "items"), where("type", "==", "food"));
        const snap = await getDocs(q);
        if (!cancelled && !snap.empty) {
          setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        }
      } catch {
        // Fallback to local menu when Firestore is empty/unreachable
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadFood();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const needle = searchText.trim().toLowerCase();
    return items.filter((item) => {
      const matchDiet =
        dietFilter === "all" ||
        (dietFilter === "veg" && item.veg === true) ||
        (dietFilter === "nonveg" && item.veg === false);
      const matchQuery =
        !needle ||
        item.name?.toLowerCase().includes(needle) ||
        item.cuisine?.toLowerCase().includes(needle) ||
        item.category?.toLowerCase().includes(needle);
      return matchDiet && matchQuery;
    });
  }, [items, dietFilter, searchText]);

  return (
    <div className="container" style={{ padding: "34px 22px 60px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          flexWrap: "wrap",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div>
          <h1
            style={{
              fontFamily: "var(--font-serif)",
              color: "var(--gold)",
              fontSize: "1.9rem",
              letterSpacing: "0.04em",
            }}
          >
            Gourmet Dining
          </h1>
          <p style={{ color: "var(--muted)", marginTop: 6, fontSize: "0.9rem" }}>
            Signature dishes & chef-crafted meals delivered hot in ~30 mins
          </p>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            background: "var(--card)",
            border: "1px solid var(--border)",
            borderRadius: 999,
            padding: "8px 16px",
            minWidth: 260,
          }}
        >
          <Search size={16} color="#dfc070" />
          <input
            type="text"
            placeholder="Search dishes or cuisines..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            style={{
              background: "transparent",
              border: "none",
              outline: "none",
              color: "var(--text)",
              fontSize: "0.88rem",
              width: "100%",
              fontFamily: "inherit",
            }}
          />
        </div>
      </div>

      {/* Diet Filter */}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 26 }}>
        {[
          { key: "all", label: "All Dishes" },
          { key: "veg", label: "Pure Veg" },
          { key: "nonveg", label: "Non-Veg" },
        ].map((opt) => (
          <button
            key={opt.key}
            type="button"
            onClick={() => setDietFilter(opt.key)}
            className={dietFilter === opt.key ? "btn btn-gold" : "btn btn-outline-gold"}
            style={{ padding: "7px 16px", fontSize: "0.82rem" }}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p style={{ color: "var(--muted)", textAlign: "center", padding: "50px 0" }}>
          Loading menu...
        </p>
      ) : filtered.length === 0 ? (
        <div
          style={{
            background: "var(--card)",
            border: "1px solid var(--border)",
            borderRadius: 16,
            padding: "56px 24px",
            textAlign: "center",
          }}
        >
          <Utensils size={42} color="#dfc070" style={{ margin: "0 auto 12px" }} />
          <h3>No dishes match your filter</h3>
          <p style={{ color: "var(--muted)", marginTop: 8, marginBottom: 18 }}>
            Clear your search or switch between Veg / Non-Veg.
          </p>
          <button
            type="button"
            className="btn btn-outline-gold"
            onClick={() => {
              setDietFilter("all");
              setSearchText("");
            }}
          >
            Show All Dishes
          </button>
        </div>
      ) : (
        <div className="item-grid">
          {filtered.map((item) => (
            <article key={item.id} className="card">
              <img src={item.image} alt={item.name} />
              <div className="card-body">
                <div className="card-meta">
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        background: item.veg ? "var(--success)" : "var(--danger)",
                        display: "inline-block",
                      }}
                    />
                    {item.cuisine || item.category}
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <Star size={12} fill="#dfc070" color="#dfc070" />
                    {item.rating || 4.8}
                  </span>
                </div>

                <h3 className="card-title">{item.name}</h3>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    fontSize: "0.78rem",
                    color: "var(--muted)",
                  }}
                >
                  <Clock size={12} color="#dfc070" />
                  {item.deliveryTime || "25 mins"}
                </div>

                <div className="card-footer">
                  <span className="price">₹{item.price}</span>
                  <button
                    type="button"
                    className="btn btn-outline-gold"
                    style={{ padding: "7px 16px", fontSize: "0.8rem" }}
                    onClick={() => addToCart({ ...item, type: "food" })}
                  >
                    Order Now
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}