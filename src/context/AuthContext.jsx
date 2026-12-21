import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
} from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../firebase";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchUserProfile = useCallback(async (uid) => {
    try {
      const snap = await getDoc(doc(db, "users", uid));
      return snap.exists() ? { uid: snap.id, ...snap.data() } : null;
    } catch (err) {
      console.error("Failed to fetch user profile:", err);
      return null;
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        const profile = await fetchUserProfile(user.uid);
        setUserProfile(profile);
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, [fetchUserProfile]);

  const register = async ({ name, email, phone, address, password }) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const profileData = {
      uid: cred.user.uid,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      address: address.trim(),
      role: "customer",
      createdAt: serverTimestamp(),
    };
    await setDoc(doc(db, "users", cred.user.uid), profileData);
    setUserProfile({ ...profileData, createdAt: null });
    return cred.user;
  };

  const login = async (email, password) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const profile = await fetchUserProfile(cred.user.uid);
    setUserProfile(profile);
    const role = String(profile?.role || "customer").trim().toLowerCase();
    return { user: cred.user, role };
  };

  const logout = async () => {
    await signOut(auth);
    setUserProfile(null);
  };

  const resetPassword = (email) => sendPasswordResetEmail(auth, email.trim());

  const refreshProfile = async () => {
    if (!auth.currentUser) return null;
    const profile = await fetchUserProfile(auth.currentUser.uid);
    setUserProfile(profile);
    return profile;
  };

  const isAdmin = String(userProfile?.role || "").trim().toLowerCase() === "admin";

  const value = {
    currentUser,
    userProfile,
    loading,
    isAdmin,
    register,
    login,
    logout,
    resetPassword,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);