import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  MapPin,
  Search,
  ShoppingCart,
  User,
  Gem,
  LogOut,
  Package,
  ShieldCheck,
} from "lucide-react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { cartCount, cartTotal } = useCart();
  const { currentUser, userProfile, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [searchText, setSearchText] = useState("");

  const categories = [
    { label: "Home", to: "/" },
    { label: "Gourmet Dining", to: "/food" },
    { label: "Online Shopping", to: "/products" },
    { label: "Flagship Tech", to: "/products?q=Phone" },
    { label: "My Orders", to: "/orders" },
  ];

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchText.trim()) return;
    navigate(`/products?q=${encodeURIComponent(searchText.trim())}`);
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const firstName = userProfile?.name?.split(" ")[0] || "Account";

  return (
    <header className="navbar">
      <div className="container nav-top">
        <Link to="/" className="logo">
          <span className="logo-icon">
            <Gem size={19} />
          </span>
          <span className="logo-text-group">
            <span className="logo-brand">QUICKKART</span>
            <span className="logo-sub">Superapp</span>
          </span>
        </Link>

        <div className="deliver-box">
          <MapPin size={15} color="#dfc070" />
          <div>
            <small>Deliver to:</small>
            <strong>Erode, 638001 ▾</strong>
          </div>
        </div>

        <form className="search-bar" onSubmit={handleSearch}>
          <input
            type="text"
            placeholder="Search gourmet dining, tech, watches & essentials..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
          <button type="submit" className="search-btn" aria-label="Search">
            <Search size={16} />
          </button>
        </form>

        <div className="nav-actions">
          {currentUser ? (
            <>
              <Link to="/orders" className="nav-act-item">
                <Package size={15} /> <span>Orders</span>
              </Link>
              <Link to="/profile" className="nav-act-item">
                <User size={15} /> <span>{firstName}</span>
              </Link>
              {isAdmin && (
                <Link to="/admin" className="nav-act-item nav-act-admin">
                  <ShieldCheck size={15} /> <span>Admin</span>
                </Link>
              )}
              <button onClick={handleLogout} className="nav-act-item nav-act-logout">
                <LogOut size={15} /> <span>Logout</span>
              </button>
            </>
          ) : (
            <Link to="/login" className="btn btn-gold" style={{ padding: "7px 16px", fontSize: "0.82rem" }}>
              Login
            </Link>
          )}

          <Link to="/cart" className="nav-cart-link">
            <ShoppingCart size={16} />
            <span>
              Cart ({cartCount}){cartTotal > 0 ? ` • ₹${cartTotal}` : ""}
            </span>
          </Link>
        </div>
      </div>

      <nav className="cat-strip" aria-label="Categories">
        <div className="container cat-strip-inner">
          {categories.map((cat) => (
            <NavLink key={cat.label} to={cat.to} className="cat-strip-link">
              {cat.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </header>
  );
}