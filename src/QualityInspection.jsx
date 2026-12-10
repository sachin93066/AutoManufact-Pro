
import { useEffect, useState } from "react";
import "./QualityInspection.css";

function QualityInspection() {
  const [productionRecords, setProductionRecords] = useState([]);
  const [inspections, setInspections] = useState([]);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const API_URL = "http://127.0.0.1:5000/api";
  const ACTIVITY_API = `${API_URL}/activity-logs`;

  const getInitialForm = () => ({
    production_record_id: "",
    inspected_quantity: "",
    passed_quantity: "",
    rejected_quantity: "",
    defect_details: "",
    inspection_date: new Date().toISOString().split("T")[0],
  });

  const [formData, setFormData] = useState(getInitialForm());

  // Save activity automatically
  const logActivity = async (activityType, description) => {
    try {
      const response = await fetch(ACTIVITY_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          activity_type: activityType,
          module_name: "Quality Inspection",
          description,
        }),
      });

      if (!response.ok) {
        console.error("Activity log save nahi hua.");
      }
    } catch (error) {
      console.error("Activity Logging Error:", error);
    }
  };

  useEffect(() => {
    fetchProductionRecords();
    fetchInspections();
  }, []);

  const fetchProductionRecords = async () => {
    try {
      const response = await fetch(`${API_URL}/production-records`);
      const data = await response.json();

      if (response.ok) {
        setProductionRecords(data);
      }
    } catch (error) {
      console.error("Production records error:", error);
    }
  };

  const fetchInspections = async () => {
    try {
      const response = await fetch(`${API_URL}/quality-inspections`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to fetch inspections");
      }

      setInspections(data);
    } catch (error) {
      console.error("Quality inspections error:", error);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const resetForm = () => {
    setFormData(getInitialForm());
    setEditingId(null);
    setMessage("");
    setMessageType("");
  };

  // Edit inspection
  const handleEdit = (item) => {
    setEditingId(item.id);

    setFormData({
      production_record_id: String(item.production_record_id),
      inspected_quantity: String(item.inspected_quantity),
      passed_quantity: String(item.passed_quantity),
      rejected_quantity: String(item.rejected_quantity),
      defect_details: item.defect_details || "",
      inspection_date: String(item.inspection_date).slice(0, 10),
    });

    setMessage("");
    setMessageType("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Create or update inspection
  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setMessageType("");

    const inspected = Number(formData.inspected_quantity);
    const passed = Number(formData.passed_quantity);
    const rejected = Number(formData.rejected_quantity);

    if (
      inspected <= 0 ||
      passed < 0 ||
      rejected < 0 ||
      !Number.isInteger(inspected) ||
      !Number.isInteger(passed) ||
      !Number.isInteger(rejected)
    ) {
      setMessage("Please enter valid whole-number quantities.");
      setMessageType("error");
      return;
    }

    if (passed + rejected !== inspected) {
      setMessage(
        "Passed and rejected quantities must equal inspected quantity."
      );
      setMessageType("error");
      return;
    }

    setSaving(true);

    try {
      const isEditing = editingId !== null;

      const url = isEditing
        ? `${API_URL}/quality-inspections/${editingId}`
        : `${API_URL}/quality-inspections`;

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error || "Something went wrong!");
        setMessageType("error");
        return;
      }

      const selectedRecord = productionRecords.find(
        (record) =>
          Number(record.id) === Number(formData.production_record_id)
      );

      const modelName =
        selectedRecord?.model_name || "Unknown Vehicle Model";

      if (isEditing) {
        await logActivity(
          "Update",
          `Quality inspection #${editingId} for ${modelName} was updated. Inspected: ${inspected}, Passed: ${passed}, Rejected: ${rejected}, Date: ${formData.inspection_date}.`
        );
      } else {
        await logActivity(
          "Create",
          `New quality inspection for ${modelName} was created. Production record: #${formData.production_record_id}, Inspected: ${inspected}, Passed: ${passed}, Rejected: ${rejected}, Date: ${formData.inspection_date}.`
        );
      }

      setMessage(
        data.message ||
          (isEditing
            ? "Quality inspection updated successfully!"
            : "Quality inspection saved successfully!")
      );

      setMessageType("success");
      setFormData(getInitialForm());
      setEditingId(null);

      await fetchInspections();

    } catch (error) {
      console.error(error);
      setMessage("Server connection failed!");
      setMessageType("error");
    } finally {
      setSaving(false);
    }
  };

  // Delete inspection
  const handleDelete = async (inspectionId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this quality inspection?"
    );

    if (!confirmDelete) return;

    setMessage("");
    setMessageType("");

    const inspectionToDelete = inspections.find(
      (item) => Number(item.id) === Number(inspectionId)
    );

    try {
      const response = await fetch(
        `${API_URL}/quality-inspections/${inspectionId}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error || "Unable to delete inspection!");
        setMessageType("error");
        return;
      }

      await logActivity(
        "Delete",
        `Quality inspection #${inspectionId} for ${inspectionToDelete?.model_name || "Unknown Vehicle Model"} was deleted. Inspected: ${inspectionToDelete?.inspected_quantity || 0}, Passed: ${inspectionToDelete?.passed_quantity || 0}, Rejected: ${inspectionToDelete?.rejected_quantity || 0}.`
      );

      setMessage(
        data.message || "Quality inspection deleted successfully!"
      );
      setMessageType("success");

      if (editingId === inspectionId) {
        setFormData(getInitialForm());
        setEditingId(null);
      }

      await fetchInspections();

    } catch (error) {
      console.error(error);
      setMessage("Server connection failed!");
      setMessageType("error");
    }
  };

  const totalInspected = inspections.reduce(
    (total, item) => total + Number(item.inspected_quantity || 0),
    0
  );

  const totalPassed = inspections.reduce(
    (total, item) => total + Number(item.passed_quantity || 0),
    0
  );

  const totalRejected = inspections.reduce(
    (total, item) => total + Number(item.rejected_quantity || 0),
    0
  );

  const passRate =
    totalInspected > 0
      ? ((totalPassed / totalInspected) * 100).toFixed(1)
      : "0.0";

  const getStatusClass = (status) => {
    const value = String(status || "").toLowerCase();

    if (value === "passed") return "passed";
    if (value === "failed") return "failed";
    if (value === "rework") return "rework";

    return "unknown";
  };

  return (
    <div className="quality-page">

      {/* Heading */}

      <div className="quality-heading">
        <div>
          <span className="quality-eyebrow">
            QUALITY ASSURANCE DEPARTMENT
          </span>
          <h1>Quality Inspection</h1>
          <p>
            Inspect vehicles, monitor defects and maintain manufacturing quality.
          </p>
        </div>

        <div className="quality-heading-icon">🔍</div>
      </div>

      {/* Statistics */}

      <div className="quality-stats">

        <div className="quality-stat-card">
          <div className="quality-stat-icon blue">📋</div>
          <div>
            <span>Total Inspections</span>
            <h2>{inspections.length}</h2>
            <small>Inspection records</small>
          </div>
        </div>

        <div className="quality-stat-card">
          <div className="quality-stat-icon green">✓</div>
          <div>
            <span>Passed Quantity</span>
            <h2>{totalPassed.toLocaleString("en-IN")}</h2>
            <small>Vehicles passed</small>
          </div>
        </div>

        <div className="quality-stat-card">
          <div className="quality-stat-icon red">✕</div>
          <div>
            <span>Rejected Quantity</span>
            <h2>{totalRejected.toLocaleString("en-IN")}</h2>
            <small>Vehicles rejected</small>
          </div>
        </div>

        <div className="quality-stat-card">
          <div className="quality-stat-icon purple">%</div>
          <div>
            <span>Quality Pass Rate</span>
            <h2>{passRate}%</h2>
            <small>Overall inspection rate</small>
          </div>
        </div>

      </div>

      {/* Inspection Form */}

      <div className="quality-panel">

        <div className="quality-panel-header">
          <div>
            <h2>
              {editingId ? "Edit Quality Inspection" : "Create Quality Inspection"}
            </h2>
            <p>
              {editingId
                ? "Update vehicle inspection and quality test results."
                : "Enter vehicle inspection and quality test results."}
            </p>
          </div>

          <span className="quality-plus">
            {editingId ? "✏️" : "＋"}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="quality-form">

          <div className="quality-form-grid">

            <div className="quality-field">
              <label>Production Record <span>*</span></label>

              <select
                name="production_record_id"
                value={formData.production_record_id}
                onChange={handleChange}
                required
              >
                <option value="">Select Production Record</option>

                {productionRecords.map((record) => (
                  <option key={record.id} value={record.id}>
                    Record #{record.id}
                    {record.model_name ? ` - ${record.model_name}` : ""}
                    {record.produced_quantity != null
                      ? ` (${record.produced_quantity} Units)`
                      : ""}
                  </option>
                ))}
              </select>

              <small>Select the production batch for inspection.</small>
            </div>

            <div className="quality-field">
              <label>Inspection Date <span>*</span></label>

              <input
                type="date"
                name="inspection_date"
                value={formData.inspection_date}
                onChange={handleChange}
                required
              />

              <small>Date of quality inspection.</small>
            </div>

            <div className="quality-field">
              <label>Inspected Quantity <span>*</span></label>

              <input
                type="number"
                name="inspected_quantity"
                min="1"
                step="1"
                value={formData.inspected_quantity}
                onChange={handleChange}
                placeholder="Enter inspected quantity"
                required
              />
            </div>

            <div className="quality-field">
              <label>Passed Quantity <span>*</span></label>

              <input
                type="number"
                name="passed_quantity"
                min="0"
                step="1"
                value={formData.passed_quantity}
                onChange={handleChange}
                placeholder="Enter passed quantity"
                required
              />
            </div>

            <div className="quality-field">
              <label>Rejected Quantity <span>*</span></label>

              <input
                type="number"
                name="rejected_quantity"
                min="0"
                step="1"
                value={formData.rejected_quantity}
                onChange={handleChange}
                placeholder="Enter rejected quantity"
                required
              />
            </div>

            <div className="quality-field full-width">
              <label>Defect Details</label>

              <textarea
                name="defect_details"
                value={formData.defect_details}
                onChange={handleChange}
                placeholder="Describe any defects found during inspection..."
                rows="3"
              />

              <small>Describe the issues found, if any.</small>
            </div>

          </div>

          {message && (
            <div className={`quality-message ${messageType}`}>
              {messageType === "success" ? "✓ " : "⚠ "}
              {message}
            </div>
          )}

          <div className="quality-form-actions">

            <button
              type="button"
              className="quality-reset-btn"
              onClick={resetForm}
            >
              {editingId ? "Cancel Edit" : "Reset Form"}
            </button>

            <button
              type="submit"
              className="quality-submit-btn"
              disabled={saving}
            >
              {saving
                ? "Please Wait..."
                : editingId
                  ? "Update Inspection →"
                  : "Save Inspection →"}
            </button>

          </div>

        </form>
      </div>

      {/* Inspection History */}

      <div className="quality-panel">

        <div className="quality-panel-header">
          <div>
            <h2>Quality Inspection History</h2>
            <p>Review inspection results and vehicle quality status.</p>
          </div>

          <span className="quality-record-count">
            {inspections.length} Records
          </span>
        </div>

        {inspections.length === 0 ? (

          <div className="quality-empty">
            <span>🔍</span>
            <h3>No Inspection Records Found</h3>
            <p>Saved quality inspection records will appear here.</p>
          </div>

        ) : (

          <div className="quality-table-wrapper">
            <table className="quality-table">

              <thead>
                <tr>
                  <th>Inspection ID</th>
                  <th>Vehicle Model</th>
                  <th>Inspected</th>
                  <th>Passed</th>
                  <th>Rejected</th>
                  <th>Inspection Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {inspections.map((item) => (
                  <tr key={item.id}>

                    <td><strong>#{item.id}</strong></td>

                    <td><strong>{item.model_name || "—"}</strong></td>

                    <td>{item.inspected_quantity}</td>

                    <td>
                      <span className="quality-passed">
                        {item.passed_quantity}
                      </span>
                    </td>

                    <td>
                      <span className="quality-rejected">
                        {item.rejected_quantity}
                      </span>
                    </td>

                    <td>
                      {String(item.inspection_date || "").slice(0, 10)}
                    </td>

                    <td>
                      <span
                        className={`quality-status ${getStatusClass(item.status)}`}
                      >
                        {item.status || "Unknown"}
                      </span>
                    </td>

                    <td>
                      <div style={{
                        display: "flex",
                        gap: "8px",
                        alignItems: "center"
                      }}>
                        <button
                          type="button"
                          onClick={() => handleEdit(item)}
                          style={{
                            padding: "7px 12px",
                            border: "none",
                            borderRadius: "6px",
                            background: "#e8f0fe",
                            color: "#2563eb",
                            cursor: "pointer",
                            fontWeight: "600"
                          }}
                        >
                          ✏️ Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          style={{
                            padding: "7px 12px",
                            border: "none",
                            borderRadius: "6px",
                            background: "#fee2e2",
                            color: "#dc2626",
                            cursor: "pointer",
                            fontWeight: "600"
                          }}
                        >
                          🗑 Delete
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

export default QualityInspection;
