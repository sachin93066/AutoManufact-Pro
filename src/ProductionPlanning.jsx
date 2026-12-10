
import { useEffect, useState } from "react";
import "./ProductionPlanning.css";

const MODELS_URL = "http://127.0.0.1:5000/api/vehicle-models";
const PLANS_URL = "http://127.0.0.1:5000/api/production-plans";
const ACTIVITY_API = "http://127.0.0.1:5000/api/activity-logs";

// Save activity in database
const logActivity = async (activityType, description) => {
  try {
    const response = await fetch(ACTIVITY_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        activity_type: activityType,
        module_name: "Production Planning",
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

function ProductionPlanning() {
  const [models, setModels] = useState([]);
  const [plans, setPlans] = useState([]);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [editingPlanId, setEditingPlanId] = useState(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    vehicle_model_id: "",
    target_quantity: "",
    production_date: "",
  });

  useEffect(() => {
    fetch(MODELS_URL)
      .then((res) => res.json())
      .then((data) => setModels(data))
      .catch((error) => console.error(error));

    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      const response = await fetch(PLANS_URL);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load plans");
      }

      setPlans(data);
    } catch (error) {
      console.error("Error fetching plans:", error);
    }
  };

  const resetForm = () => {
    setFormData({
      vehicle_model_id: "",
      target_quantity: "",
      production_date: "",
    });

    setEditingPlanId(null);
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // Create or Update Production Plan
  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setMessageType("");
    setSaving(true);

    const isEditing = editingPlanId !== null;

    try {
      const response = await fetch(
        isEditing
          ? `${PLANS_URL}/${editingPlanId}`
          : PLANS_URL,
        {
          method: isEditing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(formData),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error || "Something went wrong!");
        setMessageType("error");
        return;
      }

      // Find selected vehicle model name
      const selectedModel = models.find(
        (model) => String(model.id) === String(formData.vehicle_model_id)
      );

      const modelName = selectedModel
        ? selectedModel.model_name
        : `Model ID ${formData.vehicle_model_id}`;

      // Save activity after successful operation
      if (isEditing) {
        await logActivity(
          "Update",
          `Production plan #${editingPlanId} for ${modelName} was updated. Target quantity: ${formData.target_quantity}, Production date: ${formData.production_date}.`
        );
      } else {
        await logActivity(
          "Create",
          `New production plan for ${modelName} was created. Target quantity: ${formData.target_quantity}, Production date: ${formData.production_date}.`
        );
      }

      setMessage(
        data.message ||
          (isEditing
            ? "Production plan updated successfully!"
            : "Production plan created successfully!")
      );

      setMessageType("success");

      resetForm();
      await fetchPlans();
    } catch (error) {
      setMessage("Server connection failed!");
      setMessageType("error");
    } finally {
      setSaving(false);
    }
  };

  // Load existing plan details into form
  const handleEdit = (plan) => {
    setEditingPlanId(plan.id);

    setFormData({
      vehicle_model_id: String(plan.vehicle_model_id),
      target_quantity: String(plan.target_quantity),
      production_date: String(plan.production_date).slice(0, 10),
    });

    setMessage("");
    setMessageType("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Delete Production Plan
  const handleDelete = async (planId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this production plan?"
    );

    if (!confirmDelete) {
      return;
    }

    setMessage("");
    setMessageType("");

    const selectedPlan = plans.find((plan) => plan.id === planId);

    try {
      const response = await fetch(`${PLANS_URL}/${planId}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error || "Unable to delete production plan!");
        setMessageType("error");
        return;
      }

      // Save activity after successful deletion
      if (selectedPlan) {
        await logActivity(
          "Delete",
          `Production plan #${planId} for ${selectedPlan.model_name || "Unknown model"} was deleted. Target quantity: ${selectedPlan.target_quantity}.`
        );
      }

      setMessage(data.message || "Production plan deleted successfully!");
      setMessageType("success");

      if (editingPlanId === planId) {
        resetForm();
      }

      await fetchPlans();
    } catch (error) {
      setMessage("Server connection failed!");
      setMessageType("error");
    }
  };

  const totalTarget = plans.reduce(
    (total, plan) => total + Number(plan.target_quantity || 0),
    0
  );

  const scheduledModels = new Set(
    plans.map((plan) => plan.model_name)
  ).size;

  return (
    <div className="planning-page">
      <div className="planning-heading">
        <div>
          <span className="planning-eyebrow">MANUFACTURING OPERATIONS</span>
          <h1>Production Planning</h1>
          <p>Create, organize and manage automobile production schedules.</p>
        </div>

        <div className="planning-heading-icon">📋</div>
      </div>

      <div className="planning-stats">
        <div className="planning-stat-card">
          <div className="planning-stat-icon blue">📋</div>
          <div>
            <span>Total Plans</span>
            <h2>{plans.length}</h2>
            <small>Created production plans</small>
          </div>
        </div>

        <div className="planning-stat-card">
          <div className="planning-stat-icon green">🚗</div>
          <div>
            <span>Total Target Quantity</span>
            <h2>{totalTarget.toLocaleString("en-IN")}</h2>
            <small>Planned vehicles</small>
          </div>
        </div>

        <div className="planning-stat-card">
          <div className="planning-stat-icon orange">🚘</div>
          <div>
            <span>Available Models</span>
            <h2>{models.length}</h2>
            <small>Vehicle models</small>
          </div>
        </div>

        <div className="planning-stat-card">
          <div className="planning-stat-icon purple">🏭</div>
          <div>
            <span>Scheduled Models</span>
            <h2>{scheduledModels}</h2>
            <small>Models with production plans</small>
          </div>
        </div>
      </div>

      <div className="planning-panel">
        <div className="planning-panel-header">
          <div>
            <h2>
              {editingPlanId
                ? `Edit Production Plan #${editingPlanId}`
                : "Create Production Plan"}
            </h2>

            <p>
              {editingPlanId
                ? "Update the existing production plan details."
                : "Enter vehicle production planning details."}
            </p>
          </div>

          <span className="planning-plus">
            {editingPlanId ? "✏️" : "＋"}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="planning-form">
          <div className="planning-form-grid">
            <div className="planning-field">
              <label>Vehicle Model <span>*</span></label>

              <select
                name="vehicle_model_id"
                value={formData.vehicle_model_id}
                onChange={handleChange}
                required
              >
                <option value="">Select Vehicle Model</option>

                {models.map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.model_name} ({model.model_code})
                  </option>
                ))}
              </select>

              <small>Select the vehicle for production.</small>
            </div>

            <div className="planning-field">
              <label>Target Quantity <span>*</span></label>

              <input
                type="number"
                name="target_quantity"
                min="1"
                value={formData.target_quantity}
                onChange={handleChange}
                placeholder="Enter target quantity"
                required
              />

              <small>Number of vehicles to manufacture.</small>
            </div>

            <div className="planning-field">
              <label>Production Date <span>*</span></label>

              <input
                type="date"
                name="production_date"
                value={formData.production_date}
                onChange={handleChange}
                required
              />

              <small>Scheduled production date.</small>
            </div>
          </div>

          {message && (
            <div className={`planning-message ${messageType}`}>
              {messageType === "success" ? "✓ " : "⚠ "}
              {message}
            </div>
          )}

          <div className="planning-form-actions">
            <button
              type="button"
              className="planning-reset-btn"
              onClick={() => {
                resetForm();
                setMessage("");
                setMessageType("");
              }}
            >
              {editingPlanId ? "Cancel Editing" : "Reset Form"}
            </button>

            <button
              type="submit"
              className="planning-submit-btn"
              disabled={saving}
            >
              {saving
                ? "Please Wait..."
                : editingPlanId
                  ? "Save Changes ✓"
                  : "Create Production Plan →"}
            </button>
          </div>
        </form>
      </div>

      <div className="planning-panel plans-table-panel">
        <div className="planning-panel-header">
          <div>
            <h2>Production Plans</h2>
            <p>Overview of all scheduled vehicle production plans.</p>
          </div>

          <span className="planning-record-count">
            {plans.length} Plans
          </span>
        </div>

        {plans.length === 0 ? (
          <div className="planning-empty">
            <span>📋</span>
            <h3>No Production Plans Found</h3>
            <p>Create your first production plan to see it here.</p>
          </div>
        ) : (
          <div className="planning-table-wrapper">
            <table className="planning-table">
              <thead>
                <tr>
                  <th>Plan ID</th>
                  <th>Vehicle Model</th>
                  <th>Model Code</th>
                  <th>Target Quantity</th>
                  <th>Production Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {plans.map((plan) => (
                  <tr key={plan.id}>
                    <td>
                      <strong>#{plan.id}</strong>
                    </td>

                    <td>
                      <strong>{plan.model_name}</strong>
                    </td>

                    <td>
                      <span className="planning-model-code">
                        {plan.model_code}
                      </span>
                    </td>

                    <td>
                      <span className="planning-quantity">
                        {Number(plan.target_quantity).toLocaleString("en-IN")} Units
                      </span>
                    </td>

                    <td>
                      {String(plan.production_date).slice(0, 10)}
                    </td>

                    <td>
                      <span
                        className={`planning-status ${
                          String(plan.status || "unknown").toLowerCase()
                        }`}
                      >
                        {plan.status || "Unknown"}
                      </span>
                    </td>

                    <td>
                      <div
                        style={{
                          display: "flex",
                          gap: "8px",
                          alignItems: "center",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => handleEdit(plan)}
                          style={{
                            background: "#e8f1ff",
                            color: "#2563eb",
                            border: "1px solid #bfdbfe",
                            padding: "8px 12px",
                            borderRadius: "7px",
                            cursor: "pointer",
                            fontWeight: "600",
                          }}
                        >
                          ✏️ Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(plan.id)}
                          style={{
                            background: "#fff0f0",
                            color: "#dc2626",
                            border: "1px solid #fecaca",
                            padding: "8px 12px",
                            borderRadius: "7px",
                            cursor: "pointer",
                            fontWeight: "600",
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

export default ProductionPlanning;
