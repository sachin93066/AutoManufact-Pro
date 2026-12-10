
import { useEffect, useState } from "react";
import "./RawMaterialManagement.css";

const API_URL = "http://127.0.0.1:5000/api/raw-materials";
const ACTIVITY_API = "http://127.0.0.1:5000/api/activity-logs";

const initialForm = {
  material_name: "",
  material_code: "",
  unit: "Kg",
  available_quantity: "",
  minimum_quantity: "",
};

function RawMaterialManagement() {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [formData, setFormData] = useState(initialForm);

  // Automatic Activity Logging
  const logActivity = async (activityType, description) => {
    try {
      const response = await fetch(ACTIVITY_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          activity_type: activityType,
          module_name: "Raw Material Management",
          description,
        }),
      });

      if (!response.ok) {
        console.error("Activity log save nahi hua.");
      }
    } catch (err) {
      console.error("Activity Logging Error:", err);
    }
  };

  const fetchMaterials = async () => {
    try {
      const response = await fetch(API_URL);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to load materials");
      }

      setMaterials(data);
    } catch (err) {
      setError("Materials load nahi ho paaye. Backend check karo.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMaterials();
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

  const handleEdit = (item) => {
    setEditingId(item.id);

    setFormData({
      material_name: item.material_name,
      material_code: item.material_code,
      unit: item.unit,
      available_quantity: item.available_quantity,
      minimum_quantity: item.minimum_quantity,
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

    // Save operation se pehle details preserve kar rahe hain
    const isEditing = editingId !== null;
    const currentId = editingId;
    const materialName = formData.material_name;
    const materialCode = formData.material_code;
    const unit = formData.unit;
    const availableQuantity = formData.available_quantity;
    const minimumQuantity = formData.minimum_quantity;

    try {
      const response = await fetch(
        isEditing ? `${API_URL}/${currentId}` : API_URL,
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

      setMessage(data.message);

      if (isEditing) {
        await logActivity(
          "Update",
          `Raw material "${materialName}" (${materialCode}) was updated. Available quantity: ${availableQuantity} ${unit}, Minimum quantity: ${minimumQuantity} ${unit}.`
        );
      } else {
        await logActivity(
          "Create",
          `New raw material "${materialName}" (${materialCode}) was added. Available quantity: ${availableQuantity} ${unit}, Minimum quantity: ${minimumQuantity} ${unit}.`
        );
      }

      resetForm();
      await fetchMaterials();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this raw material?"
    );

    if (!confirmDelete) return;

    setMessage("");
    setError("");

    // Delete se pehle material ki details nikal rahe hain
    const material = materials.find((item) => item.id === id);

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Material delete nahi hua");
      }

      setMessage(data.message);

      if (material) {
        await logActivity(
          "Delete",
          `Raw material "${material.material_name}" (${material.material_code}) was deleted. Available quantity: ${material.available_quantity} ${material.unit}, Minimum quantity: ${material.minimum_quantity} ${material.unit}.`
        );
      }

      if (editingId === id) {
        resetForm();
      }

      await fetchMaterials();
    } catch (err) {
      setError(err.message);
    }
  };

  const totalStock = materials.reduce(
    (total, item) => total + Number(item.available_quantity || 0),
    0
  );

  const lowStock = materials.filter(
    (item) =>
      Number(item.available_quantity) <= Number(item.minimum_quantity)
  ).length;

  return (
    <div className="raw-container">
      <div className="raw-header">
        <div>
          <span className="raw-eyebrow">INVENTORY CONTROL</span>
          <h2>Raw Material Management</h2>
          <p>Manage and monitor manufacturing raw materials.</p>
        </div>
        <div className="raw-header-icon">📦</div>
      </div>

      <div className="raw-stats">
        <div className="raw-stat-card">
          <span>Total Materials</span>
          <h3>{materials.length}</h3>
        </div>

        <div className="raw-stat-card">
          <span>Available Stock</span>
          <h3>{totalStock.toLocaleString("en-IN")}</h3>
        </div>

        <div className="raw-stat-card">
          <span>Low Stock Alerts</span>
          <h3>{lowStock}</h3>
        </div>
      </div>

      <div className="raw-form-section">
        <h3>{editingId ? "Edit Raw Material" : "Add New Raw Material"}</h3>

        <p>
          {editingId
            ? "Update the selected material details."
            : "Enter the details of the new material."}
        </p>

        {message && <div className="raw-success">{message}</div>}
        {error && <div className="raw-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="raw-form-grid">
            <div className="raw-field">
              <label>Material Name</label>
              <input
                name="material_name"
                value={formData.material_name}
                onChange={handleChange}
                placeholder="e.g. Steel"
                required
              />
            </div>

            <div className="raw-field">
              <label>Material Code</label>
              <input
                name="material_code"
                value={formData.material_code}
                onChange={handleChange}
                placeholder="e.g. RM-001"
                required
              />
            </div>

            <div className="raw-field">
              <label>Unit</label>
              <select
                name="unit"
                value={formData.unit}
                onChange={handleChange}
                required
              >
                <option value="Kg">Kg</option>
                <option value="Pieces">Pieces</option>
                <option value="Meter">Meter</option>
                <option value="Liter">Liter</option>
                <option value="Set">Set</option>
              </select>
            </div>

            <div className="raw-field">
              <label>Available Quantity</label>
              <input
                type="number"
                min="0"
                step="0.01"
                name="available_quantity"
                value={formData.available_quantity}
                onChange={handleChange}
                placeholder="Enter quantity"
                required
              />
            </div>

            <div className="raw-field">
              <label>Minimum Quantity</label>
              <input
                type="number"
                min="0"
                step="0.01"
                name="minimum_quantity"
                value={formData.minimum_quantity}
                onChange={handleChange}
                placeholder="Enter minimum stock"
                required
              />
            </div>
          </div>

          <button className="raw-submit-btn" disabled={saving}>
            {saving
              ? "Saving..."
              : editingId
              ? "Update Raw Material"
              : "Add Raw Material"}
          </button>

          {editingId && (
            <button
              type="button"
              className="raw-submit-btn"
              onClick={resetForm}
              disabled={saving}
              style={{ marginLeft: "10px" }}
            >
              Cancel Edit
            </button>
          )}
        </form>
      </div>

      <div className="raw-table-section">
        <div className="raw-table-heading">
          <div>
            <h3>Raw Material Inventory</h3>
            <p>All registered materials and their stock details.</p>
          </div>

          <span>{materials.length} Materials</span>
        </div>

        {loading ? (
          <p className="raw-loading">Loading materials...</p>
        ) : materials.length === 0 ? (
          <p className="raw-empty">No raw materials added yet.</p>
        ) : (
          <div className="raw-table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Material Name</th>
                  <th>Material Code</th>
                  <th>Unit</th>
                  <th>Available Quantity</th>
                  <th>Minimum Quantity</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {materials.map((item) => {
                  const isLow =
                    Number(item.available_quantity) <=
                    Number(item.minimum_quantity);

                  return (
                    <tr key={item.id}>
                      <td>{item.id}</td>
                      <td>{item.material_name}</td>
                      <td>{item.material_code}</td>
                      <td>{item.unit}</td>
                      <td>{item.available_quantity}</td>
                      <td>{item.minimum_quantity}</td>

                      <td>
                        <span className={isLow ? "raw-low" : "raw-good"}>
                          {isLow ? "Low Stock" : "In Stock"}
                        </span>
                      </td>

                      <td>
                        <div className="raw-action-buttons">
                          <button
                            type="button"
                            className="raw-edit-btn"
                            onClick={() => handleEdit(item)}
                          >
                            ✏️ Edit
                          </button>

                          <button
                            type="button"
                            className="raw-delete-btn"
                            onClick={() => handleDelete(item.id)}
                          >
                            🗑️ Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default RawMaterialManagement;
