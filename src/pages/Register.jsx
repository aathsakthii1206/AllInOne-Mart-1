import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Gem, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";

function mapRegisterError(err) {
  const code = err?.code || "";
  switch (code) {
    case "auth/email-already-in-use":
      return "An account with this email already exists. Please sign in instead.";
    case "auth/weak-password":
      return "Password is too weak. Use at least 6 characters.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/operation-not-allowed":
    case "auth/configuration-not-found":
      return "Enable Email/Password Sign-in in Firebase Console (quick-kart-eb6ab -> Authentication).";
    case "auth/unauthorized-domain":
      return "This domain is not authorized inside Firebase Authentication settings.";
    case "auth/network-request-failed":
      return "Network error. Check your internet connection and retry.";
    case "permission-denied":
      return "Firestore permission denied. Publish updated firestore.rules in quick-kart-eb6ab.";
    default:
      return err?.code || err?.message || "Registration failed. Please try again.";
  }
}

export default function Register() {
  const { currentUser, isAdmin, loading, register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!loading && !submitting && currentUser) {
    return <Navigate to={isAdmin ? "/admin" : "/"} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (name.trim().length < 2) return setError("Enter your full name (min 2 characters).");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return setError("Please enter a valid email address.");
    }
    if (!/^\d{10}$/.test(phone.trim())) {
      return setError("Enter a valid 10-digit phone number.");
    }
    if (address.trim().length < 8) {
      return setError("Please enter a complete delivery address.");
    }
    if (password.length < 6) {
      return setError("Password must be at least 6 characters.");
    }
    if (password !== confirmPassword) {
      return setError("Passwords do not match.");
    }

    setSubmitting(true);
    try {
      await register({ name, email, phone, address, password });
      navigate("/", { replace: true });
    } catch (err) {
      console.error("Register error:", err);
      setError(mapRegisterError(err));
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrap auth-wrap-full">
      <div className="auth-card" style={{ maxWidth: 480 }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 14 }}>
          <div className="logo">
            <span className="logo-icon">
              <Gem size={20} />
            </span>
            <span className="logo-text-group">
              <span className="logo-brand">QUICKKART</span>
              <span className="logo-sub">Superapp</span>
            </span>
          </div>
        </div>

        <h1 className="auth-title">Create Account</h1>
        <p className="auth-sub">Join QuickKart for gourmet dining & curated shopping</p>

        {error && <div className="alert-box alert-err">{error}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label>Full Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
            />
          </div>

          <div className="form-group">
            <label>Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <div className="form-group">
            <label>Phone Number (10 digits)</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9876543210"
            />
          </div>

          <div className="form-group">
            <label>Delivery Address</label>
            <textarea
              rows="2"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street, area, city, pincode"
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div className="form-group">
              <label>Password</label>
              <div className="password-field">
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 chars"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label="Toggle password visibility"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label>Confirm Password</label>
              <input
                type={showPass ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-gold"
            style={{ width: "100%", padding: 12, marginTop: 6 }}
            disabled={submitting}
          >
            {submitting ? "Creating Account..." : "Create Account"}
          </button>

          <p
            style={{
              textAlign: "center",
              fontSize: "0.84rem",
              color: "var(--muted)",
              marginTop: 18,
            }}
          >
            Already have an account?{" "}
            <Link to="/login" style={{ color: "var(--gold)", fontWeight: 600 }}>
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}