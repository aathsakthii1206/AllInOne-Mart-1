import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Gem, Eye, EyeOff, ArrowLeft } from "lucide-react";
import { useAuth } from "../context/AuthContext";

function mapFirebaseError(err) {
  const code = err?.code || "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Incorrect email or password. Please try again.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/operation-not-allowed":
    case "auth/configuration-not-found":
      return "Enable Email/Password Sign-in in Firebase Console (quick-kart-eb6ab -> Authentication).";
    case "auth/unauthorized-domain":
      return "This domain is not authorized inside Firebase Authentication settings.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a few minutes and try again.";
    case "auth/network-request-failed":
      return "Network error. Check your internet connection and retry.";
    case "permission-denied":
      return "Firestore permission denied. Publish updated firestore.rules in quick-kart-eb6ab.";
    default:
      return err?.code || err?.message || "Sign in failed. Please try again.";
  }
}

export default function Login() {
  const { currentUser, isAdmin, loading, login, resetPassword } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [resetMode, setResetMode] = useState(false);

  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!loading && !submitting && currentUser) {
    return <Navigate to={isAdmin ? "/admin" : "/"} replace />;
  }

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return setError("Please enter a valid email address.");
    }
    if (password.length < 6) {
      return setError("Password must be at least 6 characters.");
    }

    setSubmitting(true);
    try {
      const { role } = await login(email, password);
      navigate(role === "admin" ? "/admin" : "/", { replace: true });
    } catch (err) {
      console.error("Login error:", err);
      setError(mapFirebaseError(err));
      setSubmitting(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return setError("Enter your registered email address first.");
    }

    setSubmitting(true);
    try {
      await resetPassword(email);
      setInfo("Password reset link sent to your email.");
    } catch (err) {
      console.error("Reset password error:", err);
      setError(mapFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrap auth-wrap-full">
      <div className="auth-card">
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

        <h1 className="auth-title">
          {resetMode ? "Reset Password" : "Welcome Back"}
        </h1>
        <p className="auth-sub">
          {resetMode
            ? "Enter your account email to receive a reset link"
            : "Sign in to access dining, tech & order tracking"}
        </p>

        {error && <div className="alert-box alert-err">{error}</div>}
        {info && <div className="alert-box alert-ok">{info}</div>}

        {resetMode ? (
          <form onSubmit={handleReset} noValidate>
            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="btn btn-gold"
              style={{ width: "100%", padding: 12, marginBottom: 14 }}
              disabled={submitting}
            >
              {submitting ? "Sending Link..." : "Send Reset Link"}
            </button>

            <button
              type="button"
              className="btn btn-outline-gold"
              style={{ width: "100%", padding: 10 }}
              onClick={() => {
                setResetMode(false);
                setError("");
                setInfo("");
              }}
            >
              <ArrowLeft size={15} /> Back to Sign In
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} noValidate>
            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>

            <div className="form-group">
              <label>Password</label>
              <div className="password-field">
                <input
                  type={showPass ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? "Hide password" : "Show password"}
                >
                  {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <div style={{ textAlign: "right", marginBottom: 16 }}>
              <button
                type="button"
                onClick={() => {
                  setResetMode(true);
                  setError("");
                  setInfo("");
                }}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--gold)",
                  fontSize: "0.8rem",
                  cursor: "pointer",
                  fontFamily: "inherit",
                }}
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              className="btn btn-gold"
              style={{ width: "100%", padding: 12 }}
              disabled={submitting}
            >
              {submitting ? "Signing In..." : "Sign In"}
            </button>

            <p
              style={{
                textAlign: "center",
                fontSize: "0.84rem",
                color: "var(--muted)",
                marginTop: 18,
              }}
            >
              New to QuickKart?{" "}
              <Link to="/register" style={{ color: "var(--gold)", fontWeight: 600 }}>
                Create an account
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}