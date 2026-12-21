import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Gem,
  MapPin,
  Search,
  Package,
  User,
  LogOut,
  ShoppingCart,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function Navbar() {
  const { currentUser, userProfile, isAdmin, logout } = useAuth();
  const { cartCount, cartTotal } = useCart();
  const location = useLocation();
  const navigate = useNavigate();

  const [queryText, setQueryText] = useState("");

  const firstName =
    userProfile?.name?.trim().split(/\s+/)[0] ||
    currentUser?.email?.split("@")[0] ||
    "Account";

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = queryText.trim();
    if (trimmed) {
      navigate(`/products?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate("/products");
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const isTechLink =
    location.pathname === "/products" && location.search.includes("q=Phone");

  return (
    <header className="site-header">
      <div className="container navbar">
        <Link to="/" className="logo">
          <span className="logo-icon">
            <Gem size={19} />
          </span>
          <span className="logo-text-group">
            <span className="logo-brand">QUICKKART</span>
            <span className="logo-sub">Superapp</span>
          </span>
        </Link>

        <Link to="/profile" className="loc-btn" title="Update delivery address">
          <MapPin size={16} color="#dfc070" />
          <span>
            <small>Deliver to:</small>
            <strong>Erode, 638001 ▾</strong>
          </span>
        </Link>

        <form className="search-bar" onSubmit={handleSearch}>
          <input
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search gourmet dining, tech, watches & essentials..."
          />
          <button type="submit" className="search-submit" aria-label="Search">
            <Search size={16} />
          </button>
        </form>

        <div className="nav-actions">
          <Link to="/orders" className="nav-link">
            <Package size={16} />
            <span>Orders</span>
          </Link>

          <Link to="/profile" className="nav-link">
            <User size={16} />
            <span>{firstName}</span>
          </Link>

          {isAdmin && (
            <Link to="/admin" className="nav-link nav-link-admin">
              <ShieldCheck size={16} />
              <span>Admin</span>
            </Link>
          )}

          <button type="button" className="nav-logout" onClick={handleLogout}>
            <LogOut size={16} />
            <span>Logout</span>
          </button>

          <Link to="/cart" className="cart-pill">
            <ShoppingCart size={16} />
            <span>
              Cart ({cartCount}){cartCount > 0 ? ` • ₹${cartTotal}` : ""}
            </span>
          </Link>
        </div>
      </div>

      <nav className="nav-strip" aria-label="Store categories">
        <div className="nav-strip-inner">
          <Link
            to="/"
            className={`strip-link${location.pathname === "/" ? " active" : ""}`}
          >
            Home
          </Link>
          <Link
            to="/food"
            className={`strip-link${location.pathname === "/food" ? " active" : ""}`}
          >
            Gourmet Dining
          </Link>
          <Link
            to="/products"
            className={`strip-link${
              location.pathname === "/products" && !isTechLink ? " active" : ""
            }`}
          >
            Online Shopping
          </Link>
          <Link
            to="/products?q=Phone"
            className={`strip-link${isTechLink ? " active" : ""}`}
          >
            Flagship Tech
          </Link>
          <Link
            to="/orders"
            className={`strip-link${location.pathname === "/orders" ? " active" : ""}`}
          >
            My Orders
          </Link>
          {isAdmin && (
            <Link
              to="/admin"
              className={`strip-link${location.pathname === "/admin" ? " active" : ""}`}
              style={{ color: "var(--gold-bright)" }}
            >
              Admin Dashboard
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}