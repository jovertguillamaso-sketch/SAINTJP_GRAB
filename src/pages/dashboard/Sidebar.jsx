import { ClipboardList, LogOut, MessageCircle, Settings, ShoppingBag, User, Utensils } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import { useApp } from "../../context/AppContext.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import ThemeToggle from "../../components/ThemeToggle.jsx";

export default function Sidebar({ open, onClose, onOpenSettings }) {
  const { user, itemCount, orders } = useApp();
  const { logout } = useAuth();
  const navigate = useNavigate();

  const links = [
    { to: "menu", icon: <Utensils size={18} />, label: "Food menu" },
    { to: "checkout", icon: <ShoppingBag size={18} />, label: "Cart & checkout", badge: itemCount },
    { to: "orders", icon: <ClipboardList size={18} />, label: "My orders", badge: orders.length },
    { to: "support", icon: <MessageCircle size={18} />, label: "Customer service", online: true },
  ];

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  return (
    <aside className={open ? "sidebar open" : "sidebar"} aria-label="Dashboard">
      <div className="brand-lockup">
        <div className="brand-logo"><img src="/logo.png" alt="School logo" /></div>
        <div>
          <strong>CANTEEN GRAB</strong>
          <span>ORDERING SYSTEM</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {links.map((link) => (
          <NavLink key={link.to} to={`/dashboard/${link.to}`} className={({ isActive }) => (isActive ? "side-link active" : "side-link")} onClick={onClose}>
            <span className="side-link-icon" aria-hidden="true">{link.icon}</span>
            <span>{link.label}</span>
            {link.badge > 0 && <span key={link.badge} className="side-badge">{link.badge}</span>}
            {link.online && <span className="status-dot" title="Support is online" />}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="side-profile">
          {user?.picture ? <img className="side-avatar" src={user.picture} alt="" /> : <span className="side-avatar"><User size={20} /></span>}
          <div>
            <strong>{user?.name}</strong>
            <span>{user?.email}</span>
          </div>
        </div>

        <ThemeToggle />

        <button className="secondary-button" onClick={onOpenSettings}><Settings size={16} /> Settings</button>
        <button className="logout-button" onClick={handleLogout}><LogOut size={16} /> Log out</button>
      </div>
    </aside>
  );
}
