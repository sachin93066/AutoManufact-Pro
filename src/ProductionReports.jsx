
import { useEffect, useMemo, useState } from "react";
import "./ProductionReports.css";

const API = "http://127.0.0.1:5000/api";

function ProductionReports() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedShift, setSelectedShift] = useState("All");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  useEffect(() => {
    const loadReports = async () => {
      try {
        const response = await fetch(`${API}/production-records`);

        if (!response.ok) {
          throw new Error("Production reports load nahi ho paayi.");
        }

        const result = await response.json();
        setRecords(Array.isArray(result) ? result : []);
      } catch (err) {
        console.error(err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadReports();
  }, []);

  const totalProduced = records.reduce(
    (sum, item) => sum + Number(item.produced_quantity || 0),
    0
  );

  const totalRecords = records.length;

  const totalModels = new Set(
    records.map((item) => item.model_code).filter(Boolean)
  ).size;

  const getDateValue = (value) => {
    if (!value) return "";

    if (typeof value === "string") {
      return value.slice(0, 10);
    }

    return "";
  };

  const filteredRecords = useMemo(() => {
    return records.filter((item) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        (item.model_name || "").toLowerCase().includes(searchText) ||
        (item.model_code || "").toLowerCase().includes(searchText) ||
        (item.remarks || "").toLowerCase().includes(searchText);

      const matchesShift =
        selectedShift === "All" ||
        (item.shift || "").toLowerCase() === selectedShift.toLowerCase();

      const recordDate = getDateValue(item.production_date);

      const matchesFromDate =
        !fromDate || (recordDate && recordDate >= fromDate);

      const matchesToDate =
        !toDate || (recordDate && recordDate <= toDate);

      return (
        matchesSearch &&
        matchesShift &&
        matchesFromDate &&
        matchesToDate
      );
    });
  }, [records, search, selectedShift, fromDate, toDate]);

  const formatDate = (value) => {
    if (!value) return "-";

    const date = new Date(value);

    if (isNaN(date.getTime())) return value;

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const resetFilters = () => {
    setSearch("");
    setSelectedShift("All");
    setFromDate("");
    setToDate("");
  };

  const exportCSV = () => {
    if (filteredRecords.length === 0) {
      alert("Export karne ke liye koi production record available nahi hai.");
      return;
    }

    const headers = [
      "ID",
      "Vehicle Model",
      "Model Code",
      "Produced Quantity",
      "Production Date",
      "Shift",
      "Status",
      "Remarks",
    ];

    const escapeCSV = (value) => {
      const text = String(value ?? "");
      return `"${text.replace(/"/g, '""')}"`;
    };

    const rows = filteredRecords.map((item) => [
      item.id,
      item.model_name || "-",
      item.model_code || "-",
      item.produced_quantity || 0,
      formatDate(item.production_date),
      item.shift || "-",
      item.status || "Recorded",
      item.remarks || "-",
    ]);

    const csvContent = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(",")),
    ].join("\r\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `production-report-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="reports-loading">
        <div className="reports-spinner"></div>
        <p>Loading Production Reports...</p>
      </div>
    );
  }

  return (
    <div className="production-reports">
      <div className="reports-heading">
        <div>
          <span className="reports-eyebrow">
            MANUFACTURING ANALYTICS
          </span>
          <h1>Production Reports</h1>
          <p>View and analyze your manufacturing production records.</p>
        </div>

        <div className="reports-date">
          📅 {new Date().toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </div>
      </div>

      {error && (
        <div className="reports-error">{error}</div>
      )}

      <div className="reports-stat-grid">
        <div className="report-stat blue">
          <span>🏭</span>
          <h2>{totalProduced.toLocaleString("en-IN")}</h2>
          <p>Total Units Produced</p>
          <small>Overall production quantity</small>
        </div>

        <div className="report-stat green">
          <span>📋</span>
          <h2>{totalRecords}</h2>
          <p>Production Records</p>
          <small>Total records created</small>
        </div>

        <div className="report-stat purple">
          <span>🚘</span>
          <h2>{totalModels}</h2>
          <p>Vehicle Models</p>
          <small>Models in production records</small>
        </div>
      </div>

      <section className="reports-table-panel">
        <div className="reports-panel-heading">
          <div>
            <h3>📊 Production History</h3>
            <p>Complete details of production activities</p>
          </div>

          <div className="reports-actions">
            <span className="reports-count">
              {filteredRecords.length} Records
            </span>

            <button
              className="reports-export-btn"
              onClick={exportCSV}
              disabled={filteredRecords.length === 0}
            >
              ⬇ Export CSV
            </button>
          </div>
        </div>

        <div className="reports-filters">
          <input
            type="text"
            placeholder="Search vehicle, code or remarks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={selectedShift}
            onChange={(e) => setSelectedShift(e.target.value)}
          >
            <option value="All">All Shifts</option>
            <option value="Morning">Morning</option>
            <option value="Evening">Evening</option>
            <option value="Night">Night</option>
          </select>
        </div>

        <div className="reports-date-filters">
          <div className="date-filter-group">
            <label>From Date</label>
            <input
              type="date"
              value={fromDate}
              max={toDate || undefined}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="date-filter-group">
            <label>To Date</label>
            <input
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>

          <button
            className="reports-reset-btn"
            onClick={resetFilters}
          >
            ↻ Reset Filters
          </button>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="reports-empty">
            <span>📄</span>
            <h3>No Production Records Found</h3>
            <p>Production records will appear here when available.</p>
          </div>
        ) : (
          <div className="reports-table-wrapper">
            <table className="reports-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Vehicle Model</th>
                  <th>Model Code</th>
                  <th>Produced Quantity</th>
                  <th>Production Date</th>
                  <th>Shift</th>
                  <th>Status</th>
                  <th>Remarks</th>
                </tr>
              </thead>

              <tbody>
                {filteredRecords.map((item) => (
                  <tr key={item.id}>
                    <td>#{item.id}</td>
                    <td><strong>{item.model_name || "-"}</strong></td>
                    <td>{item.model_code || "-"}</td>
                    <td>
                      <strong>
                        {Number(item.produced_quantity || 0).toLocaleString("en-IN")}
                      </strong>
                    </td>
                    <td>{formatDate(item.production_date)}</td>
                    <td>{item.shift || "-"}</td>
                    <td>
                      <span className="report-status">
                        {item.status || "Recorded"}
                      </span>
                    </td>
                    <td>{item.remarks || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default ProductionReports;
