import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { collection, query, where, getDocs } from "firebase/firestore";
import { Star, Search } from "lucide-react";
import { db } from "../firebase";
import { products as fallbackProducts } from "../data/products";
import { useCart } from "../context/CartContext";

export default function Products() {
  const { addToCart } = useCart();
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState(fallbackProducts);
  const [category, setCategory] = useState("All");
  const [loadError, setLoadError] = useState("");

  const searchQuery = searchParams.get("q") || "";

  useEffect(() => {
    const loadItems = async () => {
      try {
        const q = query(collection(db, "items"), where("type", "==", "product"));
        const snap = await getDocs(q);
        if (!snap.empty) {
          setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        }
      } catch (error) {
        console.error("Product catalog load error:", error);
        setLoadError("Showing sample products because the live catalog could not be loaded.");
      }
    };
    loadItems();
  }, []);

  const categories = ["All", ...new Set(items.map((i) => i.category).filter(Boolean))];

  const filtered = items.filter((item) => {
    const matchCat = category === "All" || item.category === category;
    const matchQuery = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchQuery;
  });

  return (
    <div className="container page-shell">
    <header className="page-heading">
      <p className="eyebrow">The QuickKart collection</p>
      <h1>Shop Products</h1>
      <p>Electronics, fashion, and daily essentials with fast checkout.</p>
    </header>

    {loadError && <div className="alert-box alert-err" role="alert">{loadError}</div>}

    <div className="catalog-controls">
      <div className="catalog-search">
          <Search
            size={18}
          aria-hidden="true"
          />
          <input
            type="text"
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => {
              const value = e.target.value;
              setSearchParams(value ? { q: value } : {}, { replace: true });
            }}
          />
        </div>

        <div className="filter-chips" aria-label="Filter products by category">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`filter-chip${category === cat ? " active" : ""}`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="surface-panel empty-note">No products match your search.</div>
      ) : (
      <div className="item-grid">
        {filtered.map((item) => (
          <div key={item.id} className="card">
            <img src={item.image} alt={item.name} />
            <div className="card-body">
              <div className="card-meta">
                <span>{item.category}</span>
                <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <Star size={14} fill="var(--gold)" color="var(--gold)" /> {item.rating || 4.5}
                </span>
              </div>
              <div className="card-title">{item.name}</div>
              <p style={{ fontSize: "0.85rem", color: "var(--muted)" }}>{item.description}</p>
              <div className="card-footer">
                <span className="price">₹{item.price}</span>
                <button
                  className="btn btn-primary"
                  onClick={() => addToCart(item)}
                >
                  Add to Cart
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      )}
    </div>
  );
}