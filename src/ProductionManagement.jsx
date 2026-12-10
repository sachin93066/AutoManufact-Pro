
import { useEffect, useState } from "react";
import "./ProductionManagement.css";

function ProductionManagement() {
  const [plans, setPlans] = useState([]);
  const [records, setRecords] = useState([]);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [editingRecordId, setEditingRecordId] = useState(null);
  const [saving, setSaving] = useState(false);

  const initialFormData = {
    production_plan_id: "",
    produced_quantity: "",
    production_date: "",
    shift: "morning",
    remarks: ""
  };

  const [formData, setFormData] = useState(initialFormData);

  const PLANS_URL = "http://127.0.0.1:5000/api/production-plans";
  const RECORDS_URL = "http://127.0.0.1:5000/api/production-records";
  const ACTIVITY_API = "http://127.0.0.1:5000/api/activity-logs";

  // Save activity automatically
  const logActivity = async (activityType, description) => {
    try {
      const response = await fetch(ACTIVITY_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          activity_type: activityType,
          module_name: "Production Management",
          description
        })
      });

      if (!response.ok) {
        console.error("Activity log save nahi hua.");
      }
    } catch (error) {
      console.error("Activity Logging Error:", error);
    }
  };

  useEffect(() => {
    fetch(PLANS_URL)
      .then((res) => res.json())
      .then((data) => setPlans(data))
      .catch((error) => console.error(error));

    fetchRecords();
  }, []);

  const fetchRecords = async () => {
    try {
      const response = await fetch(RECORDS_URL);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to fetch records");
      }

      setRecords(data);
    } catch (error) {
      console.error("Error fetching records:", error);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const resetForm = () => {
    setFormData(initialFormData);
    setEditingRecordId(null);
    setMessage("");
    setMessageType("");
  };

  // Get selected production plan details
  const getPlanDetails = (planId) => {
    return plans.find(
      (plan) => Number(plan.id) === Number(planId)
    );
  };

  // Edit Production Record
  const handleEdit = (record) => {
    setEditingRecordId(record.id);

    setFormData({
      production_plan_id: String(record.production_plan_id),
      produced_quantity: String(record.produced_quantity),
      production_date: String(record.production_date).slice(0, 10),
      shift: record.shift,
      remarks: record.remarks || ""
    });

    setMessage("");
    setMessageType("");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  // Save or Update Production Record
  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setMessageType("");
    setSaving(true);

    try {
      const isEditing = editingRecordId !== null;

      const url = isEditing
        ? `${RECORDS_URL}/${editingRecordId}`
        : RECORDS_URL;

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error || "Something went wrong!");
        setMessageType("error");
        return;
      }

      const selectedPlan = getPlanDetails(formData.production_plan_id);
      const modelName = selectedPlan?.model_name || "Unknown Vehicle Model";

      if (isEditing) {
        await logActivity(
          "Update",
          `Production record #${editingRecordId} for ${modelName} was updated. Produced quantity: ${formData.produced_quantity}, Date: ${formData.production_date}, Shift: ${formData.shift}.`
        );
      } else {
        await logActivity(
          "Create",
          `New production record for ${modelName} was created. Produced quantity: ${formData.produced_quantity}, Date: ${formData.production_date}, Shift: ${formData.shift}.`
        );
      }

      setMessage(
        data.message ||
        (isEditing
          ? "Production record updated successfully!"
          : "Production record saved successfully!")
      );

      setMessageType("success");

      setFormData(initialFormData);
      setEditingRecordId(null);

      await fetchRecords();

    } catch (error) {
      setMessage("Server connection failed!");
      setMessageType("error");
    } finally {
      setSaving(false);
    }
  };

  // Delete Production Record
  const handleDelete = async (recordId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this production record?"
    );

    if (!confirmDelete) return;

    setMessage("");
    setMessageType("");

    const recordToDelete = records.find(
      (record) => Number(record.id) === Number(recordId)
    );

    try {
      const response = await fetch(`${RECORDS_URL}/${recordId}`, {
        method: "DELETE"
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error || "Unable to delete production record!");
        setMessageType("error");
        return;
      }

      await logActivity(
        "Delete",
        `Production record #${recordId} for ${recordToDelete?.model_name || "Unknown Vehicle Model"} was deleted. Produced quantity: ${recordToDelete?.produced_quantity || 0}.`
      );

      setMessage(
        data.message || "Production record deleted successfully!"
      );
      setMessageType("success");

      if (editingRecordId === recordId) {
        setFormData(initialFormData);
        setEditingRecordId(null);
      }

      await fetchRecords();

    } catch (error) {
      setMessage("Server connection failed!");
      setMessageType("error");
    }
  };

  const totalProduction = records.reduce(
    (total, record) => total + Number(record.produced_quantity || 0),
    0
  );

  const morningCount = records.filter(
    (record) => record.shift === "morning"
  ).length;

  const eveningCount = records.filter(
    (record) => record.shift === "evening"
  ).length;

  return (
    <div className="production-page">

      <div className="production-heading">
        <div>
          <span className="production-eyebrow">
            MANUFACTURING OPERATIONS
          </span>
          <h1>Production Management</h1>
          <p>Record, manage and monitor daily vehicle production.</p>
        </div>

        <div className="production-heading-icon">🏭</div>
      </div>

      {/* Statistics */}

      <div className="production-stats">

        <div className="production-stat-card">
          <div className="stat-icon blue">📋</div>
          <div>
            <span>Total Records</span>
            <h2>{records.length}</h2>
            <small>Production entries</small>
          </div>
        </div>

        <div className="production-stat-card">
          <div className="stat-icon green">🚗</div>
          <div>
            <span>Total Production</span>
            <h2>{totalProduction.toLocaleString("en-IN")}</h2>
            <small>Vehicles produced</small>
          </div>
        </div>

        <div className="production-stat-card">
          <div className="stat-icon orange">☀️</div>
          <div>
            <span>Morning Shift</span>
            <h2>{morningCount}</h2>
            <small>Production records</small>
          </div>
        </div>

        <div className="production-stat-card">
          <div className="stat-icon purple">🌆</div>
          <div>
            <span>Evening Shift</span>
            <h2>{eveningCount}</h2>
            <small>Production records</small>
          </div>
        </div>

      </div>

      {/* Production Form */}

      <div className="production-panel">

        <div className="production-panel-header">
          <div>
            <h2>
              {editingRecordId
                ? "Edit Production Record"
                : "Create Production Record"}
            </h2>

            <p>
              {editingRecordId
                ? "Update production details below."
                : "Enter daily manufacturing details below."}
            </p>
          </div>

          <span className="panel-icon">
            {editingRecordId ? "✏️" : "＋"}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="production-form">

          <div className="production-form-grid">

            <div className="production-field">
              <label>Production Plan <span>*</span></label>

              <select
                name="production_plan_id"
                value={formData.production_plan_id}
                onChange={handleChange}
                required
              >
                <option value="">Select Production Plan</option>

                {plans.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.model_name} - Target: {plan.target_quantity}
                  </option>
                ))}
              </select>
            </div>

            <div className="production-field">
              <label>Produced Quantity <span>*</span></label>

              <input
                type="number"
                name="produced_quantity"
                min="0"
                value={formData.produced_quantity}
                onChange={handleChange}
                placeholder="Enter produced quantity"
                required
              />
            </div>

            <div className="production-field">
              <label>Production Date <span>*</span></label>

              <input
                type="date"
                name="production_date"
                value={formData.production_date}
                onChange={handleChange}
                required
              />
            </div>

            <div className="production-field">
              <label>Production Shift <span>*</span></label>

              <select
                name="shift"
                value={formData.shift}
                onChange={handleChange}
                required
              >
                <option value="morning">Morning Shift</option>
                <option value="evening">Evening Shift</option>
                <option value="night">Night Shift</option>
              </select>
            </div>

            <div className="production-field full-width">
              <label>Production Remarks</label>

              <textarea
                name="remarks"
                value={formData.remarks}
                onChange={handleChange}
                placeholder="Enter production notes or remarks..."
                rows="3"
              />
            </div>

          </div>

          {message && (
            <div className={`production-message ${messageType}`}>
              {messageType === "success" ? "✓ " : "⚠ "}
              {message}
            </div>
          )}

          <div className="production-form-actions">

            <button
              type="button"
              className="production-reset-btn"
              onClick={resetForm}
            >
              {editingRecordId ? "Cancel Edit" : "Reset Form"}
            </button>

            <button
              type="submit"
              className="production-submit-btn"
              disabled={saving}
            >
              {saving
                ? "Please Wait..."
                : editingRecordId
                  ? "Update Production Record →"
                  : "Save Production Record →"}
            </button>

          </div>

        </form>
      </div>

      {/* Production Records */}

      <div className="production-panel records-panel">

        <div className="production-panel-header">
          <div>
            <h2>Daily Production Records</h2>
            <p>View all recorded manufacturing activities.</p>
          </div>

          <span className="record-count">
            {records.length} Records
          </span>
        </div>

        {records.length === 0 ? (
          <div className="production-empty">
            <span>📋</span>
            <h3>No Production Records Found</h3>
            <p>Production records will appear here after saving.</p>
          </div>
        ) : (
          <div className="production-table-wrapper">

            <table className="production-table">

              <thead>
                <tr>
                  <th>Record ID</th>
                  <th>Vehicle Model</th>
                  <th>Produced Quantity</th>
                  <th>Production Date</th>
                  <th>Shift</th>
                  <th>Remarks</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {records.map((record) => (
                  <tr key={record.id}>

                    <td>
                      <strong>#{record.id}</strong>
                    </td>

                    <td>
                      <strong>{record.model_name}</strong>
                    </td>

                    <td>
                      <span className="quantity-badge">
                        {record.produced_quantity} Units
                      </span>
                    </td>

                    <td>
                      {String(record.production_date).slice(0, 10)}
                    </td>

                    <td>
                      <span className={`shift-badge ${record.shift}`}>
                        {record.shift}
                      </span>
                    </td>

                    <td>{record.remarks || "—"}</td>

                    <td>
                      <div style={{
                        display: "flex",
                        gap: "8px",
                        alignItems: "center"
                      }}>
                        <button
                          type="button"
                          onClick={() => handleEdit(record)}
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
                          onClick={() => handleDelete(record.id)}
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

export default ProductionManagement;
