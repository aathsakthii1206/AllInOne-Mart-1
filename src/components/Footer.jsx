import { Link } from "react-router-dom";
import { Gem } from "lucide-react";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <Link to="/" className="footer-brand">
          <Gem size={19} />
          <span>QUICKKART</span>
          <small>Dining & Curated Shopping</small>
        </Link>

        <nav className="footer-nav" aria-label="Footer navigation">
          <Link to="/">Home</Link>
          <Link to="/products">Shopping</Link>
          <Link to="/food">Dining</Link>
          <Link to="/orders">Orders</Link>
          <Link to="/profile">Profile</Link>
        </nav>

        <div className="footer-copy">
          © {new Date().getFullYear()} QuickKart. All rights reserved.
        </div>
      </div>
    </footer>
  );
}