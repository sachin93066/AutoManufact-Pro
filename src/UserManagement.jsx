
import { useEffect, useState } from "react";
import "./UserManagement.css";

const API = "http://127.0.0.1:5000/api";

const ROLES = [
  { value: "admin", label: "Admin" },
  { value: "production_manager", label: "Production Manager" },
  { value: "supervisor", label: "Supervisor" },
  { value: "quality_inspector", label: "Quality Inspector" },
  { value: "store_manager", label: "Store Manager" },
];

function UserManagement({ token }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  const emptyForm = {
    name: "",
    username: "",
    password: "",
    role: "production_manager",
  };

  const [form, setForm] = useState(emptyForm);

  const authHeaders = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  const fetchUsers = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}/users`, {
        headers: authHeaders,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load users.");
      }

      setUsers(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [token]);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowPassword(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!form.name.trim() || !form.username.trim() || !form.role) {
      setError("Please fill all required fields.");
      return;
    }

    if (!editingId && !form.password) {
      setError("Password is required for a new user.");
      return;
    }

    if (form.password && form.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      username: form.username.trim(),
      role: form.role,
      password: form.password,
    };

    setSaving(true);

    try {
      const url = editingId
        ? `${API}/users/${editingId}`
        : `${API}/users`;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: authHeaders,
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to save user.");
      }

      setSuccess(data.message);
      resetForm();
      await fetchUsers();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (user) => {
    setEditingId(user.id);

    setForm({
      name: user.name,
      username: user.username,
      password: "",
      role: user.role,
    });

    setShowPassword(false);
    setError("");
    setSuccess("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (user) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${user.name}?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API}/users/${user.id}`, {
        method: "DELETE",
        headers: authHeaders,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to delete user.");
      }

      setSuccess(data.message);
      await fetchUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  const formatRole = (role) =>
    ROLES.find((item) => item.value === role)?.label || role;

  return (
    <div className="users-page">
      <div className="users-heading">
        <div>
          <h2>User Management</h2>
          <p>Create and manage employee accounts and responsibilities.</p>
        </div>

        <div className="users-total">
          <span>👥</span>
          <div>
            <strong>{users.length}</strong>
            <small>Total Users</small>
          </div>
        </div>
      </div>

      {error && <div className="user-alert error-alert">{error}</div>}
      {success && <div className="user-alert success-alert">{success}</div>}

      <div className="user-form-card">
        <div className="user-card-heading">
          <div>
            <h3>{editingId ? "Update Employee" : "Create New Employee"}</h3>
            <p>
              {editingId
                ? "Update employee information and role."
                : "Enter employee details to create a new account."}
            </p>
          </div>

          <span className="user-heading-icon">👤</span>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="user-form-grid">
            <div className="user-field">
              <label>Employee Name *</label>
              <input
                type="text"
                name="name"
                placeholder="Enter full name"
                value={form.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="user-field">
              <label>Username *</label>
              <input
                type="text"
                name="username"
                placeholder="Enter username"
                value={form.username}
                onChange={handleChange}
                required
              />
            </div>

            {/* Password with visible Show / Hide button */}
            <div className="user-field">
              <label>
                Password {editingId ? "(Leave blank to keep current)" : "*"}
              </label>

              <div
                style={{
                  display: "flex",
                  alignItems: "stretch",
                  gap: "8px",
                  width: "100%",
                }}
              >
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder={
                    editingId
                      ? "Optional new password"
                      : "Minimum 8 characters"
                  }
                  value={form.password}
                  onChange={handleChange}
                  required={!editingId}
                  minLength={8}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    width: "100%",
                    boxSizing: "border-box",
                  }}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((previous) => !previous)}
                  style={{
                    minWidth: "65px",
                    padding: "0 12px",
                    border: "1px solid #bfdbfe",
                    borderRadius: "8px",
                    backgroundColor: "#eff6ff",
                    color: "#2563eb",
                    fontSize: "13px",
                    fontWeight: "700",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    visibility: "visible",
                    opacity: 1,
                  }}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <div className="user-field">
              <label>Employee Role *</label>
              <select
                name="role"
                value={form.role}
                onChange={handleChange}
                required
              >
                {ROLES.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="user-form-actions">
            {editingId && (
              <button
                type="button"
                className="user-cancel-btn"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}

            <button
              type="submit"
              className="user-submit-btn"
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Employee"
                  : "+ Create Employee"}
            </button>
          </div>
        </form>
      </div>

      <div className="user-list-card">
        <div className="user-list-heading">
          <div>
            <h3>Employee Accounts</h3>
            <p>All registered users in the system.</p>
          </div>

          <button
            className="user-refresh-btn"
            onClick={fetchUsers}
            disabled={loading}
          >
            ↻ Refresh
          </button>
        </div>

        {loading ? (
          <div className="user-empty-state">Loading employees...</div>
        ) : users.length === 0 ? (
          <div className="user-empty-state">
            No employee accounts found.
          </div>
        ) : (
          <div className="user-table-wrapper">
            <table className="user-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Employee</th>
                  <th>Username</th>
                  <th>Role</th>
                  <th>Created At</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>#{user.id}</td>

                    <td>
                      <div className="user-name-cell">
                        <span className="user-avatar">👤</span>
                        <strong>{user.name}</strong>
                      </div>
                    </td>

                    <td>{user.username}</td>

                    <td>
                      <span className={`role-badge role-${user.role}`}>
                        {formatRole(user.role)}
                      </span>
                    </td>

                    <td>
                      {user.created_at
                        ? new Date(user.created_at).toLocaleDateString("en-IN")
                        : "-"}
                    </td>

                    <td>
                      <div className="user-action-buttons">
                        <button
                          className="user-edit-btn"
                          onClick={() => handleEdit(user)}
                        >
                          Edit
                        </button>

                        <button
                          className="user-delete-btn"
                          onClick={() => handleDelete(user)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default UserManagement;
