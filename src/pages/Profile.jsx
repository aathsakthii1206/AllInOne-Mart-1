import { useState } from "react";
import { Link } from "react-router-dom";
import { User, ShieldCheck } from "lucide-react";
import { doc, setDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";

function ProfileForm({ currentUser, userProfile, isAdmin, refreshProfile }) {
  const [name, setName] = useState(userProfile?.name || "");
  const [phone, setPhone] = useState(userProfile?.phone || "");
  const [address, setAddress] = useState(userProfile?.address || "");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (name.trim().length < 2) return setError("Name must be at least 2 characters.");
    if (!/^\d{10}$/.test(phone.trim())) return setError("Enter a valid 10-digit phone number.");
    if (address.trim().length < 8) return setError("Please enter a complete delivery address.");

    setSaving(true);
    try {
      const ref = doc(db, "users", currentUser.uid);
      if (userProfile) {
        await updateDoc(ref, {
          name: name.trim(),
          phone: phone.trim(),
          address: address.trim(),
        });
      } else {
        await setDoc(ref, {
          uid: currentUser.uid,
          email: currentUser.email,
          name: name.trim(),
          phone: phone.trim(),
          address: address.trim(),
          role: "customer",
          createdAt: serverTimestamp(),
        });
      }
      await refreshProfile();
      setSuccess("Profile updated successfully.");
    } catch {
      setError("Could not update profile. Check your connection or Firestore rules.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-card" style={{ maxWidth: 500 }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: "50%",
              background: "var(--gold-soft)",
              border: "1px solid var(--border-hover)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--gold)",
            }}
          >
            <User size={26} />
          </div>
        </div>

        <h1 className="auth-title">MY PROFILE</h1>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            marginBottom: 18,
            fontSize: "0.84rem",
            color: "var(--muted)",
          }}
        >
          <span>Account Role:</span>
          <span
            className="lux-pill-tag"
            style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 10px" }}
          >
            <ShieldCheck size={12} />
            {(userProfile?.role || "customer").toUpperCase()}
          </span>
        </div>

        {isAdmin && (
          <div style={{ textAlign: "center", marginBottom: 18 }}>
            <Link to="/admin" className="btn btn-outline-gold" style={{ padding: "8px 18px" }}>
              <ShieldCheck size={16} /> Open Admin Dashboard
            </Link>
          </div>
        )}

        {error && <div className="alert-box alert-err">{error}</div>}
        {success && <div className="alert-box alert-ok">{success}</div>}

        <form onSubmit={handleSave} noValidate>
          <div className="form-group">
            <label>Email Address (Cannot be changed)</label>
            <input
              type="email"
              value={currentUser?.email || ""}
              disabled
              style={{ opacity: 0.65, cursor: "not-allowed" }}
            />
          </div>

          <div className="form-group">
            <label>Full Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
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
            <label>Default Delivery Address</label>
            <textarea
              rows="3"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street, area, city, pincode"
            />
          </div>

          <button type="submit" className="btn btn-gold" disabled={saving}>
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function Profile() {
  const { currentUser, userProfile, isAdmin, refreshProfile } = useAuth();
  return (
    <ProfileForm
      key={userProfile?.uid || currentUser?.uid || "profile"}
      currentUser={currentUser}
      userProfile={userProfile}
      isAdmin={isAdmin}
      refreshProfile={refreshProfile}
    />
  );
}