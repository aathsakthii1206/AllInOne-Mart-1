import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { collection, getDocs, query, where } from "firebase/firestore";
import { Package, Clock, MapPin } from "lucide-react";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";

const STATUS_STYLES = {
  Placed: { bg: "rgba(223, 192, 112, 0.14)", color: "#ebd089", border: "rgba(223, 192, 112, 0.38)" },
  Preparing: { bg: "rgba(96, 165, 250, 0.14)", color: "#93c5fd", border: "rgba(96, 165, 250, 0.38)" },
  "Out for Delivery": { bg: "rgba(251, 146, 60, 0.14)", color: "#fdba74", border: "rgba(251, 146, 60, 0.38)" },
  Delivered: { bg: "rgba(74, 222, 128, 0.14)", color: "#86efac", border: "rgba(74, 222, 128, 0.38)" },
  Cancelled: { bg: "rgba(248, 113, 113, 0.14)", color: "#fca5a5", border: "rgba(248, 113, 113, 0.38)" },
};

export default function Orders() {
  const { currentUser } = useAuth();
  const uid = currentUser?.uid;

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    async function loadOrders() {
      try {
        const q = query(collection(db, "orders"), where("userId", "==", uid));
        const snap = await getDocs(q);
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
        if (!cancelled) setOrders(list);
      } catch {
        if (!cancelled) setError("Could not load orders. Check your connection or Firestore rules.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadOrders();
    return () => {
      cancelled = true;
    };
  }, [uid]);

  const formatDate = (ts) => {
    if (!ts?.toDate) return "Just now";
    return ts.toDate().toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="container" style={{ padding: "34px 22px 60px" }}>
      <h1
        style={{
          fontFamily: "var(--font-serif)",
          color: "var(--gold)",
          fontSize: "1.8rem",
          marginBottom: 24,
        }}
      >
        My Orders
      </h1>

      {error && <div className="alert-box alert-err">{error}</div>}

      {loading ? (
        <p style={{ color: "var(--muted)", textAlign: "center", padding: "50px 0" }}>
          Loading your orders...
        </p>
      ) : orders.length === 0 ? (
        <div
          style={{
            background: "var(--card)",
            border: "1px solid var(--border)",
            borderRadius: 16,
            padding: "56px 24px",
            textAlign: "center",
          }}
        >
          <Package size={48} color="#dfc070" style={{ margin: "0 auto 12px" }} />
          <h3>No orders placed yet</h3>
          <p style={{ color: "var(--muted)", marginTop: 8, marginBottom: 20 }}>
            Start ordering your favorite dishes and curated essentials.
          </p>
          <Link to="/" className="btn btn-gold">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {orders.map((order) => {
            const st = STATUS_STYLES[order.status] || STATUS_STYLES.Placed;
            return (
              <div
                key={order.id}
                style={{
                  background: "var(--card)",
                  border: "1px solid var(--border)",
                  borderRadius: 16,
                  padding: 20,
                  boxShadow: "var(--shadow)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    flexWrap: "wrap",
                    gap: 10,
                    paddingBottom: 14,
                    borderBottom: "1px solid var(--border-subtle)",
                  }}
                >
                  <div>
                    <strong style={{ color: "var(--text)", fontSize: "0.98rem" }}>
                      Order #{order.id.slice(0, 8).toUpperCase()}
                    </strong>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        fontSize: "0.8rem",
                        color: "var(--muted)",
                        marginTop: 4,
                      }}
                    >
                      <Clock size={13} color="#dfc070" />
                      {formatDate(order.createdAt)} • {order.paymentMethod}
                    </div>
                  </div>

                  <span
                    style={{
                      padding: "5px 12px",
                      borderRadius: 999,
                      fontSize: "0.78rem",
                      fontWeight: 700,
                      background: st.bg,
                      color: st.color,
                      border: `1px solid ${st.border}`,
                    }}
                  >
                    {order.status || "Placed"}
                  </span>
                </div>

                <div style={{ padding: "14px 0" }}>
                  {(order.items || []).map((item, idx) => (
                    <div
                      key={`${order.id}-${idx}`}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "0.88rem",
                        marginBottom: 8,
                      }}
                    >
                      <span style={{ color: "var(--muted)" }}>
                        {item.name} × {item.qty}
                      </span>
                      <span>₹{item.price * item.qty}</span>
                    </div>
                  ))}
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 10,
                    paddingTop: 12,
                    borderTop: "1px solid var(--border-subtle)",
                  }}
                >
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      fontSize: "0.82rem",
                      color: "var(--muted)",
                    }}
                  >
                    <MapPin size={14} color="#dfc070" />
                    {order.address}
                  </span>

                  <strong style={{ color: "var(--gold-bright)", fontSize: "1.05rem" }}>
                    Total: ₹{order.total}
                  </strong>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}