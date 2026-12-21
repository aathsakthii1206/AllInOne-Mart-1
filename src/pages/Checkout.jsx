import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { CheckCircle2, Wallet, Smartphone } from "lucide-react";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

function CheckoutForm({ currentUser, userProfile, cart, cartTotal, clearCart, onOrderSuccess }) {
  const [name, setName] = useState(userProfile?.name || "");
  const [phone, setPhone] = useState(userProfile?.phone || "");
  const [address, setAddress] = useState(userProfile?.address || "");
  const [paymentMethod, setPaymentMethod] = useState("Cash on Delivery");
  const [upiId, setUpiId] = useState("");
  const [error, setError] = useState("");
  const [placing, setPlacing] = useState(false);

  const deliveryFee = cart.length > 0 ? 40 : 0;
  const gst = Math.round(cartTotal * 0.05);
  const grandTotal = cartTotal + deliveryFee + gst;

  const handleConfirmOrder = async (e) => {
    e.preventDefault();
    setError("");

    if (name.trim().length < 2) return setError("Please enter your full name.");
    if (!/^\d{10}$/.test(phone.trim())) return setError("Enter a valid 10-digit phone number.");
    if (address.trim().length < 8) return setError("Please enter a complete delivery address.");
    if (paymentMethod === "Demo UPI" && !/^[\w.-]+@[\w.-]+$/.test(upiId.trim())) {
      return setError("Enter a valid demo UPI ID (e.g., name@upi).");
    }

    setPlacing(true);
    try {
      const orderData = {
        userId: currentUser.uid,
        customerName: name.trim(),
        customerEmail: currentUser.email,
        phone: phone.trim(),
        address: address.trim(),
        items: cart.map((i) => ({
          id: i.id,
          name: i.name,
          type: i.type || "product",
          price: i.price,
          qty: i.qty,
          image: i.image,
        })),
        subtotal: cartTotal,
        deliveryFee,
        gst,
        total: grandTotal,
        paymentMethod,
        upiId: paymentMethod === "Demo UPI" ? upiId.trim() : "",
        status: "Placed",
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, "orders"), orderData);
      clearCart();
      onOrderSuccess(docRef.id, paymentMethod);
    } catch {
      setError("Could not place order. Check your connection or Firestore Security Rules.");
    } finally {
      setPlacing(false);
    }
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
        Checkout
      </h1>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))",
          gap: 24,
          alignItems: "start",
        }}
      >
        <form
          onSubmit={handleConfirmOrder}
          noValidate
          style={{
            background: "var(--card)",
            border: "1px solid var(--border)",
            borderRadius: 16,
            padding: 24,
            boxShadow: "var(--shadow)",
          }}
        >
          <h2 style={{ color: "var(--text)", fontSize: "1.1rem", marginBottom: 16 }}>
            Delivery Details
          </h2>
          {error && <div className="alert-box alert-err">{error}</div>}

          <div className="form-group">
            <label>Full Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </div>

          <div className="form-group">
            <label>Phone Number (10 digits)</label>
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required />
          </div>

          <div className="form-group">
            <label>Delivery Address</label>
            <textarea rows="3" value={address} onChange={(e) => setAddress(e.target.value)} required />
          </div>

          <h2 style={{ color: "var(--text)", fontSize: "1.1rem", margin: "22px 0 12px" }}>
            Payment Method
          </h2>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
            <button
              type="button"
              onClick={() => setPaymentMethod("Cash on Delivery")}
              className={paymentMethod === "Cash on Delivery" ? "btn btn-gold" : "btn btn-outline-gold"}
              style={{ flex: 1 }}
            >
              <Wallet size={17} /> Cash on Delivery
            </button>

            <button
              type="button"
              onClick={() => setPaymentMethod("Demo UPI")}
              className={paymentMethod === "Demo UPI" ? "btn btn-gold" : "btn btn-outline-gold"}
              style={{ flex: 1 }}
            >
              <Smartphone size={17} /> Demo UPI
            </button>
          </div>

          {paymentMethod === "Demo UPI" && (
            <div className="form-group">
              <label>Enter Demo UPI ID (no real money charged)</label>
              <input
                placeholder="example@upi"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
              />
            </div>
          )}

          <button
            type="submit"
            className="btn btn-gold"
            style={{ width: "100%", padding: 12, fontSize: "0.96rem", marginTop: 8 }}
            disabled={placing}
          >
            {placing ? "Placing Order..." : `Confirm Order • ₹${grandTotal}`}
          </button>
        </form>

        <div
          style={{
            background: "var(--card)",
            border: "1px solid var(--border)",
            borderRadius: 16,
            padding: 24,
            boxShadow: "var(--shadow)",
          }}
        >
          <h2 style={{ color: "var(--gold)", fontFamily: "var(--font-serif)", fontSize: "1.15rem", marginBottom: 16 }}>
            Items ({cart.length})
          </h2>
          {cart.map((item) => (
            <div
              key={item.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 10,
                marginBottom: 10,
                fontSize: "0.9rem",
              }}
            >
              <span style={{ color: "var(--muted)" }}>
                {item.name} × {item.qty}
              </span>
              <strong>₹{item.price * item.qty}</strong>
            </div>
          ))}
          <hr style={{ border: "none", borderTop: "1px solid var(--border-subtle)", margin: "14px 0" }} />
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, fontSize: "0.9rem" }}>
            <span style={{ color: "var(--muted)" }}>Subtotal</span>
            <span>₹{cartTotal}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, fontSize: "0.9rem" }}>
            <span style={{ color: "var(--muted)" }}>Delivery Fee</span>
            <span>₹{deliveryFee}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12, fontSize: "0.9rem" }}>
            <span style={{ color: "var(--muted)" }}>GST (5%)</span>
            <span>₹{gst}</span>
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontWeight: 800,
              fontSize: "1.15rem",
              color: "var(--gold-bright)",
            }}
          >
            <span>Total Payable</span>
            <span>₹{grandTotal}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Checkout() {
  const { currentUser, userProfile } = useAuth();
  const { cart, cartTotal, clearCart } = useCart();
  const navigate = useNavigate();

  const [orderInfo, setOrderInfo] = useState(null);

  if (orderInfo) {
    return (
      <div className="container" style={{ padding: "80px 22px", textAlign: "center" }}>
        <div
          style={{
            maxWidth: 460,
            margin: "0 auto",
            background: "var(--card)",
            border: "1px solid var(--border)",
            borderRadius: 18,
            padding: "44px 28px",
            boxShadow: "var(--shadow)",
          }}
        >
          <CheckCircle2 size={60} color="#4ade80" style={{ margin: "0 auto 14px" }} />
          <h1 style={{ fontFamily: "var(--font-serif)", color: "var(--gold)", marginBottom: 8 }}>
            Order Confirmed
          </h1>
          <p style={{ color: "var(--muted)", margin: "10px 0 6px" }}>
            Order ID: <strong style={{ color: "var(--text)" }}>#{orderInfo.id.slice(0, 8).toUpperCase()}</strong>
          </p>
          <p style={{ color: "var(--muted)", marginBottom: 24 }}>
            Payment Mode: <strong style={{ color: "var(--text)" }}>{orderInfo.paymentMethod}</strong>
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <Link to="/orders" className="btn btn-gold">Track My Orders</Link>
            <Link to="/" className="btn btn-outline-gold">Back to Home</Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="container" style={{ padding: "80px 22px", textAlign: "center" }}>
        <h2 style={{ color: "var(--text)" }}>No items to checkout</h2>
        <p style={{ color: "var(--muted)", margin: "10px 0 20px" }}>
          Add items to your cart first.
        </p>
        <button onClick={() => navigate("/")} className="btn btn-gold">
          Browse Items
        </button>
      </div>
    );
  }

  return (
    <CheckoutForm
      key={userProfile?.uid || currentUser?.uid || "checkout"}
      currentUser={currentUser}
      userProfile={userProfile}
      cart={cart}
      cartTotal={cartTotal}
      clearCart={clearCart}
      onOrderSuccess={(id, paymentMethod) => setOrderInfo({ id, paymentMethod })}
    />
  );
}