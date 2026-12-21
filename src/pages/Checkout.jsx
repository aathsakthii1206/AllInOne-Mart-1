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
    } catch (orderError) {
      console.error("Order placement error:", orderError);
      setError(
        orderError.code === "permission-denied"
          ? "Firestore blocked this order. Check the published Firestore Security Rules."
          : `Could not place order (${orderError.code || "unknown error"}). Check your connection and try again.`
      );
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="container page-shell">
      <header className="page-heading">
        <p className="eyebrow">One last step</p>
        <h1>Checkout</h1>
      </header>

      <div className="checkout-layout">
        <form
          onSubmit={handleConfirmOrder}
          noValidate
          className="surface-panel checkout-form"
        >
          <h2>Delivery Details</h2>
          {error && <div className="alert-box alert-err">{error}</div>}

          <div className="form-group">
            <label htmlFor="checkout-name">Full Name</label>
            <input id="checkout-name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>

          <div className="form-group">
            <label htmlFor="checkout-phone">Phone Number (10 digits)</label>
            <input id="checkout-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required />
          </div>

          <div className="form-group">
            <label htmlFor="checkout-address">Delivery Address</label>
            <textarea id="checkout-address" rows="3" value={address} onChange={(e) => setAddress(e.target.value)} required />
          </div>

          <h2 className="checkout-section-title">Payment Method</h2>
          <div className="payment-options">
            <button
              type="button"
              onClick={() => setPaymentMethod("Cash on Delivery")}
              className={`payment-option${paymentMethod === "Cash on Delivery" ? " selected" : ""}`}
            >
              <Wallet size={18} /> Cash on Delivery
            </button>

            <button
              type="button"
              onClick={() => setPaymentMethod("Demo UPI")}
              className={`payment-option${paymentMethod === "Demo UPI" ? " selected" : ""}`}
            >
              <Smartphone size={18} /> Demo UPI
            </button>
          </div>

          {paymentMethod === "Demo UPI" && (
            <div className="form-group">
              <label htmlFor="checkout-upi">Enter Demo UPI ID (no real money charged)</label>
              <input
                id="checkout-upi"
                placeholder="example@upi"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                required
              />
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            disabled={placing}
          >
            {placing ? "Placing Order..." : `Confirm Order • ₹${grandTotal}`}
          </button>
        </form>

        <aside className="surface-panel checkout-summary">
          <h2>Items ({cart.length})</h2>
          {cart.map((item) => (
            <div key={item.id} className="summary-row">
              <span>{item.name} × {item.qty}</span>
              <strong>₹{item.price * item.qty}</strong>
            </div>
          ))}
          <div className="summary-row">
            <span style={{ color: "var(--muted)" }}>Subtotal</span>
            <span>₹{cartTotal}</span>
          </div>
          <div className="summary-row">
            <span style={{ color: "var(--muted)" }}>Delivery Fee</span>
            <span>₹{deliveryFee}</span>
          </div>
          <div className="summary-row">
            <span style={{ color: "var(--muted)" }}>GST (5%)</span>
            <span>₹{gst}</span>
          </div>
          <div className="summary-total">
            <span>Total Payable</span>
            <span>₹{grandTotal}</span>
          </div>
        </aside>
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
      <div className="container empty-state order-confirmation">
        <CheckCircle2 size={64} className="success-icon" />
        <h1>Order Confirmed!</h1>
        <p>
          Order ID: <strong>#{orderInfo.id.slice(0, 8).toUpperCase()}</strong>
        </p>
        <p>
          Payment Mode: <strong>{orderInfo.paymentMethod}</strong>
        </p>
        <div className="empty-state-actions">
          <Link to="/orders" className="btn btn-primary">Track My Orders</Link>
          <Link to="/" className="btn btn-outline-gold">Back to Home</Link>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="container empty-state">
        <h2>No items to checkout</h2>
        <p>
          Add items to your cart first.
        </p>
        <button onClick={() => navigate("/")} className="btn btn-primary">
          Browse Items
        </button>
      </div>
    );
  }

  return (
    <CheckoutForm
      key={userProfile ? userProfile.uid || "loaded" : "empty"}
      currentUser={currentUser}
      userProfile={userProfile}
      cart={cart}
      cartTotal={cartTotal}
      clearCart={clearCart}
      onOrderSuccess={(id, paymentMethod) => setOrderInfo({ id, paymentMethod })}
    />
  );
}