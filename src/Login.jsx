
import { useState } from "react";
import "./Login.css";

const API = "http://127.0.0.1:5000/api";

function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    if (!username.trim() || !password) {
      setError("Please enter username and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Login failed. Please try again.");
        return;
      }

      if (!data.token || !data.user) {
        setError("Invalid server response.");
        return;
      }

      onLogin(data);
    } catch (err) {
      setError("Unable to connect to server. Please check backend.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-left">
        <div className="login-brand">
          <div className="login-brand-icon">A</div>
          <div>
            <h2>AutoManufact Pro</h2>
            <span>MANUFACTURING ERP SYSTEM</span>
          </div>
        </div>

        <div className="login-hero">
          <div className="hero-tag">SMART MANUFACTURING</div>
          <h1>
            Manage Your
            <br />
            Production.
            <br />
            <span>Build The Future.</span>
          </h1>
          <p>
            A unified platform to manage vehicle models,
            production planning, quality inspection and
            inventory operations.
          </p>

          <div className="login-features">
            <div>✓ Production Management</div>
            <div>✓ Quality Control</div>
            <div>✓ Inventory Management</div>
          </div>
        </div>

        <div className="login-left-footer">
          © 2026 AutoManufact Pro. All rights reserved.
        </div>
      </div>

      <div className="login-right">
        <div className="login-card">
          <div className="login-card-icon">🔐</div>

          <h2>Welcome Back</h2>
          <p className="login-subtitle">
            Sign in to access your manufacturing dashboard.
          </p>

          <form onSubmit={handleLogin}>
            <div className="login-field">
              <label>Username</label>
              <input
                type="text"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
              />
            </div>

            <div className="login-field">
              <label>Password</label>
              <div className="password-wrapper">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {error && (
              <div className="login-error">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="login-submit"
              disabled={loading}
            >
              {loading ? "Signing In..." : "Sign In →"}
            </button>
          </form>

          <div className="login-security">
            <span>🔒</span>
            Secure access to your production system
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
