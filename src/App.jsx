import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Products from "./pages/Products";
import Food from "./pages/Food";
import Cart from "./pages/Cart";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Checkout from "./pages/Checkout";
import Orders from "./pages/Orders";
import Profile from "./pages/Profile";
import Admin from "./pages/Admin";
import QuickKartAssistant from "./components/QuickKartAssistant";
import { useAuth } from "./context/AuthContext";

export default function App() {
  const location = useLocation();
  const { currentUser } = useAuth();
  const isAuthPage =
    location.pathname === "/login" || location.pathname === "/register";

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        background: isAuthPage
          ? "radial-gradient(circle at 20% 20%, rgba(223, 192, 112, 0.14), transparent 45%), radial-gradient(circle at 80% 80%, rgba(223, 192, 112, 0.08), transparent 45%), #0e0e11"
          : "var(--bg)",
      }}
    >
      {!isAuthPage && <Navbar />}

      <main
        style={{
          flex: 1,
          display: isAuthPage ? "flex" : "block",
          flexDirection: "column",
          justifyContent: isAuthPage ? "center" : undefined,
        }}
      >
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Login pannama Home / Shopping / Food poga mudiyadhu */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Home />
              </ProtectedRoute>
            }
          />
          <Route
            path="/products"
            element={
              <ProtectedRoute>
                <Products />
              </ProtectedRoute>
            }
          />
          <Route
            path="/food"
            element={
              <ProtectedRoute>
                <Food />
              </ProtectedRoute>
            }
          />
          <Route
            path="/cart"
            element={
              <ProtectedRoute>
                <Cart />
              </ProtectedRoute>
            }
          />
          <Route
            path="/checkout"
            element={
              <ProtectedRoute>
                <Checkout />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders"
            element={
              <ProtectedRoute>
                <Orders />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute adminOnly>
                <Admin />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {!isAuthPage && <Footer />}
      {!isAuthPage && currentUser && <QuickKartAssistant />}
    </div>
  );
}