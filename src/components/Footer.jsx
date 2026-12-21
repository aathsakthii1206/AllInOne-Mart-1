import { Link } from "react-router-dom";
import { Gem, MapPin, Mail, Phone } from "lucide-react";

export default function Footer() {
  return (
    <footer style={{ marginTop: "auto", padding: "36px 0 22px" }}>
      <div
        className="container"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 28,
          paddingBottom: 24,
          borderBottom: "1px solid var(--border-subtle)",
        }}
      >
        <div>
          <Link to="/" className="logo" style={{ marginBottom: 12 }}>
            <span className="logo-icon">
              <Gem size={18} />
            </span>
            <span className="logo-text-group">
              <span className="logo-brand">QUICKKART</span>
              <span className="logo-sub">Superapp</span>
            </span>
          </Link>
          <p style={{ fontSize: "0.85rem", lineHeight: 1.6, maxWidth: 280 }}>
            Fine dining delivery and curated lifestyle shopping crafted together in one seamless experience.
          </p>
        </div>

        <div>
          <h4 style={{ color: "var(--gold)", marginBottom: 12, fontSize: "0.9rem" }}>
            Explore
          </h4>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: "0.85rem" }}>
            <Link to="/">Home</Link>
            <Link to="/food">Gourmet Dining</Link>
            <Link to="/products">Online Shopping</Link>
            <Link to="/cart">My Cart</Link>
            <Link to="/orders">My Orders</Link>
            <Link to="/profile">Profile</Link>
          </div>
        </div>

        <div>
          <h4 style={{ color: "var(--gold)", marginBottom: 12, fontSize: "0.9rem" }}>
            Contact & Delivery
          </h4>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: "0.85rem" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <MapPin size={15} color="#dfc070" />  Dharmapuri, Tamil Nadu 635303
            </span>
            <a
              href="tel:+919488757560"
              style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
            >
              <Phone size={15} color="#dfc070" /> +91 9488757560
            </a>
            <a
              href="mailto:aathisakthi1206@gmail.com"
              style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
            >
              <Mail size={15} color="#dfc070" /> aathisakthi1206@gmail.com
            </a>
          </div>
        </div>
      </div>

      <div
        className="container"
        style={{
          paddingTop: 18,
          display: "flex",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 10,
          fontSize: "0.8rem",
        }}
      >
        <span>© {new Date().getFullYear()} QuickKart Superapp. All rights reserved.</span>
        <span style={{ color: "var(--gold)" }}>Obsidian & Gold Edition</span>
      </div>
    </footer>
  );
}