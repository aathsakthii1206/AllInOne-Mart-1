import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { collection, query, where, getDocs } from "firebase/firestore";
import { Package } from "lucide-react";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";

export default function Orders() {
  const { currentUser } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const q = query(
          collection(db, "orders"),
          where("userId", "==", currentUser.uid)
        );
        const snap = await getDocs(q);
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        // Sort newest first in JS (avoids needing a Firestore composite index)
        list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
        setOrders(list);
      } catch (err) {
        console.error("Failed to fetch orders:", err);
        setError(`Could not load orders (${err.code || err.message || "unknown error"}).`);
      } finally {
        setLoading(false);
      }
    };
    if (currentUser) fetchOrders();
  }, [currentUser]);

  if (loading) {
    return <div className="container page-shell loading-state">Loading your orders...</div>;
  }

  if (orders.length === 0) {
    return (
      <div className="container empty-state">
        {error ? <div className="alert-box alert-err" role="alert">{error}</div> : null}
        <Package size={56} className="empty-state-icon" />
        <h2>{error ? "Orders Unavailable" : "No Orders Yet"}</h2>
        <p>
          {error
            ? "Please check your connection and Firestore permissions."
            : "Place your first food or product order to see it here."}
        </p>
        {!error && <Link to="/" className="btn btn-primary">Start Shopping</Link>}
      </div>
    );
  }

  return (
    <div className="container page-shell">
      <header className="page-heading">
        <p className="eyebrow">Your QuickKart history</p>
        <h1>My Orders</h1>
      </header>
      {error && <div className="alert-box alert-err" role="alert">{error}</div>}
      <div className="orders-list">
        {orders.map((order) => {
          const statusClass = (order.status || "Placed").toLowerCase().replace(/\s+/g, "-");
          const dateStr = order.createdAt?.toDate
            ? order.createdAt.toDate().toLocaleString("en-IN")
            : "Just now";

          return (
            <article key={order.id} className="surface-panel order-card">
              <div className="order-card-head">
                <div>
                  <strong>Order #{order.id.slice(0, 8).toUpperCase()}</strong>
                  <div className="order-date">{dateStr}</div>
                </div>
                <span className={`status-badge status-${statusClass}`}>
                  {order.status || "Placed"}
                </span>
              </div>

              <div className="order-items">
                {order.items?.map((item, index) => (
                  <div
                    key={`${item.id || item.name}-${index}`}
                    className="order-item-row"
                  >
                    <span>{item.name} × {item.qty}</span>
                    <span>₹{item.price * item.qty}</span>
                  </div>
                ))}
              </div>

              <div className="order-card-foot">
                <span className="order-details">
                  Payment: <strong>{order.paymentMethod}</strong>
                  <span>{order.address}</span>
                </span>
                <strong className="order-total">Total: ₹{order.total}</strong>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}