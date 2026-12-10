
import { useEffect, useState } from "react";
import "./VehicleModels.css";

const API_URL = "http://127.0.0.1:5000/api/vehicle-models";
const ACTIVITY_API = "http://127.0.0.1:5000/api/activity-logs";

const initialForm = {
  model_name: "",
  model_code: "",
  description: "",
};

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
        module_name: "Vehicle Models",
        description: description,
      }),
    });

    if (!response.ok) {
      console.error("Activity log save nahi hua.");
    }
  } catch (error) {
    console.error("Activity Logging Error:", error);
  }
};

function VehicleModels() {
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [formData, setFormData] = useState(initialForm);

  const fetchModels = async () => {
    try {
      const response = await fetch(API_URL);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load vehicle models");
      }

      setModels(Array.isArray(data) ? data : []);
    } catch (err) {
      setError("Vehicle models load nahi ho paaye.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchModels();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const resetForm = () => {
    setFormData(initialForm);
    setEditingId(null);
  };

  const handleEdit = (model) => {
    setEditingId(model.id);

    setFormData({
      model_name: model.model_name,
      model_code: model.model_code,
      description: model.description || "",
    });

    setMessage("");
    setError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    setSaving(true);

    const isEditing = Boolean(editingId);

    try {
      const response = await fetch(
        isEditing ? `${API_URL}/${editingId}` : API_URL,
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
        throw new Error(data.error || "Operation failed");
      }

      // Save activity after successful operation
      if (isEditing) {
        await logActivity(
          "Update",
          `Vehicle model "${formData.model_name}" (${formData.model_code}) was updated.`
        );
      } else {
        await logActivity(
          "Create",
          `New vehicle model "${formData.model_name}" (${formData.model_code}) was added.`
        );
      }

      setMessage(data.message);
      resetForm();
      await fetchModels();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this vehicle model?"
    );

    if (!confirmDelete) return;

    setMessage("");
    setError("");

    const selectedModel = models.find((model) => model.id === id);

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Vehicle model delete nahi hua");
      }

      // Save activity after successful deletion
      if (selectedModel) {
        await logActivity(
          "Delete",
          `Vehicle model "${selectedModel.model_name}" (${selectedModel.model_code}) was deleted.`
        );
      }

      setMessage(data.message);

      if (editingId === id) {
        resetForm();
      }

      await fetchModels();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="vehicle-message">
        <div className="vehicle-spinner"></div>
        <p>Loading Vehicle Models...</p>
      </div>
    );
  }

  return (
    <div className="vehicle-container">
      <div className="vehicle-header">
        <div>
          <span className="vehicle-eyebrow">MASTER DATA</span>
          <h2>Vehicle Models</h2>
          <p>Manage all registered automobile models in your company.</p>
        </div>

        <div className="vehicle-header-icon">🚘</div>
      </div>

      <div className="vehicle-stats">
        <div className="vehicle-stat-card">
          <div className="vehicle-stat-icon">🚗</div>
          <div>
            <span>Total Models</span>
            <h3>{models.length}</h3>
          </div>
        </div>

        <div className="vehicle-stat-card">
          <div className="vehicle-stat-icon">📋</div>
          <div>
            <span>Registered Vehicles</span>
            <h3>{models.length}</h3>
          </div>
        </div>
      </div>

      <div className="vehicle-form-section">
        <h3>{editingId ? "Edit Vehicle Model" : "Add New Car Model"}</h3>
        <p>
          {editingId
            ? "Update the selected car model details."
            : "Enter the details of a new automobile model."}
        </p>

        {message && <div className="vehicle-success">{message}</div>}
        {error && <div className="vehicle-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="vehicle-form-grid">
            <div className="vehicle-field">
              <label>Model Name</label>
              <input
                type="text"
                name="model_name"
                value={formData.model_name}
                onChange={handleChange}
                placeholder="e.g. Swift"
                required
              />
            </div>

            <div className="vehicle-field">
              <label>Model Code</label>
              <input
                type="text"
                name="model_code"
                value={formData.model_code}
                onChange={handleChange}
                placeholder="e.g. SWF-001"
                required
              />
            </div>

            <div className="vehicle-field vehicle-description-field">
              <label>Description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Enter car model description"
                rows="3"
              />
            </div>
          </div>

          <button
            type="submit"
            className="vehicle-submit-btn"
            disabled={saving}
          >
            {saving
              ? "Saving..."
              : editingId
              ? "Update Vehicle Model"
              : "Add Vehicle Model"}
          </button>

          {editingId && (
            <button
              type="button"
              className="vehicle-cancel-btn"
              onClick={resetForm}
              disabled={saving}
            >
              Cancel Edit
            </button>
          )}
        </form>
      </div>

      <div className="vehicle-section">
        <div className="vehicle-section-heading">
          <div>
            <h3>Registered Models</h3>
            <p>All available vehicle models</p>
          </div>

          <span className="vehicle-count">{models.length} Models</span>
        </div>

        {models.length === 0 ? (
          <div className="vehicle-empty">
            <div>🚘</div>
            <h3>No Vehicle Models Found</h3>
            <p>Add your first car model using the form above.</p>
          </div>
        ) : (
          <div className="vehicle-grid">
            {models.map((model) => (
              <div className="vehicle-card" key={model.id}>
                <div className="vehicle-card-top">
                  <div className="vehicle-car-icon">🚙</div>
                  <span className="vehicle-active-badge">Registered</span>
                </div>

                <h3>{model.model_name}</h3>

                <span className="vehicle-code">
                  {model.model_code}
                </span>

                <div className="vehicle-card-divider"></div>

                <div className="vehicle-description">
                  <span>Description</span>
                  <p>
                    {model.description || "No description available"}
                  </p>
                </div>

                <div className="vehicle-action-buttons">
                  <button
                    type="button"
                    className="vehicle-edit-btn"
                    onClick={() => handleEdit(model)}
                  >
                    ✏️ Edit
                  </button>

                  <button
                    type="button"
                    className="vehicle-delete-btn"
                    onClick={() => handleDelete(model.id)}
                  >
                    🗑️ Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default VehicleModels;
