import { useState, useEffect } from "react";
import { collection, query, where, getDocs } from "firebase/firestore";
import { Star, Search, Clock } from "lucide-react";
import { db } from "../firebase";
import { foodItems as fallbackFood } from "../data/food";
import { useCart } from "../context/CartContext";

export default function Food() {
  const { addToCart } = useCart();
  const [items, setItems] = useState(fallbackFood);
  const [diet, setDiet] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const loadFood = async () => {
      try {
        const q = query(collection(db, "items"), where("type", "==", "food"));
        const snap = await getDocs(q);
        if (!snap.empty) {
          setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        }
      } catch (error) {
        console.error("Food catalog load error:", error);
        setLoadError("Showing sample dishes because the live dining catalog could not be loaded.");
      }
    };
    loadFood();
  }, []);

  const filtered = items.filter((item) => {
    const matchDiet = diet === "All" || (diet === "Veg" ? item.veg : !item.veg);
    const label = `${item.name} ${item.cuisine || item.category || ""}`.toLowerCase();
    const matchQuery = label.includes(searchQuery.toLowerCase());
    return matchDiet && matchQuery;
  });

  return (
    <div className="container page-shell">
    <header className="page-heading">
      <p className="eyebrow">The QuickKart dining collection</p>
      <h1>Order Food</h1>
      <p>Hot dishes delivered fresh to your door.</p>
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
            placeholder="Search dish or cuisine..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="filter-chips" aria-label="Filter food by diet">
          {["All", "Veg", "Non-Veg"].map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setDiet(type)}
              className={`filter-chip${diet === type ? " active" : ""}`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="surface-panel empty-note">No dishes match your search.</div>
      ) : (
      <div className="item-grid">
        {filtered.map((item) => (
          <div key={item.id} className="card">
            <img src={item.image} alt={item.name} />
            <div className="card-body">
              <div className="card-meta">
                <span>{item.cuisine || item.category}</span>
                <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <Star size={14} fill="var(--gold)" color="var(--gold)" /> {item.rating || 4.5}
                </span>
              </div>
              <div className="card-title">{item.name}</div>
              <div className="card-meta">
                <span className={`diet-tag ${item.veg ? "veg" : "non-veg"}`}>
                  {item.veg ? "● VEG" : "● NON-VEG"}
                </span>
                <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <Clock size={14} /> {item.deliveryTime || "25 mins"}
                </span>
              </div>
              <div className="card-footer">
                <span className="price">₹{item.price}</span>
                <button
                  className="btn btn-food"
                  onClick={() => addToCart(item)}
                >
                  Add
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