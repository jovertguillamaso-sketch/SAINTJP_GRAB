import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useAuth, homeFor } from "./context/AuthContext.jsx";
import LandingPage from "./pages/landing/LandingPage.jsx";
import DashboardLayout from "./pages/dashboard/DashboardLayout.jsx";
import MenuPage from "./pages/dashboard/MenuPage.jsx";
import CheckoutPage from "./pages/dashboard/CheckoutPage.jsx";
import OrdersPage from "./pages/dashboard/OrdersPage.jsx";
import SupportPage from "./pages/dashboard/SupportPage.jsx";
import StoreDashboard from "./pages/store/StoreDashboard.jsx";
import AdminDashboard from "./pages/admin/AdminDashboard.jsx";
import useRipple from "./hooks/useRipple.js";
import "./styles/features.css";
import "./styles/glass.css";
import "./styles/animations.css";
import "./styles/responsive.css"; // keep last so it overrides page styles

// Every new page starts at the top (phones used to keep the old scroll position)
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);
  return null;
}

const Loading = () => <div className="admin-loading">Loading...</div>;

const LOGIN_PATH = { customer: "/login", store: "/store/login", admin: "/admin/login" };

// Each dashboard is only for its own kind of account
function RequireRole({ role: needed, children }) {
  const { role, loading } = useAuth();
  if (loading) return <Loading />;
  if (role === needed) return children;
  return <Navigate to={role ? homeFor(role) : LOGIN_PATH[needed]} replace />;
}

export default function App() {
  useRipple();
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LandingPage openAuth tab="client" mode="login" />} />
        <Route path="/signup" element={<LandingPage openAuth tab="client" mode="signup" />} />
        <Route path="/store/login" element={<LandingPage openAuth tab="store" />} />
        <Route path="/admin/login" element={<LandingPage openAuth tab="admin" />} />

        <Route path="/dashboard" element={<RequireRole role="customer"><DashboardLayout /></RequireRole>}>
          <Route index element={<Navigate to="menu" replace />} />
          <Route path="menu" element={<MenuPage />} />
          <Route path="checkout" element={<CheckoutPage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="support" element={<SupportPage />} />
        </Route>

        <Route path="/store" element={<RequireRole role="store"><StoreDashboard /></RequireRole>} />
        <Route path="/admin" element={<RequireRole role="admin"><AdminDashboard /></RequireRole>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
