
import { useState } from "react";
import "./App.css";

import Login from "./Login";

import Dashboard from "./Dashboard";
import VehicleModels from "./VehicleModels";
import ProductionPlanning from "./ProductionPlanning";
import ProductionManagement from "./ProductionManagement";
import QualityInspection from "./QualityInspection";
import RawMaterialManagement from "./RawMaterialManagement";
import ProductionReports from "./ProductionReports";
import ActivityLogs from "./ActivityLogs";
import UserManagement from "./UserManagement";

function App() {
  const [activePage, setActivePage] = useState("dashboard");

  const [auth, setAuth] = useState(() => {
    const token = localStorage.getItem("automanu_token");
    const user = localStorage.getItem("automanu_user");

    if (token && user) {
      try {
        return {
          token,
          user: JSON.parse(user),
        };
      } catch {
        localStorage.removeItem("automanu_token");
        localStorage.removeItem("automanu_user");
      }
    }

    return null;
  });

  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: "📊" },
    { id: "vehicles", label: "Vehicle Models", icon: "🚗" },
    { id: "planning", label: "Production Planning", icon: "📋" },
    { id: "production", label: "Production Management", icon: "🏭" },
    { id: "quality", label: "Quality Inspection", icon: "🔍" },
    { id: "rawMaterials", label: "Raw Material Management", icon: "📦" },
    { id: "reports", label: "Production Reports", icon: "📈" },
    { id: "activityLogs", label: "Activity Logs", icon: "🕒" },

    ...(auth?.user?.role === "admin"
      ? [{ id: "users", label: "User Management", icon: "👥" }]
      : []),
  ];

  const pageTitles = {
    dashboard: "Dashboard",
    vehicles: "Vehicle Models",
    planning: "Production Planning",
    production: "Production Management",
    quality: "Quality Inspection",
    rawMaterials: "Raw Material Management",
    reports: "Production Reports",
    activityLogs: "Activity Logs",
    users: "User Management",
  };

  const handleLogin = (data) => {
    localStorage.setItem("automanu_token", data.token);
    localStorage.setItem("automanu_user", JSON.stringify(data.user));

    setAuth({
      token: data.token,
      user: data.user,
    });

    setActivePage("dashboard");
  };

  const handleLogout = () => {
    localStorage.removeItem("automanu_token");
    localStorage.removeItem("automanu_user");

    setAuth(null);
    setActivePage("dashboard");
  };

  const renderPage = () => {
    switch (activePage) {
      case "dashboard":
        return <Dashboard />;

      case "vehicles":
        return <VehicleModels />;

      case "planning":
        return <ProductionPlanning />;

      case "production":
        return <ProductionManagement />;

      case "quality":
        return <QualityInspection />;

      case "rawMaterials":
        return <RawMaterialManagement />;

      case "reports":
        return <ProductionReports />;

      case "activityLogs":
        return <ActivityLogs />;

      case "users":
        return auth?.user?.role === "admin"
          ? <UserManagement token={auth.token} />
          : <Dashboard />;

      default:
        return <Dashboard />;
    }
  };

  if (!auth) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">A</div>
          <div>
            <h2>AutoManufact</h2>
            <span>PRODUCTION SYSTEM</span>
          </div>
        </div>

        <div className="menu-heading">MAIN MENU</div>

        <nav className="sidebar-menu">
          {menuItems.map((item) => (
            <button
              key={item.id}
              className={
                activePage === item.id
                  ? "menu-item active"
                  : "menu-item"
              }
              onClick={() => setActivePage(item.id)}
            >
              <span className="menu-icon">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="footer-logo">A</div>
          <div>
            <strong>AutoManufact Pro</strong>
            <small>Manufacturing ERP System</small>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="top-header">
          <div className="header-title">
            <h3>{pageTitles[activePage]}</h3>
            <p>Automobile Manufacturing Management System</p>
          </div>

          <div className="header-right">
            <div className="header-date">
              <span>📅</span>
              {new Date().toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </div>

            <div className="header-profile">
              <span className="profile-avatar">👤</span>
              <div>
                <strong>{auth.user.name}</strong>
                <small>{auth.user.role.replaceAll("_", " ")}</small>
              </div>
            </div>

            <button
              className="logout-button"
              onClick={handleLogout}
              title="Logout"
            >
              ↪ Logout
            </button>
          </div>
        </header>

        <section className="content-area">
          {renderPage()}
        </section>
      </main>
    </div>
  );
}

export default App;
