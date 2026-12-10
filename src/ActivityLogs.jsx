
import { useEffect, useMemo, useState } from "react";
import "./ActivityLogs.css";

const API_URL = "http://127.0.0.1:5000/api/activity-logs";

function ActivityLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const fetchLogs = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error("Activity logs load nahi ho sake.");
      }

      const result = await response.json();
      setLogs(Array.isArray(result) ? result : []);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        String(log.activity_type || "").toLowerCase().includes(searchText) ||
        String(log.module_name || "").toLowerCase().includes(searchText) ||
        String(log.description || "").toLowerCase().includes(searchText);

      const action = String(log.activity_type || "").toLowerCase();

      const matchesFilter =
        filter === "all" ||
        (filter === "create" && action.includes("create")) ||
        (filter === "update" && action.includes("update")) ||
        (filter === "delete" && action.includes("delete"));

      return matchesSearch && matchesFilter;
    });
  }, [logs, search, filter]);

  const getActionClass = (type) => {
    const action = String(type || "").toLowerCase();

    if (action.includes("create")) return "log-create";
    if (action.includes("update")) return "log-update";
    if (action.includes("delete")) return "log-delete";

    return "log-other";
  };

  const formatDate = (dateValue) => {
    if (!dateValue) return "-";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="activity-page">
      <div className="activity-header">
        <div>
          <h1>Activity Logs</h1>
          <p>Track and monitor all system activities.</p>
        </div>

        <button
          className="activity-refresh-btn"
          onClick={fetchLogs}
          disabled={loading}
        >
          {loading ? "Loading..." : "↻ Refresh"}
        </button>
      </div>

      <div className="activity-stats">
        <div className="activity-stat-card">
          <div className="activity-stat-icon total-icon">▤</div>
          <div>
            <p>Total Activities</p>
            <h2>{logs.length}</h2>
          </div>
        </div>

        <div className="activity-stat-card">
          <div className="activity-stat-icon create-icon">＋</div>
          <div>
            <p>Create Activities</p>
            <h2>
              {logs.filter((log) =>
                String(log.activity_type || "").toLowerCase().includes("create")
              ).length}
            </h2>
          </div>
        </div>

        <div className="activity-stat-card">
          <div className="activity-stat-icon update-icon">✎</div>
          <div>
            <p>Update Activities</p>
            <h2>
              {logs.filter((log) =>
                String(log.activity_type || "").toLowerCase().includes("update")
              ).length}
            </h2>
          </div>
        </div>

        <div className="activity-stat-card">
          <div className="activity-stat-icon delete-icon">⌫</div>
          <div>
            <p>Delete Activities</p>
            <h2>
              {logs.filter((log) =>
                String(log.activity_type || "").toLowerCase().includes("delete")
              ).length}
            </h2>
          </div>
        </div>
      </div>

      <div className="activity-table-card">
        <div className="activity-section-heading">
          <div>
            <h2>Activity History</h2>
            <p>View and search recorded system activities.</p>
          </div>
          <span className="activity-count">
            {filteredLogs.length} Records
          </span>
        </div>

        <div className="activity-controls">
          <input
            type="text"
            placeholder="Search activity, module or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All Activities</option>
            <option value="create">Create</option>
            <option value="update">Update</option>
            <option value="delete">Delete</option>
          </select>
        </div>

        {loading ? (
          <div className="activity-message">Loading activity logs...</div>
        ) : error ? (
          <div className="activity-message activity-error">
            {error}
            <button onClick={fetchLogs}>Try Again</button>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="activity-empty">
            <div className="activity-empty-icon">▤</div>
            <h3>No Activity Found</h3>
            <p>
              {logs.length === 0
                ? "Activities will appear here when system actions are recorded."
                : "Try changing your search or filter."}
            </p>
          </div>
        ) : (
          <div className="activity-table-wrapper">
            <table className="activity-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Activity Type</th>
                  <th>Module</th>
                  <th>Description</th>
                  <th>Date & Time</th>
                </tr>
              </thead>

              <tbody>
                {filteredLogs.map((log) => (
                  <tr key={log.id}>
                    <td>#{log.id}</td>
                    <td>
                      <span className={`activity-badge ${getActionClass(log.activity_type)}`}>
                        {log.activity_type}
                      </span>
                    </td>
                    <td>{log.module_name}</td>
                    <td className="activity-description">
                      {log.description}
                    </td>
                    <td>{formatDate(log.created_at)}</td>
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

export default ActivityLogs;
