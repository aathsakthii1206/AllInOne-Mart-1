import { Link, useNavigate } from "react-router-dom";
import { Plus, Minus, Trash2, ShoppingCart, ArrowRight } from "lucide-react";
import { useCart } from "../context/CartContext";

export default function Cart() {
  const { cart, updateQty, removeFromCart, clearCart, cartTotal } = useCart();
  const navigate = useNavigate();

  const deliveryFee = cart.length > 0 ? 40 : 0;
  const gst = Math.round(cartTotal * 0.05);
  const grandTotal = cartTotal + deliveryFee + gst;

  if (cart.length === 0) {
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
          <ShoppingCart size={52} color="#dfc070" style={{ margin: "0 auto 14px" }} />
          <h1
            style={{
              fontFamily: "var(--font-serif)",
              color: "var(--gold)",
              fontSize: "1.5rem",
              marginBottom: 8,
            }}
          >
            Your Cart Is Empty
          </h1>
          <p style={{ color: "var(--muted)", marginBottom: 24, fontSize: "0.9rem" }}>
            Combine gourmet dining and curated tech inside a single order.
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <Link to="/food" className="btn btn-gold">
              Browse Dining
            </Link>
            <Link to="/products" className="btn btn-outline-gold">
              Explore Tech
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: "34px 22px 60px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
          marginBottom: 24,
        }}
      >
        <h1
          style={{
            fontFamily: "var(--font-serif)",
            color: "var(--gold)",
            fontSize: "1.8rem",
          }}
        >
          Your Cart ({cart.length})
        </h1>
        <button
          type="button"
          onClick={clearCart}
          className="btn btn-outline-gold"
          style={{ padding: "7px 14px", fontSize: "0.8rem" }}
        >
          Clear Cart
        </button>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: 24,
          alignItems: "start",
        }}
      >
        {/* Cart Items */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {cart.map((item) => (
            <div
              key={item.id}
              style={{
                display: "flex",
                gap: 14,
                background: "var(--card)",
                border: "1px solid var(--border-subtle)",
                borderRadius: 14,
                padding: 14,
                alignItems: "center",
              }}
            >
              <img
                src={item.image}
                alt={item.name}
                style={{
                  width: 84,
                  height: 84,
                  borderRadius: 10,
                  objectFit: "cover",
                  flexShrink: 0,
                  background: "#0d0d10",
                }}
              />

              <div style={{ flex: 1, minWidth: 0 }}>
                <span className="lux-pill-tag" style={{ marginBottom: 6, display: "inline-block" }}>
                  {(item.type || "product").toUpperCase()}
                </span>
                <h3 style={{ fontSize: "0.96rem", color: "var(--text)", marginBottom: 4 }}>
                  {item.name}
                </h3>
                <p style={{ fontSize: "0.86rem", color: "var(--gold)", fontWeight: 700 }}>
                  ₹{item.price} × {item.qty} = ₹{item.price * item.qty}
                </p>

                <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10 }}>
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      border: "1px solid var(--border)",
                      borderRadius: 999,
                      background: "#0f0e12",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, -1)}
                      aria-label="Decrease quantity"
                      style={{
                        background: "none",
                        border: "none",
                        color: "var(--text)",
                        padding: "5px 10px",
                        cursor: "pointer",
                      }}
                    >
                      <Minus size={14} />
                    </button>
                    <span style={{ minWidth: 22, textAlign: "center", fontWeight: 700, fontSize: "0.86rem" }}>
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, 1)}
                      aria-label="Increase quantity"
                      style={{
                        background: "none",
                        border: "none",
                        color: "var(--gold)",
                        padding: "5px 10px",
                        cursor: "pointer",
                      }}
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.id)}
                    aria-label="Remove item"
                    style={{
                      background: "rgba(248, 113, 113, 0.12)",
                      border: "1px solid rgba(248, 113, 113, 0.3)",
                      color: "var(--danger)",
                      borderRadius: 8,
                      padding: "6px 8px",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary Card */}
        <div
          style={{
            background: "var(--card)",
            border: "1px solid var(--border)",
            borderRadius: 16,
            padding: 24,
            boxShadow: "var(--shadow)",
          }}
        >
          <h2 style={{ fontFamily: "var(--font-serif)", color: "var(--gold)", marginBottom: 18, fontSize: "1.2rem" }}>
            Order Summary
          </h2>

          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10, fontSize: "0.9rem" }}>
            <span style={{ color: "var(--muted)" }}>Subtotal</span>
            <span>₹{cartTotal}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10, fontSize: "0.9rem" }}>
            <span style={{ color: "var(--muted)" }}>Delivery Fee</span>
            <span>₹{deliveryFee}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14, fontSize: "0.9rem" }}>
            <span style={{ color: "var(--muted)" }}>GST (5%)</span>
            <span>₹{gst}</span>
          </div>

          <hr style={{ border: "none", borderTop: "1px solid var(--border-subtle)", margin: "14px 0" }} />

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontWeight: 800,
              fontSize: "1.18rem",
              marginBottom: 20,
              color: "var(--gold-bright)",
            }}
          >
            <span>Grand Total</span>
            <span>₹{grandTotal}</span>
          </div>

          <button
            type="button"
            className="btn btn-gold"
            style={{ width: "100%", padding: "12px 18px", fontSize: "0.94rem" }}
            onClick={() => navigate("/checkout")}
          >
            Proceed to Checkout <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}