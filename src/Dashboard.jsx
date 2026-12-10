
import { useEffect, useState } from "react";
import "./Dashboard.css";

const API = "http://127.0.0.1:5000/api";

function Dashboard() {
  const [data, setData] = useState({
    vehicles: [],
    plans: [],
    production: [],
    inspections: [],
    materials: [],
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [currentTime, setCurrentTime] = useState(new Date());
  const [activeTrend, setActiveTrend] = useState(null);
  const [activeStatus, setActiveStatus] = useState(null);

  // Low stock controls
  const [stockSearch, setStockSearch] = useState("");
  const [stockFilter, setStockFilter] = useState("all");
  const [showAllStock, setShowAllStock] = useState(false);

  // Live date and time
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Load and refresh dashboard data
  const loadDashboard = async () => {
    setRefreshing(true);
    setError("");

    try {
      const endpoints = [
        "vehicle-models",
        "production-plans",
        "production-records",
        "quality-inspections",
        "raw-materials",
      ];

      const responses = await Promise.all(
        endpoints.map((endpoint) => fetch(`${API}/${endpoint}`))
      );

      if (responses.some((response) => !response.ok)) {
        throw new Error("Dashboard data load nahi ho paaya.");
      }

      const results = await Promise.all(
        responses.map((response) => response.json())
      );

      setData({
        vehicles: Array.isArray(results[0]) ? results[0] : [],
        plans: Array.isArray(results[1]) ? results[1] : [],
        production: Array.isArray(results[2]) ? results[2] : [],
        inspections: Array.isArray(results[3]) ? results[3] : [],
        materials: Array.isArray(results[4]) ? results[4] : [],
      });
    } catch (err) {
      console.error(err);
      setError(err.message || "Dashboard load karne mein error aaya.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Initial dashboard load
  useEffect(() => {
    loadDashboard();
  }, []);

  // Total production
  const totalProduced = data.production.reduce(
    (sum, item) => sum + Number(item.produced_quantity || 0),
    0
  );

  // Low stock materials
  const lowStock = data.materials.filter(
    (item) =>
      Number(item.available_quantity || 0) <=
      Number(item.minimum_quantity || 0)
  );

  // Stock severity
  const getStockSeverity = (item) => {
    const available = Number(item.available_quantity || 0);
    const minimum = Number(item.minimum_quantity || 0);

    return available <= minimum * 0.5 ? "critical" : "low";
  };

  // Critical stock count
  const criticalStockCount = lowStock.filter(
    (item) => getStockSeverity(item) === "critical"
  ).length;

  const lowStockCount = lowStock.length - criticalStockCount;

  // Stock percentage
  const getStockPercentage = (item) => {
    const available = Number(item.available_quantity || 0);
    const minimum = Number(item.minimum_quantity || 0);

    if (minimum <= 0) return 0;

    return Math.min((available / minimum) * 100, 100);
  };

  // Search and filter low stock materials
  const filteredLowStock = lowStock.filter((item) => {
    const search = stockSearch.toLowerCase().trim();

    const matchesSearch =
      (item.material_name || "").toLowerCase().includes(search) ||
      (item.material_code || "").toLowerCase().includes(search);

    const severity = getStockSeverity(item);

    const matchesFilter =
      stockFilter === "all" || severity === stockFilter;

    return matchesSearch && matchesFilter;
  });

  // Show maximum 5 materials initially
  const visibleLowStock = showAllStock
    ? filteredLowStock
    : filteredLowStock.slice(0, 5);

  // Production plan status
  const planned = data.plans.filter(
    (item) => item.status === "planned"
  ).length;

  const inProgress = data.plans.filter(
    (item) => item.status === "in_progress"
  ).length;

  const completed = data.plans.filter(
    (item) => item.status === "completed"
  ).length;

  const totalPlans = data.plans.length;

  const completedPercent = totalPlans
    ? Math.round((completed / totalPlans) * 100)
    : 0;

  // Selected status plans
  const selectedPlans = activeStatus
    ? data.plans.filter((item) => item.status === activeStatus)
    : [];

  const getStatusLabel = (status) => {
    if (status === "completed") return "Completed";
    if (status === "in_progress") return "In Progress";
    if (status === "planned") return "Planned";
    return status || "Unknown";
  };

  // Format plan date
  const formatPlanDate = (value) => {
    if (!value) return "Date unavailable";

    const date = new Date(value);

    return isNaN(date.getTime())
      ? "Date unavailable"
      : date.toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        });
  };

  // Last 7 days production
  const getLastSevenDays = () => {
    const days = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - i);

      const total = data.production
        .filter((item) => {
          if (!item.production_date) return false;

          const itemDate = new Date(item.production_date);

          return (
            !isNaN(itemDate.getTime()) &&
            itemDate.toDateString() === date.toDateString()
          );
        })
        .reduce(
          (sum, item) => sum + Number(item.produced_quantity || 0),
          0
        );

      days.push({
        label: date.toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
        }),
        value: total,
      });
    }

    return days;
  };

  const trend = getLastSevenDays();
  const maxValue = Math.max(...trend.map((item) => item.value), 1);

  const chartPoints = trend
    .map((item, index) => {
      const x = 40 + index * 105;
      const y = 155 - (item.value / maxValue) * 125;

      return `${x},${y}`;
    })
    .join(" ");

  // Recent activities
  const recentActivities = [
    ...data.production.map((item) => ({
      title: "Production record added",
      detail: `${item.model_name || "Vehicle"} - ${item.produced_quantity || 0} units`,
      date: item.production_date || item.created_at,
      type: "production",
    })),

    ...data.inspections.map((item) => ({
      title: "Quality inspection recorded",
      detail: `${item.model_name || "Vehicle"} - ${item.status || "Inspected"}`,
      date: item.inspection_date || item.created_at,
      type: "quality",
    })),

    ...data.materials.map((item) => ({
      title: "Raw material registered",
      detail: item.material_name || "Material",
      date: item.created_at,
      type: "material",
    })),
  ]
    .filter((item) => item.date)
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);

  // Format date
  const formatDate = (value) => {
    if (!value) return "Date unavailable";

    const date = new Date(value);

    return isNaN(date.getTime())
      ? "Date unavailable"
      : date.toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        });
  };

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="dashboard-spinner"></div>
        <p>Loading Dashboard...</p>
      </div>
    );
  }

  return (
    <div className="advanced-dashboard">

      {/* Dashboard Heading */}
      <div className="dashboard-heading">
        <div>
          <span className="dashboard-eyebrow">
            MANUFACTURING OVERVIEW
          </span>

          <h1>Dashboard</h1>

          <p>
            Welcome back! Here's your manufacturing overview.
          </p>
        </div>

        <div className="dashboard-header-actions">
          <button
            type="button"
            className="dashboard-refresh-btn"
            onClick={loadDashboard}
            disabled={refreshing}
          >
            <span className={refreshing ? "refresh-spinning" : ""}>
              ↻
            </span>
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>

          <div className="dashboard-date">
            <span>📅</span>

            {currentTime.toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}

            <span>🕒</span>

            {currentTime.toLocaleTimeString("en-IN", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
              hour12: true,
            })}
          </div>
        </div>
      </div>

      {error && (
        <div className="dashboard-error">{error}</div>
      )}

      {/* Dashboard Statistics */}
      <div className="dashboard-stat-grid">

        <div className="dashboard-stat blue">
          <span className="stat-icon">🚘</span>
          <h2>{data.vehicles.length}</h2>
          <p>Vehicle Models</p>
          <small>Registered models</small>
        </div>

        <div className="dashboard-stat green">
          <span className="stat-icon">📋</span>
          <h2>{data.plans.length}</h2>
          <p>Production Plans</p>
          <small>Total created plans</small>
        </div>

        <div className="dashboard-stat purple">
          <span className="stat-icon">🏭</span>
          <h2>{totalProduced.toLocaleString("en-IN")}</h2>
          <p>Production Records</p>
          <small>Total units produced</small>
        </div>

        <div className="dashboard-stat orange">
          <span className="stat-icon">🏅</span>
          <h2>{data.inspections.length}</h2>
          <p>Quality Inspections</p>
          <small>Inspections recorded</small>
        </div>

        <div className="dashboard-stat cyan">
          <span className="stat-icon">📦</span>
          <h2>{data.materials.length}</h2>
          <p>Raw Materials</p>
          <small>Registered materials</small>
        </div>

      </div>

      {/* Production Trend and Low Stock */}
      <div className="dashboard-main-grid">

        {/* Interactive Production Trend */}
        <section className="dashboard-panel production-chart-panel">

          <div className="panel-heading">
            <div>
              <h3>📊 Production Trend</h3>
              <p>Last 7 days production overview</p>
            </div>

            <span className="panel-tag">7 DAYS</span>
          </div>

          <div className="chart-total">
            {totalProduced.toLocaleString("en-IN")} Total Units
          </div>

          <div className="production-chart">

            <div className="chart-y-labels">
              <span>{maxValue.toLocaleString("en-IN")}</span>
              <span>{Math.round(maxValue * 0.66).toLocaleString("en-IN")}</span>
              <span>{Math.round(maxValue * 0.33).toLocaleString("en-IN")}</span>
              <span>0</span>
            </div>

            <svg
              viewBox="0 0 680 190"
              preserveAspectRatio="none"
            >
              {[30, 72, 113, 155].map((y) => (
                <line
                  key={y}
                  x1="40"
                  y1={y}
                  x2="670"
                  y2={y}
                  stroke="#e6edf7"
                  strokeDasharray="4 4"
                />
              ))}

              <polygon
                points={`40,155 ${chartPoints} 670,155`}
                fill="#2878e8"
                opacity="0.12"
              />

              <polyline
                points={chartPoints}
                fill="none"
                stroke="#2878e8"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Interactive chart points */}
              {trend.map((item, index) => {
                const x = 40 + index * 105;
                const y = 155 - (item.value / maxValue) * 125;
                const isActive = activeTrend === index;

                const tooltipX = Math.max(
                  55,
                  Math.min(x, 625)
                );

                const tooltipY = Math.max(y - 32, 20);

                return (
                  <g
                    key={index}
                    onMouseEnter={() => setActiveTrend(index)}
                    onMouseLeave={() => setActiveTrend(null)}
                    style={{ cursor: "pointer" }}
                  >
                    <circle
                      cx={x}
                      cy={y}
                      r="14"
                      fill="transparent"
                    />

                    <circle
                      cx={x}
                      cy={y}
                      r={isActive ? 8 : 5}
                      fill={isActive ? "#20bd75" : "#2878e8"}
                      stroke="white"
                      strokeWidth="2.5"
                    />

                    {isActive && (
                      <g style={{ pointerEvents: "none" }}>
                        <rect
                          x={tooltipX - 48}
                          y={tooltipY - 21}
                          width="96"
                          height="25"
                          rx="6"
                          fill="#172b4d"
                        />

                        <text
                          x={tooltipX}
                          y={tooltipY - 5}
                          fill="white"
                          fontSize="12"
                          fontWeight="600"
                          textAnchor="middle"
                        >
                          {item.value} Units
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="chart-x-labels">
            {trend.map((item, index) => (
              <span key={index}>{item.label}</span>
            ))}
          </div>

        </section>

        {/* Enhanced Low Stock Alerts */}
        <section className="dashboard-panel stock-panel">

          <div className="panel-heading">
            <div>
              <h3>⚠️ Low Stock Alerts</h3>
              <p>Materials requiring attention</p>
            </div>

            <span className="alert-count">
              {lowStock.length} Alerts
            </span>
          </div>

          {lowStock.length === 0 ? (
            <div className="dashboard-empty">
              <span>✅</span>
              <p>No low stock materials found.</p>
            </div>
          ) : (
            <>
              {/* Stock Summary */}
              <div className="stock-summary">

                <div className="stock-summary-item critical-summary">
                  <span className="summary-dot"></span>
                  <span>Critical Stock</span>
                  <strong>{criticalStockCount}</strong>
                </div>

                <div className="stock-summary-item low-summary">
                  <span className="summary-dot"></span>
                  <span>Low Stock</span>
                  <strong>{lowStockCount}</strong>
                </div>

              </div>

              {/* Search and Filter */}
              <div className="stock-controls">

                <div className="stock-search-box">
                  <span>🔍</span>

                  <input
                    type="text"
                    placeholder="Search material name or code..."
                    value={stockSearch}
                    onChange={(e) => {
                      setStockSearch(e.target.value);
                      setShowAllStock(false);
                    }}
                  />

                  {stockSearch && (
                    <button
                      type="button"
                      onClick={() => setStockSearch("")}
                      title="Clear search"
                    >
                      ×
                    </button>
                  )}
                </div>

                <div className="stock-filter-buttons">

                  <button
                    type="button"
                    className={stockFilter === "all" ? "active" : ""}
                    onClick={() => {
                      setStockFilter("all");
                      setShowAllStock(false);
                    }}
                  >
                    All ({lowStock.length})
                  </button>

                  <button
                    type="button"
                    className={stockFilter === "critical" ? "active" : ""}
                    onClick={() => {
                      setStockFilter("critical");
                      setShowAllStock(false);
                    }}
                  >
                    Critical ({criticalStockCount})
                  </button>

                  <button
                    type="button"
                    className={stockFilter === "low" ? "active" : ""}
                    onClick={() => {
                      setStockFilter("low");
                      setShowAllStock(false);
                    }}
                  >
                    Low ({lowStockCount})
                  </button>

                </div>
              </div>

              {/* Material List */}
              {filteredLowStock.length === 0 ? (
                <div className="stock-no-results">
                  <span>🔎</span>
                  <p>No matching materials found.</p>
                  <small>Try another search or filter.</small>
                </div>
              ) : (
                <>
                  <div className="stock-list">

                    {visibleLowStock.map((item) => {
                      const severity = getStockSeverity(item);
                      const percentage = getStockPercentage(item);

                      return (
                        <div className="stock-row" key={item.id}>

                          <div className="stock-icon">
                            📦
                          </div>

                          <div className="stock-details">

                            <div className="stock-name">
                              <strong>{item.material_name}</strong>
                              <small>{item.material_code}</small>
                            </div>

                            <div className="stock-progress-info">
                              <span>
                                Available:{" "}
                                <strong>
                                  {Number(item.available_quantity || 0)} {item.unit}
                                </strong>
                              </span>

                              <span>
                                Minimum:{" "}
                                {Number(item.minimum_quantity || 0)} {item.unit}
                              </span>
                            </div>

                            <div className="stock-progress-track">
                              <div
                                className={`stock-progress-fill ${severity}`}
                                style={{ width: `${percentage}%` }}
                              ></div>
                            </div>

                          </div>

                          <span className={`stock-badge ${severity}`}>
                            {severity === "critical" ? "Critical" : "Low Stock"}
                          </span>

                        </div>
                      );
                    })}

                  </div>

                  {/* View All / Show Less */}
                  {filteredLowStock.length > 5 && (
                    <div className="stock-view-actions">

                      <span>
                        Showing {visibleLowStock.length} of {filteredLowStock.length} materials
                      </span>

                      <button
                        type="button"
                        onClick={() => setShowAllStock(!showAllStock)}
                      >
                        {showAllStock ? "Show Less ↑" : "View All ↓"}
                      </button>

                    </div>
                  )}
                </>
              )}
            </>
          )}

        </section>

      </div>

      {/* Production Status and Recent Activity */}
      <div className="dashboard-bottom-grid">

        {/* Interactive Production Status */}
        <section className="dashboard-panel status-panel">

          <div className="panel-heading">
            <div>
              <h3>🎯 Production Status</h3>
              <p>Click a status to view its production plans</p>
            </div>
          </div>

          <div className="status-content">

            <div
              className="status-donut"
              style={{
                background: `conic-gradient(
                  #2878e8 0% ${totalPlans ? (completed / totalPlans) * 100 : 0}%,
                  #20bd75 ${totalPlans ? (completed / totalPlans) * 100 : 0}% ${totalPlans ? ((completed + inProgress) / totalPlans) * 100 : 0}%,
                  #ff9e28 ${totalPlans ? ((completed + inProgress) / totalPlans) * 100 : 0}% 100%
                )`,
              }}
            >
              <div>
                <strong>{completedPercent}%</strong>
                <small>Completed</small>
              </div>
            </div>

            <div className="status-legend">

              <button
                type="button"
                className={`status-legend-btn completed-btn ${
                  activeStatus === "completed" ? "selected" : ""
                }`}
                onClick={() => setActiveStatus("completed")}
              >
                <i className="legend-blue"></i>
                <span>Completed</span>
                <strong>{completed}</strong>
              </button>

              <button
                type="button"
                className={`status-legend-btn progress-btn ${
                  activeStatus === "in_progress" ? "selected" : ""
                }`}
                onClick={() => setActiveStatus("in_progress")}
              >
                <i className="legend-green"></i>
                <span>In Progress</span>
                <strong>{inProgress}</strong>
              </button>

              <button
                type="button"
                className={`status-legend-btn planned-btn ${
                  activeStatus === "planned" ? "selected" : ""
                }`}
                onClick={() => setActiveStatus("planned")}
              >
                <i className="legend-orange"></i>
                <span>Planned</span>
                <strong>{planned}</strong>
              </button>

            </div>

          </div>

          {/* Selected Status Plan Details */}
          {activeStatus && (
            <div className="status-plan-details">

              <div className="status-details-heading">
                <div>
                  <h4>{getStatusLabel(activeStatus)} Plans</h4>
                  <p>
                    {selectedPlans.length} production plan(s) found
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveStatus(null)}
                  className="status-clear-btn"
                >
                  Clear
                </button>
              </div>

              {selectedPlans.length === 0 ? (
                <div className="status-no-plans">
                  No {getStatusLabel(activeStatus).toLowerCase()} plans found.
                </div>
              ) : (
                <div className="status-plan-list">

                  {selectedPlans.map((plan) => (
                    <div className="status-plan-item" key={plan.id}>

                      <div className="status-plan-info">
                        <strong>
                          {plan.model_name ||
                            plan.vehicle_model_name ||
                            plan.model_code ||
                            `Production Plan #${plan.id}`}
                        </strong>

                        <small>
                          Plan ID: #{plan.id}
                        </small>
                      </div>

                      <div className="status-plan-quantity">
                        <strong>
                          {Number(plan.target_quantity || 0).toLocaleString("en-IN")}
                        </strong>
                        <small>Target Units</small>
                      </div>

                      <div className="status-plan-date">
                        <strong>
                          {formatPlanDate(plan.production_date)}
                        </strong>
                        <small>Production Date</small>
                      </div>

                      <span className={`status-plan-badge ${activeStatus}`}>
                        {getStatusLabel(activeStatus)}
                      </span>

                    </div>
                  ))}

                </div>
              )}

            </div>
          )}

        </section>

        {/* Recent Activity */}
        <section className="dashboard-panel activity-panel">

          <div className="panel-heading">
            <div>
              <h3>🕒 Recent Activity</h3>
              <p>Latest records from your modules</p>
            </div>
          </div>

          {recentActivities.length === 0 ? (
            <div className="dashboard-empty">
              <span>📝</span>
              <p>No recent activity available.</p>
            </div>
          ) : (
            <div className="activity-list">

              {recentActivities.map((activity, index) => (
                <div
                  className="activity-item"
                  key={`${activity.type}-${index}`}
                >

                  <span className={`activity-dot ${activity.type}`}></span>

                  <div>
                    <strong>{activity.title}</strong>
                    <p>{activity.detail}</p>
                    <small>{formatDate(activity.date)}</small>
                  </div>

                </div>
              ))}

            </div>
          )}

        </section>

        {/* Promo Panel */}
        <section className="dashboard-promo">

          <div>
            <span>AUTOMANUFACT PRO</span>
            <h2>Building a Better Tomorrow</h2>
            <p>Smarter manufacturing. Better production.</p>
          </div>

          <div className="promo-car">🚘</div>

        </section>

      </div>

    </div>
  );
}

export default Dashboard;
