import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { collection, getDocs, query, where } from "firebase/firestore";
import { Search, Star, ShoppingBag } from "lucide-react";
import { db } from "../firebase";
import { products as fallbackProducts } from "../data/products";
import { useCart } from "../context/CartContext";

export default function Products() {
  const { addToCart } = useCart();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryText = searchParams.get("q") || "";

  const [items, setItems] = useState(fallbackProducts);
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function loadProducts() {
      try {
        const q = query(collection(db, "items"), where("type", "==", "product"));
        const snap = await getDocs(q);
        if (!cancelled && !snap.empty) {
          setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        }
      } catch {
        // Fallback to local curated catalog when Firestore is empty/unreachable
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadProducts();
    return () => {
      cancelled = true;
    };
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(items.map((i) => i.category).filter(Boolean)));
    return ["All", ...unique];
  }, [items]);

  const filtered = useMemo(() => {
    const needle = queryText.trim().toLowerCase();
    return items.filter((item) => {
      const matchCat = category === "All" || item.category === category;
      const matchQuery =
        !needle ||
        item.name?.toLowerCase().includes(needle) ||
        item.category?.toLowerCase().includes(needle) ||
        item.description?.toLowerCase().includes(needle);
      return matchCat && matchQuery;
    });
  }, [items, category, queryText]);

  const handleSearchChange = (value) => {
    if (value.trim()) {
      setSearchParams({ q: value }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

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
            Curated Shopping
          </h1>
          <p style={{ color: "var(--muted)", marginTop: 6, fontSize: "0.9rem" }}>
            Flagship tech, timepieces, audio & lifestyle essentials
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
            placeholder="Filter products..."
            value={queryText}
            onChange={(e) => handleSearchChange(e.target.value)}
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

      {/* Category Filter Chips */}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 26 }}>
        {categories.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={active ? "btn btn-gold" : "btn btn-outline-gold"}
              style={{ padding: "7px 16px", fontSize: "0.82rem" }}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {loading ? (
        <p style={{ color: "var(--muted)", textAlign: "center", padding: "50px 0" }}>
          Loading collection...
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
          <ShoppingBag size={42} color="#dfc070" style={{ margin: "0 auto 12px" }} />
          <h3>No matching products found</h3>
          <p style={{ color: "var(--muted)", marginTop: 8, marginBottom: 18 }}>
            Try clearing your search filter or picking another category.
          </p>
          <button
            type="button"
            className="btn btn-outline-gold"
            onClick={() => {
              setCategory("All");
              setSearchParams({}, { replace: true });
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="item-grid">
          {filtered.map((item) => (
            <article key={item.id} className="card">
              <img src={item.image} alt={item.name} />
              <div className="card-body">
                <div className="card-meta">
                  <span style={{ color: "var(--gold)" }}>{item.category}</span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <Star size={12} fill="#dfc070" color="#dfc070" />
                    {item.rating || 4.7}
                  </span>
                </div>
                <h3 className="card-title">{item.name}</h3>
                {item.description && (
                  <p style={{ fontSize: "0.8rem", color: "var(--muted)", lineHeight: 1.45 }}>
                    {item.description}
                  </p>
                )}
                <div className="card-footer">
                  <span className="price">₹{item.price}</span>
                  <button
                    type="button"
                    className="btn btn-gold"
                    style={{ padding: "7px 16px", fontSize: "0.8rem" }}
                    onClick={() => addToCart({ ...item, type: "product" })}
                  >
                    Add to Cart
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