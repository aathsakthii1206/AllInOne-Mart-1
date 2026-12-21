import { useState } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { User } from "lucide-react";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";

function ProfileForm({ currentUser, userProfile, refreshProfile }) {
  const [name, setName] = useState(userProfile?.name || "");
  const [phone, setPhone] = useState(userProfile?.phone || "");
  const [address, setAddress] = useState(userProfile?.address || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (name.trim().length < 2) {
      return setError("Name must be at least 2 characters.");
    }
    if (!/^\d{10}$/.test(phone.trim())) {
      return setError("Enter a valid 10-digit phone number.");
    }
    if (address.trim().length < 8) {
      return setError("Please enter your full delivery address.");
    }

    setSaving(true);
    try {
      await updateDoc(doc(db, "users", currentUser.uid), {
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
      });
      await refreshProfile();
      setSuccess("Profile updated successfully!");
    } catch (profileError) {
      console.error("Profile update error:", profileError);
      setError(`Failed to update profile (${profileError.code || profileError.message || "unknown error"}).`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container page-shell profile-page">
      <div className="auth-card profile-card">
        <div className="profile-header">
          <div className="profile-avatar">
            <User size={28} />
          </div>
          <h1 className="auth-title">My Profile</h1>
          <p className="auth-sub">
            Account Role:{" "}
            <strong className="role-pill">
              {userProfile?.role || "customer"}
            </strong>
          </p>
        </div>

        {error && <div className="alert-box alert-err">{error}</div>}
        {success && <div className="alert-box alert-ok">{success}</div>}

        <form onSubmit={handleSave} noValidate>
          <div className="form-group">
            <label htmlFor="profile-email">Email Address (Cannot be changed)</label>
            <input
              id="profile-email"
              type="email"
              value={currentUser?.email || ""}
              disabled
            />
          </div>

          <div className="form-group">
            <label htmlFor="profile-name">Full Name</label>
            <input
              id="profile-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="profile-phone">Phone Number (10 digits)</label>
            <input
              id="profile-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="profile-address">Default Delivery Address</label>
            <textarea
              id="profile-address"
              rows="3"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={saving}
          >
            {saving ? "Saving Changes..." : "Save Profile"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function Profile() {
  const { currentUser, userProfile, refreshProfile } = useAuth();

  return (
    <ProfileForm
      key={userProfile
        ? `${userProfile.uid}:${userProfile.name}:${userProfile.phone}:${userProfile.address}`
        : "empty"}
      currentUser={currentUser}
      userProfile={userProfile}
      refreshProfile={refreshProfile}
    />
  );
}