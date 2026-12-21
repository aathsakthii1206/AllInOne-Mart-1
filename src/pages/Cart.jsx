import { Link, useNavigate } from "react-router-dom";
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight } from "lucide-react";
import { useCart } from "../context/CartContext";

export default function Cart() {
  const { cart, updateQty, removeFromCart, cartTotal } = useCart();
  const navigate = useNavigate();

  const deliveryFee = cart.length > 0 ? 40 : 0;
  const gst = Math.round(cartTotal * 0.05);
  const grandTotal = cartTotal + deliveryFee + gst;

  if (cart.length === 0) {
    return (
      <div className="container empty-state">
        <ShoppingBag size={56} className="empty-state-icon" />
        <h2>Your QuickKart Cart is Empty</h2>
        <p>
          Add products or delicious food to get started.
        </p>
        <div className="empty-state-actions">
          <Link to="/products" className="btn btn-primary">Shop Products</Link>
          <Link to="/food" className="btn btn-food">Order Food</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container page-shell">
      <header className="page-heading">
        <p className="eyebrow">Your QuickKart basket</p>
        <h1>Your Combined Cart</h1>
      </header>

      <div className="cart-layout">
        <div className="cart-items">
          {cart.map((item) => (
            <article key={item.id} className="cart-item">
              <img
                src={item.image}
                alt={item.name}
                className="cart-item-image"
              />
              <div className="cart-item-info">
                <span className={`item-type-tag ${item.type === "food" ? "food" : "product"}`}>
                  {item.type === "food" ? "FOOD" : "PRODUCT"}
                </span>
                <div className="cart-item-name">{item.name}</div>
                <div className="cart-item-price">
                  ₹{item.price} each
                </div>
              </div>

              <div className="quantity-controls">
                <button
                  type="button"
                  onClick={() => updateQty(item.id, -1)}
                  className="quantity-button"
                  aria-label={`Decrease ${item.name} quantity`}
                >
                  <Minus size={14} />
                </button>
                <span className="quantity-value">
                  {item.qty}
                </span>
                <button
                  type="button"
                  onClick={() => updateQty(item.id, 1)}
                  className="quantity-button"
                  aria-label={`Increase ${item.name} quantity`}
                >
                  <Plus size={14} />
                </button>
              </div>

              <button
                type="button"
                onClick={() => removeFromCart(item.id)}
                className="remove-item-button"
                title="Remove"
                aria-label={`Remove ${item.name} from cart`}
              >
                <Trash2 size={18} />
              </button>
            </article>
          ))}
        </div>

        <aside className="surface-panel order-summary">
          <h2>Order Summary</h2>
          <div className="summary-row">
            <span style={{ color: "var(--muted)" }}>Item Total</span>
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
            <span>Grand Total</span>
            <span>₹{grandTotal}</span>
          </div>

          <button
            type="button"
            onClick={() => navigate("/checkout")}
            className="btn btn-primary"
          >
            Proceed to Checkout <ArrowRight size={18} />
          </button>
        </aside>
      </div>
    </div>
  );
}