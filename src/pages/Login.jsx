import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function getErrorMessage(error) {
  const code = error?.code;
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Invalid email or password. Please try again.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/email-already-in-use":
      return "This email is already registered. Please login instead.";
    case "auth/weak-password":
      return "Password is too weak. Use at least 6 characters.";
    case "auth/operation-not-allowed":
    case "auth/configuration-not-found":
      return "Enable Email/Password sign-in in Firebase Authentication for quick-kart-eb6ab.";
    case "auth/unauthorized-domain":
      return "Add this site to Firebase Authentication's authorized domains.";
    case "auth/too-many-requests":
      return "Too many failed attempts. Please wait a few minutes.";
    case "auth/network-request-failed":
      return "Network error. Check your internet connection and try again.";
    case "permission-denied":
      return "Firestore blocked this request. Check that the Firestore Security Rules are published.";
    default:
      return `Login failed: ${code || error?.message || "Unknown error"}`;
  }
}

export default function Login() {
  const { login, resetPassword } = useAuth();
  const navigate = useNavigate();

  const [isResetMode, setIsResetMode] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isValidEmail = (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!isValidEmail(email.trim())) {
      return setError("Please enter a valid email address.");
    }
    if (password.length < 6) {
      return setError("Password must be at least 6 characters.");
    }

    setSubmitting(true);
    try {
      const { role } = await login(email.trim(), password);
      navigate(role === "admin" ? "/admin" : "/");
    } catch (err) {
      console.error("Login error:", err);
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!isValidEmail(email.trim())) {
      return setError("Please enter your registered email address.");
    }

    setSubmitting(true);
    try {
      await resetPassword(email.trim());
      setSuccess("Password reset link sent! Check your inbox or spam folder.");
    } catch (err) {
      console.error("Password reset error:", err);
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <h1 className="auth-title">
          {isResetMode ? "Reset Password" : "Welcome Back"}
        </h1>
        <p className="auth-sub">
          {isResetMode
            ? "Enter your email to get a password reset link"
            : "Login to continue ordering food & shopping"}
        </p>

        {error && <div className="alert-box alert-err">{error}</div>}
        {success && <div className="alert-box alert-ok">{success}</div>}

        {!isResetMode ? (
          <form onSubmit={handleLogin} noValidate>
            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Password</label>
              <div className="pass-box">
                <input
                  type={showPass ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="pass-toggle"
                  onClick={() => setShowPass(!showPass)}
                >
                  {showPass ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <div style={{ textAlign: "right", marginBottom: 16 }}>
              <button
                type="button"
                className="text-link-btn"
                onClick={() => {
                  setIsResetMode(true);
                  setError("");
                  setSuccess("");
                }}
              >
                Forgot Password?
              </button>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: "100%" }}
              disabled={submitting}
            >
              {submitting ? "Signing in..." : "Login"}
            </button>

            <p className="auth-switch">
              New here? <Link to="/register">Create an account</Link>
            </p>
          </form>
        ) : (
          <form onSubmit={handleReset} noValidate>
            <div className="form-group">
              <label>Registered Email</label>
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: "100%", marginBottom: 10 }}
              disabled={submitting}
            >
              {submitting ? "Sending..." : "Send Reset Link"}
            </button>

            <button
              type="button"
              className="btn btn-outline-gold"
              style={{ width: "100%" }}
              onClick={() => {
                setIsResetMode(false);
                setError("");
                setSuccess("");
              }}
            >
              Back to Login
            </button>
          </form>
        )}
      </div>
    </div>
  );
}