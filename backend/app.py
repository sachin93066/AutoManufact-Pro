
from flask import Flask, jsonify, request
from flask_cors import CORS
from werkzeug.security import check_password_hash, generate_password_hash
from itsdangerous import URLSafeTimedSerializer, BadSignature
from functools import wraps
import os

from db import get_db_connection

app = Flask(__name__)
CORS(app)

app.config["SECRET_KEY"] = os.environ.get(
    "SECRET_KEY",
    "automanu-pro-development-secret-change-before-deployment"
)

token_serializer = URLSafeTimedSerializer(app.config["SECRET_KEY"])

# =====================================
# ADMIN AUTHENTICATION
# =====================================

def admin_required(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        connection = None
        cursor = None

        try:
            auth_header = request.headers.get("Authorization", "")

            if not auth_header.startswith("Bearer "):
                return jsonify({
                    "error": "Authentication required!"
                }), 401

            token = auth_header.split(" ", 1)[1].strip()

            if not token:
                return jsonify({
                    "error": "Invalid authentication token!"
                }), 401

            token_data = token_serializer.loads(
                token,
                max_age=8 * 60 * 60
            )

            connection = get_db_connection()
            cursor = connection.cursor(dictionary=True)

            cursor.execute(
                """
                SELECT id, name, username, role
                FROM users
                WHERE id = %s
                """,
                (token_data.get("user_id"),)
            )

            current_user = cursor.fetchone()

            if not current_user:
                return jsonify({
                    "error": "User account not found!"
                }), 401

            if current_user["role"] != "admin":
                return jsonify({
                    "error": "Only Admin can manage employee accounts!"
                }), 403

            request.current_user = current_user

        except BadSignature:
            return jsonify({
                "error": "Invalid or expired login session. Please login again!"
            }), 401

        except Exception as e:
            print("ADMIN AUTHENTICATION ERROR:", repr(e))
            return jsonify({
                "error": "Authentication failed!"
            }), 500

        finally:
            if cursor:
                cursor.close()
            if connection:
                connection.close()

        return func(*args, **kwargs)

    return wrapper

@app.route("/")
def home():
    return jsonify({
        "message": "AutoManufact Pro API is running!"
    })


@app.route("/api/test-db")
def test_db():
    try:
        connection = get_db_connection()
        connection.close()

        return jsonify({
            "message": "MySQL Database Connected Successfully!"
        })

    except Exception as e:
        return jsonify({
            "error": str(e)
        }), 500


# Get all car models
@app.route("/api/vehicle-models", methods=["GET"])
def get_vehicle_models():
    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("SELECT * FROM vehicle_models ORDER BY id DESC")
        models = cursor.fetchall()

        cursor.close()
        connection.close()

        return jsonify(models)

    except Exception as e:
        return jsonify({
            "error": str(e)
        }), 500



# Add new car model
@app.route("/api/vehicle-models", methods=["POST"])
def create_vehicle_model():
    try:
        data = request.get_json()

        if not data:
            return jsonify({"error": "Invalid request data!"}), 400

        model_name = data.get("model_name")
        model_code = data.get("model_code")
        description = data.get("description", "")

        if not model_name or not model_code:
            return jsonify({
                "error": "Model name and model code are required!"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute(
            """
            INSERT INTO vehicle_models
            (model_name, model_code, description)
            VALUES (%s, %s, %s)
            """,
            (
                model_name.strip(),
                model_code.strip(),
                description.strip()
            )
        )

        connection.commit()

        cursor.close()
        connection.close()

        return jsonify({
            "message": "Vehicle Model Added Successfully!"
        }), 201

    except Exception as e:
        print("CREATE VEHICLE MODEL ERROR:", repr(e))

        if "Duplicate entry" in str(e):
            return jsonify({
                "error": "This model code already exists!"
            }), 409

        return jsonify({"error": str(e)}), 500


# Update car model
@app.route("/api/vehicle-models/<int:model_id>", methods=["PUT"])
def update_vehicle_model(model_id):
    connection = None
    cursor = None

    try:
        data = request.get_json()

        if not data:
            return jsonify({"error": "Invalid request data!"}), 400

        model_name = data.get("model_name")
        model_code = data.get("model_code")
        description = data.get("description", "")

        if not model_name or not model_code:
            return jsonify({
                "error": "Model name and model code are required!"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute(
            "SELECT id FROM vehicle_models WHERE id = %s",
            (model_id,)
        )

        if not cursor.fetchone():
            return jsonify({"error": "Vehicle model not found!"}), 404

        cursor.execute(
            """
            SELECT id FROM vehicle_models
            WHERE model_code = %s AND id != %s
            """,
            (model_code.strip(), model_id)
        )

        if cursor.fetchone():
            return jsonify({
                "error": "This model code already exists!"
            }), 409

        cursor.execute(
            """
            UPDATE vehicle_models
            SET model_name = %s,
                model_code = %s,
                description = %s
            WHERE id = %s
            """,
            (
                model_name.strip(),
                model_code.strip(),
                description.strip(),
                model_id
            )
        )

        connection.commit()

        return jsonify({
            "message": "Vehicle Model Updated Successfully!"
        }), 200

    except Exception as e:
        if connection:
            connection.rollback()

        print("UPDATE VEHICLE MODEL ERROR:", repr(e))
        return jsonify({"error": str(e)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# Delete car model
@app.route("/api/vehicle-models/<int:model_id>", methods=["DELETE"])
def delete_vehicle_model(model_id):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute(
            "SELECT id FROM vehicle_models WHERE id = %s",
            (model_id,)
        )

        if not cursor.fetchone():
            return jsonify({"error": "Vehicle model not found!"}), 404

        # Check linked production plans
        cursor.execute(
            """
            SELECT id FROM production_plans
            WHERE vehicle_model_id = %s
            LIMIT 1
            """,
            (model_id,)
        )

        if cursor.fetchone():
            return jsonify({
                "error": "This vehicle model is linked with production plans and cannot be deleted!"
            }), 409

        cursor.execute(
            "DELETE FROM vehicle_models WHERE id = %s",
            (model_id,)
        )

        connection.commit()

        return jsonify({
            "message": "Vehicle Model Deleted Successfully!"
        }), 200

    except Exception as e:
        if connection:
            connection.rollback()

        print("DELETE VEHICLE MODEL ERROR:", repr(e))
        return jsonify({"error": str(e)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# Get all production plans
@app.route("/api/production-plans", methods=["GET"])
def get_production_plans():
    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        query = """
            SELECT
                production_plans.*,
                vehicle_models.model_name,
                vehicle_models.model_code
            FROM production_plans
            JOIN vehicle_models
            ON production_plans.vehicle_model_id = vehicle_models.id
            ORDER BY production_plans.id DESC
        """

        cursor.execute(query)
        plans = cursor.fetchall()

        cursor.close()
        connection.close()

        for plan in plans:
            plan["production_date"] = str(plan["production_date"])
            plan["created_at"] = str(plan["created_at"])

        return jsonify(plans)

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# Create a new production plan
@app.route("/api/production-plans", methods=["POST"])
def create_production_plan():
    try:
        data = request.get_json()

        vehicle_model_id = data.get("vehicle_model_id")
        target_quantity = data.get("target_quantity")
        production_date = data.get("production_date")

        if not vehicle_model_id or not target_quantity or not production_date:
            return jsonify({
                "error": "All fields are required!"
            }), 400

        if int(target_quantity) <= 0:
            return jsonify({
                "error": "Target quantity must be greater than zero!"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor()

        query = """
            INSERT INTO production_plans
            (vehicle_model_id, target_quantity, production_date)
            VALUES (%s, %s, %s)
        """

        cursor.execute(query, (
            vehicle_model_id,
            target_quantity,
            production_date
        ))

        connection.commit()

        cursor.close()
        connection.close()

        return jsonify({
            "message": "Production Plan Created Successfully!"
        }), 201


    except Exception as e:
        print("PRODUCTION PLAN ERROR:", repr(e))
        return jsonify({"error": str(e)}), 500


# Update an existing production plan
@app.route("/api/production-plans/<int:plan_id>", methods=["PUT"])
def update_production_plan(plan_id):
    connection = None
    cursor = None

    try:
        data = request.get_json()

        if not data:
            return jsonify({"error": "Invalid request data!"}), 400

        vehicle_model_id = data.get("vehicle_model_id")
        target_quantity = data.get("target_quantity")
        production_date = data.get("production_date")

        if not vehicle_model_id or not target_quantity or not production_date:
            return jsonify({
                "error": "All fields are required!"
            }), 400

        try:
            vehicle_model_id = int(vehicle_model_id)
            target_quantity = int(target_quantity)

            if vehicle_model_id <= 0 or target_quantity <= 0:
                return jsonify({
                    "error": "Vehicle model and target quantity must be valid!"
                }), 400

        except (ValueError, TypeError):
            return jsonify({
                "error": "Invalid vehicle model or target quantity!"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        # Check whether plan exists
        cursor.execute(
            "SELECT id FROM production_plans WHERE id = %s",
            (plan_id,)
        )

        existing_plan = cursor.fetchone()

        if not existing_plan:
            return jsonify({
                "error": "Production plan not found!"
            }), 404

        # Update plan details
        query = """
            UPDATE production_plans
            SET vehicle_model_id = %s,
                target_quantity = %s,
                production_date = %s
            WHERE id = %s
        """

        cursor.execute(query, (
            vehicle_model_id,
            target_quantity,
            production_date,
            plan_id
        ))

        connection.commit()

        return jsonify({
            "message": "Production Plan Updated Successfully!"
        }), 200

    except Exception as e:
        if connection:
            connection.rollback()

        print("UPDATE PRODUCTION PLAN ERROR:", repr(e))
        return jsonify({"error": str(e)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# Delete an existing production plan
@app.route("/api/production-plans/<int:plan_id>", methods=["DELETE"])
def delete_production_plan(plan_id):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        # Check whether plan exists
        cursor.execute(
            "SELECT id FROM production_plans WHERE id = %s",
            (plan_id,)
        )

        existing_plan = cursor.fetchone()

        if not existing_plan:
            return jsonify({
                "error": "Production plan not found!"
            }), 404

        # Check whether production records are linked to this plan
        cursor.execute(
            """
            SELECT COUNT(*) AS total
            FROM production_records
            WHERE production_plan_id = %s
            """,
            (plan_id,)
        )

        linked_records = cursor.fetchone()["total"]

        if linked_records > 0:
            return jsonify({
                "error": "This plan has production records linked to it. Delete is not allowed."
            }), 400

        # Delete plan
        cursor.execute(
            "DELETE FROM production_plans WHERE id = %s",
            (plan_id,)
        )

        connection.commit()

        return jsonify({
            "message": "Production Plan Deleted Successfully!"
        }), 200

    except Exception as e:
        if connection:
            connection.rollback()

        print("DELETE PRODUCTION PLAN ERROR:", repr(e))
        return jsonify({"error": str(e)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# Get all production records
@app.route("/api/production-records", methods=["GET"])
def get_production_records():
    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        query = """
            SELECT
                production_records.*,
                vehicle_models.model_name,
                vehicle_models.model_code
            FROM production_records
            JOIN production_plans
                ON production_records.production_plan_id = production_plans.id
            JOIN vehicle_models
                ON production_plans.vehicle_model_id = vehicle_models.id
            ORDER BY production_records.id DESC
        """

        cursor.execute(query)
        records = cursor.fetchall()

        for record in records:
            record["production_date"] = str(record["production_date"])
            record["created_at"] = str(record["created_at"])

        cursor.close()
        connection.close()

        return jsonify(records)

    except Exception as e:
        print("PRODUCTION RECORDS ERROR:", repr(e))
        return jsonify({"error": str(e)}), 500


# Create a production record
@app.route("/api/production-records", methods=["POST"])
def create_production_record():
    try:
        data = request.get_json()

        production_plan_id = data.get("production_plan_id")
        produced_quantity = data.get("produced_quantity")
        production_date = data.get("production_date")
        shift = data.get("shift", "morning")
        remarks = data.get("remarks", "")

        if not production_plan_id or produced_quantity is None or not production_date:
            return jsonify({
                "error": "Required fields are missing!"
            }), 400

        if int(produced_quantity) < 0:
            return jsonify({
                "error": "Produced quantity cannot be negative!"
            }), 400

        if shift not in ["morning", "evening", "night"]:
            return jsonify({
                "error": "Invalid shift!"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor()

        query = """
            INSERT INTO production_records
            (production_plan_id, produced_quantity, production_date, shift, remarks)
            VALUES (%s, %s, %s, %s, %s)
        """

        cursor.execute(query, (
            production_plan_id,
            produced_quantity,
            production_date,
            shift,
            remarks
        ))

        connection.commit()

        cursor.close()
        connection.close()

        return jsonify({
            "message": "Production Record Created Successfully!"
        }), 201

    except Exception as e:
        print("CREATE PRODUCTION RECORD ERROR:", repr(e))
        return jsonify({"error": str(e)}), 500


# Update an existing production record
@app.route("/api/production-records/<int:record_id>", methods=["PUT"])
def update_production_record(record_id):
    connection = None
    cursor = None

    try:
        data = request.get_json()

        if not data:
            return jsonify({"error": "Invalid request data!"}), 400

        production_plan_id = data.get("production_plan_id")
        produced_quantity = data.get("produced_quantity")
        production_date = data.get("production_date")
        shift = data.get("shift", "morning")
        remarks = data.get("remarks", "")

        if not production_plan_id or produced_quantity is None or not production_date:
            return jsonify({
                "error": "Required fields are missing!"
            }), 400

        try:
            production_plan_id = int(production_plan_id)
            produced_quantity = int(produced_quantity)

            if production_plan_id <= 0 or produced_quantity < 0:
                return jsonify({
                    "error": "Invalid production plan or produced quantity!"
                }), 400

        except (ValueError, TypeError):
            return jsonify({
                "error": "Invalid production plan or produced quantity!"
            }), 400

        if shift not in ["morning", "evening", "night"]:
            return jsonify({
                "error": "Invalid shift!"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        # Check whether production record exists
        cursor.execute(
            "SELECT id FROM production_records WHERE id = %s",
            (record_id,)
        )

        existing_record = cursor.fetchone()

        if not existing_record:
            return jsonify({
                "error": "Production record not found!"
            }), 404

        # Check whether production plan exists
        cursor.execute(
            "SELECT id FROM production_plans WHERE id = %s",
            (production_plan_id,)
        )

        existing_plan = cursor.fetchone()

        if not existing_plan:
            return jsonify({
                "error": "Selected production plan does not exist!"
            }), 404

        # Update production record
        query = """
            UPDATE production_records
            SET production_plan_id = %s,
                produced_quantity = %s,
                production_date = %s,
                shift = %s,
                remarks = %s
            WHERE id = %s
        """

        cursor.execute(query, (
            production_plan_id,
            produced_quantity,
            production_date,
            shift,
            remarks,
            record_id
        ))

        connection.commit()

        return jsonify({
            "message": "Production Record Updated Successfully!"
        }), 200

    except Exception as e:
        if connection:
            connection.rollback()

        print("UPDATE PRODUCTION RECORD ERROR:", repr(e))
        return jsonify({"error": str(e)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# Delete an existing production record
@app.route("/api/production-records/<int:record_id>", methods=["DELETE"])
def delete_production_record(record_id):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        # Check whether production record exists
        cursor.execute(
            "SELECT id FROM production_records WHERE id = %s",
            (record_id,)
        )

        existing_record = cursor.fetchone()

        if not existing_record:
            return jsonify({
                "error": "Production record not found!"
            }), 404

        # Check whether quality inspections are linked
        cursor.execute(
            """
            SELECT COUNT(*) AS total
            FROM quality_inspections
            WHERE production_record_id = %s
            """,
            (record_id,)
        )

        linked_inspections = cursor.fetchone()["total"]

        if linked_inspections > 0:
            return jsonify({
                "error": "This production record has quality inspections linked to it. Delete is not allowed."
            }), 400

        # Delete production record
        cursor.execute(
            "DELETE FROM production_records WHERE id = %s",
            (record_id,)
        )

        connection.commit()

        return jsonify({
            "message": "Production Record Deleted Successfully!"
        }), 200

    except Exception as e:
        if connection:
            connection.rollback()

        print("DELETE PRODUCTION RECORD ERROR:", repr(e))
        return jsonify({"error": str(e)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# Get all quality inspections
@app.route("/api/quality-inspections", methods=["GET"])
def get_quality_inspections():
    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        query = """
            SELECT
                quality_inspections.*,
                production_records.produced_quantity,
                vehicle_models.model_name,
                vehicle_models.model_code
            FROM quality_inspections
            JOIN production_records
                ON quality_inspections.production_record_id = production_records.id
            JOIN production_plans
                ON production_records.production_plan_id = production_plans.id
            JOIN vehicle_models
                ON production_plans.vehicle_model_id = vehicle_models.id
            ORDER BY quality_inspections.id DESC
        """

        cursor.execute(query)
        inspections = cursor.fetchall()

        for inspection in inspections:
            inspection["inspection_date"] = str(inspection["inspection_date"])
            inspection["created_at"] = str(inspection["created_at"])

        cursor.close()
        connection.close()

        return jsonify(inspections)

    except Exception as e:
        print("QUALITY INSPECTION ERROR:", repr(e))
        return jsonify({"error": str(e)}), 500


# ==========================================
# RAW MATERIAL MANAGEMENT
# ==========================================

# Get all raw materials
@app.route("/api/raw-materials", methods=["GET"])
def get_raw_materials():
    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        query = """
            SELECT *
            FROM raw_materials
            ORDER BY id DESC
        """

        cursor.execute(query)
        materials = cursor.fetchall()

        for material in materials:
            material["created_at"] = str(material["created_at"])

        cursor.close()
        connection.close()

        return jsonify(materials)

    except Exception as e:
        print("GET RAW MATERIALS ERROR:", repr(e))
        return jsonify({"error": str(e)}), 500


# Add a new raw material
@app.route("/api/raw-materials", methods=["POST"])
def create_raw_material():
    try:
        data = request.get_json()

        if not data:
            return jsonify({"error": "Invalid request data!"}), 400

        material_name = data.get("material_name")
        material_code = data.get("material_code")
        unit = data.get("unit")
        available_quantity = data.get("available_quantity", 0)
        minimum_quantity = data.get("minimum_quantity", 0)

        if not material_name or not material_code or not unit:
            return jsonify({
                "error": "Material name, code and unit are required!"
            }), 400

        try:
            available_quantity = float(available_quantity)
            minimum_quantity = float(minimum_quantity)
        except (ValueError, TypeError):
            return jsonify({
                "error": "Quantities must be valid numbers!"
            }), 400

        if available_quantity < 0 or minimum_quantity < 0:
            return jsonify({
                "error": "Quantities cannot be negative!"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute(
            """
            INSERT INTO raw_materials
            (
                material_name,
                material_code,
                unit,
                available_quantity,
                minimum_quantity
            )
            VALUES (%s, %s, %s, %s, %s)
            """,
            (
                material_name.strip(),
                material_code.strip(),
                unit.strip(),
                available_quantity,
                minimum_quantity
            )
        )

        connection.commit()

        cursor.close()
        connection.close()

        return jsonify({
            "message": "Raw Material Added Successfully!"
        }), 201

    except Exception as e:
        print("CREATE RAW MATERIAL ERROR:", repr(e))

        if "Duplicate entry" in str(e):
            return jsonify({
                "error": "This material code already exists!"
            }), 409

        return jsonify({"error": str(e)}), 500


# Update raw material
@app.route("/api/raw-materials/<int:material_id>", methods=["PUT"])
def update_raw_material(material_id):
    connection = None
    cursor = None

    try:
        data = request.get_json()

        if not data:
            return jsonify({"error": "Invalid request data!"}), 400

        material_name = data.get("material_name")
        material_code = data.get("material_code")
        unit = data.get("unit")
        available_quantity = data.get("available_quantity")
        minimum_quantity = data.get("minimum_quantity")

        if (
            not material_name
            or not material_code
            or not unit
            or available_quantity is None
            or minimum_quantity is None
        ):
            return jsonify({
                "error": "All fields are required!"
            }), 400

        try:
            available_quantity = float(available_quantity)
            minimum_quantity = float(minimum_quantity)
        except (ValueError, TypeError):
            return jsonify({
                "error": "Quantities must be valid numbers!"
            }), 400

        if available_quantity < 0 or minimum_quantity < 0:
            return jsonify({
                "error": "Quantities cannot be negative!"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        # Check whether material exists
        cursor.execute(
            "SELECT id FROM raw_materials WHERE id = %s",
            (material_id,)
        )

        if not cursor.fetchone():
            return jsonify({
                "error": "Raw material not found!"
            }), 404

        # Check duplicate material code
        cursor.execute(
            """
            SELECT id FROM raw_materials
            WHERE material_code = %s AND id != %s
            """,
            (material_code.strip(), material_id)
        )

        if cursor.fetchone():
            return jsonify({
                "error": "This material code already exists!"
            }), 409

        cursor.execute(
            """
            UPDATE raw_materials
            SET
                material_name = %s,
                material_code = %s,
                unit = %s,
                available_quantity = %s,
                minimum_quantity = %s
            WHERE id = %s
            """,
            (
                material_name.strip(),
                material_code.strip(),
                unit.strip(),
                available_quantity,
                minimum_quantity,
                material_id
            )
        )

        connection.commit()

        return jsonify({
            "message": "Raw Material Updated Successfully!"
        }), 200

    except Exception as e:
        if connection:
            connection.rollback()

        print("UPDATE RAW MATERIAL ERROR:", repr(e))
        return jsonify({"error": str(e)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# Delete raw material
@app.route("/api/raw-materials/<int:material_id>", methods=["DELETE"])
def delete_raw_material(material_id):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute(
            "SELECT id FROM raw_materials WHERE id = %s",
            (material_id,)
        )

        if not cursor.fetchone():
            return jsonify({
                "error": "Raw material not found!"
            }), 404

        cursor.execute(
            "DELETE FROM raw_materials WHERE id = %s",
            (material_id,)
        )

        connection.commit()

        return jsonify({
            "message": "Raw Material Deleted Successfully!"
        }), 200

    except Exception as e:
        if connection:
            connection.rollback()

        print("DELETE RAW MATERIAL ERROR:", repr(e))

        if "foreign key constraint fails" in str(e).lower():
            return jsonify({
                "error": "This material is linked with other records and cannot be deleted!"
            }), 409

        return jsonify({"error": str(e)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# Create a quality inspection
@app.route("/api/quality-inspections", methods=["POST"])
def create_quality_inspection():
    try:
        data = request.get_json()

        production_record_id = data.get("production_record_id")
        inspected_quantity = data.get("inspected_quantity")
        passed_quantity = data.get("passed_quantity")
        rejected_quantity = data.get("rejected_quantity")
        defect_details = data.get("defect_details", "")
        inspection_date = data.get("inspection_date")

        if (
            not production_record_id
            or inspected_quantity is None
            or passed_quantity is None
            or rejected_quantity is None
            or not inspection_date
        ):
            return jsonify({
                "error": "All required fields must be filled!"
            }), 400

        inspected = int(inspected_quantity)
        passed = int(passed_quantity)
        rejected = int(rejected_quantity)

        if inspected <= 0 or passed < 0 or rejected < 0:
            return jsonify({
                "error": "Invalid inspection quantities!"
            }), 400

        if passed + rejected != inspected:
            return jsonify({
                "error": "Passed and rejected quantities must equal inspected quantity!"
            }), 400

        status = "passed" if rejected == 0 else (
            "failed" if passed == 0 else "rework"
        )

        connection = get_db_connection()
        cursor = connection.cursor()

        query = """
            INSERT INTO quality_inspections
            (
                production_record_id,
                inspected_quantity,
                passed_quantity,
                rejected_quantity,
                defect_details,
                inspection_date,
                status
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s)
        """

        cursor.execute(query, (
            production_record_id,
            inspected,
            passed,
            rejected,
            defect_details,
            inspection_date,
            status
        ))

        connection.commit()

        cursor.close()
        connection.close()

        return jsonify({
            "message": "Quality Inspection Saved Successfully!",
            "status": status
        }), 201

    except Exception as e:
        print("CREATE QUALITY INSPECTION ERROR:", repr(e))
        return jsonify({"error": str(e)}), 500


# Update a quality inspection
@app.route("/api/quality-inspections/<int:inspection_id>", methods=["PUT"])
def update_quality_inspection(inspection_id):
    connection = None
    cursor = None

    try:
        data = request.get_json()

        production_record_id = data.get("production_record_id")
        inspected_quantity = data.get("inspected_quantity")
        passed_quantity = data.get("passed_quantity")
        rejected_quantity = data.get("rejected_quantity")
        defect_details = data.get("defect_details", "")
        inspection_date = data.get("inspection_date")

        if (
            not production_record_id
            or inspected_quantity is None
            or passed_quantity is None
            or rejected_quantity is None
            or not inspection_date
        ):
            return jsonify({
                "error": "All required fields must be filled!"
            }), 400

        inspected = int(inspected_quantity)
        passed = int(passed_quantity)
        rejected = int(rejected_quantity)

        if inspected <= 0 or passed < 0 or rejected < 0:
            return jsonify({
                "error": "Invalid inspection quantities!"
            }), 400

        if passed + rejected != inspected:
            return jsonify({
                "error": "Passed and rejected quantities must equal inspected quantity!"
            }), 400

        status = "passed" if rejected == 0 else (
            "failed" if passed == 0 else "rework"
        )

        connection = get_db_connection()
        cursor = connection.cursor()

        # Check whether inspection exists
        cursor.execute(
            "SELECT id FROM quality_inspections WHERE id = %s",
            (inspection_id,)
        )

        if not cursor.fetchone():
            return jsonify({
                "error": "Quality inspection not found!"
            }), 404

        # Check whether production record exists
        cursor.execute(
            "SELECT id FROM production_records WHERE id = %s",
            (production_record_id,)
        )

        if not cursor.fetchone():
            return jsonify({
                "error": "Production record not found!"
            }), 404

        query = """
            UPDATE quality_inspections
            SET
                production_record_id = %s,
                inspected_quantity = %s,
                passed_quantity = %s,
                rejected_quantity = %s,
                defect_details = %s,
                inspection_date = %s,
                status = %s
            WHERE id = %s
        """

        cursor.execute(query, (
            production_record_id,
            inspected,
            passed,
            rejected,
            defect_details,
            inspection_date,
            status,
            inspection_id
        ))

        connection.commit()

        return jsonify({
            "message": "Quality Inspection Updated Successfully!",
            "status": status
        }), 200

    except Exception as e:
        if connection:
            connection.rollback()

        print("UPDATE QUALITY INSPECTION ERROR:", repr(e))
        return jsonify({"error": str(e)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# Delete a quality inspection
@app.route("/api/quality-inspections/<int:inspection_id>", methods=["DELETE"])
def delete_quality_inspection(inspection_id):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute(
            "SELECT id FROM quality_inspections WHERE id = %s",
            (inspection_id,)
        )

        if not cursor.fetchone():
            return jsonify({
                "error": "Quality inspection not found!"
            }), 404

        cursor.execute(
            "DELETE FROM quality_inspections WHERE id = %s",
            (inspection_id,)
        )

        connection.commit()

        return jsonify({
            "message": "Quality Inspection Deleted Successfully!"
        }), 200

    except Exception as e:
        if connection:
            connection.rollback()

        print("DELETE QUALITY INSPECTION ERROR:", repr(e))
        return jsonify({"error": str(e)}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# =====================================
# ACTIVITY LOGS API
# =====================================

# Get all activity logs
@app.route("/api/activity-logs", methods=["GET"])
def get_activity_logs():
    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT *
            FROM activity_logs
            ORDER BY created_at DESC
        """)

        logs = cursor.fetchall()

        cursor.close()
        connection.close()

        return jsonify(logs), 200

    except Exception as e:
        print("Activity Logs Error:", e)
        return jsonify({"error": str(e)}), 500


# Add new activity log
@app.route("/api/activity-logs", methods=["POST"])
def add_activity_log():
    try:
        data = request.get_json()

        activity_type = data.get("activity_type")
        module_name = data.get("module_name")
        description = data.get("description")

        if not activity_type or not module_name or not description:
            return jsonify({
                "error": "All fields are required"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            INSERT INTO activity_logs
            (activity_type, module_name, description)
            VALUES (%s, %s, %s)
        """, (
            activity_type,
            module_name,
            description
        ))

        connection.commit()

        cursor.close()
        connection.close()

        return jsonify({
            "message": "Activity log added successfully"
        }), 201

    except Exception as e:
        print("Add Activity Log Error:", e)
        return jsonify({"error": str(e)}), 500


# =====================================
# USER LOGIN API
# =====================================

@app.route("/api/auth/login", methods=["POST"])
def login():
    connection = None
    cursor = None

    try:
        data = request.get_json()

        if not data:
            return jsonify({
                "error": "Invalid request data!"
            }), 400

        username = data.get("username", "").strip()
        password = data.get("password", "")

        if not username or not password:
            return jsonify({
                "error": "Username and password are required!"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            """
            SELECT id, name, username, password, role
            FROM users
            WHERE username = %s
            """,
            (username,)
        )

        user = cursor.fetchone()

        if not user or not check_password_hash(
            user["password"], password
        ):
            return jsonify({
                "error": "Invalid username or password!"
            }), 401

        token = token_serializer.dumps({
            "user_id": user["id"],
            "username": user["username"],
            "role": user["role"]
        })

        return jsonify({
            "message": "Login Successful!",
            "token": token,
            "user": {
                "id": user["id"],
                "name": user["name"],
                "username": user["username"],
                "role": user["role"]
            }
        }), 200

    except Exception as e:
        print("LOGIN ERROR:", repr(e))
        return jsonify({
            "error": "Something went wrong during login!"
        }), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()

# =====================================
# USER MANAGEMENT APIs
# =====================================

ALLOWED_ROLES = [
    "admin",
    "production_manager",
    "supervisor",
    "quality_inspector",
    "store_manager"
]


# Get all employees
@app.route("/api/users", methods=["GET"])
@admin_required
def get_users():
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT id, name, username, role, created_at
            FROM users
            ORDER BY id DESC
        """)

        users = cursor.fetchall()

        for user in users:
            user["created_at"] = (
                str(user["created_at"])
                if user["created_at"] else None
            )

        return jsonify(users), 200

    except Exception as e:
        print("GET USERS ERROR:", repr(e))
        return jsonify({"error": "Unable to fetch employees!"}), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# Create employee account
@app.route("/api/users", methods=["POST"])
@admin_required
def create_user():
    connection = None
    cursor = None

    try:
        data = request.get_json(silent=True) or {}

        name = data.get("name", "").strip()
        username = data.get("username", "").strip()
        password = data.get("password", "")
        role = data.get("role", "").strip()

        if not name or not username or not password or not role:
            return jsonify({
                "error": "Name, username, password and role are required!"
            }), 400

        if len(password) < 8:
            return jsonify({
                "error": "Password must contain at least 8 characters!"
            }), 400

        if role not in ALLOWED_ROLES:
            return jsonify({
                "error": "Invalid employee role!"
            }), 400

        hashed_password = generate_password_hash(password)

        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            INSERT INTO users (name, username, password, role)
            VALUES (%s, %s, %s, %s)
        """, (
            name,
            username,
            hashed_password,
            role
        ))

        connection.commit()

        return jsonify({
            "message": "Employee Account Created Successfully!"
        }), 201

    except Exception as e:
        if connection:
            connection.rollback()

        print("CREATE USER ERROR:", repr(e))

        if "Duplicate entry" in str(e):
            return jsonify({
                "error": "This username already exists!"
            }), 409

        return jsonify({
            "error": "Unable to create employee account!"
        }), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# Update employee account
@app.route("/api/users/<int:user_id>", methods=["PUT"])
@admin_required
def update_user(user_id):
    connection = None
    cursor = None

    try:
        data = request.get_json(silent=True) or {}

        name = data.get("name", "").strip()
        username = data.get("username", "").strip()
        password = data.get("password", "")
        role = data.get("role", "").strip()

        if not name or not username or not role:
            return jsonify({
                "error": "Name, username and role are required!"
            }), 400

        if role not in ALLOWED_ROLES:
            return jsonify({
                "error": "Invalid employee role!"
            }), 400

        if password and len(password) < 8:
            return jsonify({
                "error": "New password must contain at least 8 characters!"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            "SELECT id, role FROM users WHERE id = %s",
            (user_id,)
        )

        existing_user = cursor.fetchone()

        if not existing_user:
            return jsonify({
                "error": "Employee account not found!"
            }), 404

        current_user_id = request.current_user["id"]

        # Admin cannot change their own role
        if user_id == current_user_id and role != "admin":
            return jsonify({
                "error": "You cannot change your own Admin role!"
            }), 400

        # Prevent removing the last Admin
        if existing_user["role"] == "admin" and role != "admin":
            cursor.execute("""
                SELECT COUNT(*) AS total
                FROM users
                WHERE role = 'admin'
            """)

            admin_count = cursor.fetchone()["total"]

            if admin_count <= 1:
                return jsonify({
                    "error": "The last Admin account cannot be demoted!"
                }), 400

        # Check duplicate username
        cursor.execute("""
            SELECT id
            FROM users
            WHERE username = %s AND id != %s
        """, (username, user_id))

        if cursor.fetchone():
            return jsonify({
                "error": "This username already exists!"
            }), 409

        if password:
            hashed_password = generate_password_hash(password)

            cursor.execute("""
                UPDATE users
                SET name = %s,
                    username = %s,
                    password = %s,
                    role = %s
                WHERE id = %s
            """, (
                name,
                username,
                hashed_password,
                role,
                user_id
            ))

        else:
            cursor.execute("""
                UPDATE users
                SET name = %s,
                    username = %s,
                    role = %s
                WHERE id = %s
            """, (
                name,
                username,
                role,
                user_id
            ))

        connection.commit()

        return jsonify({
            "message": "Employee Account Updated Successfully!"
        }), 200

    except Exception as e:
        if connection:
            connection.rollback()

        print("UPDATE USER ERROR:", repr(e))
        return jsonify({
            "error": "Unable to update employee account!"
        }), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


# Delete employee account
@app.route("/api/users/<int:user_id>", methods=["DELETE"])
@admin_required
def delete_user(user_id):
    connection = None
    cursor = None

    try:
        current_user_id = request.current_user["id"]

        # Admin cannot delete their own account
        if user_id == current_user_id:
            return jsonify({
                "error": "You cannot delete your own Admin account!"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            "SELECT id, role FROM users WHERE id = %s",
            (user_id,)
        )

        existing_user = cursor.fetchone()

        if not existing_user:
            return jsonify({
                "error": "Employee account not found!"
            }), 404

        # Prevent deleting the last Admin
        if existing_user["role"] == "admin":
            cursor.execute("""
                SELECT COUNT(*) AS total
                FROM users
                WHERE role = 'admin'
            """)

            admin_count = cursor.fetchone()["total"]

            if admin_count <= 1:
                return jsonify({
                    "error": "The last Admin account cannot be deleted!"
                }), 400

        cursor.execute(
            "DELETE FROM users WHERE id = %s",
            (user_id,)
        )

        connection.commit()

        return jsonify({
            "message": "Employee Account Deleted Successfully!"
        }), 200

    except Exception as e:
        if connection:
            connection.rollback()

        print("DELETE USER ERROR:", repr(e))
        return jsonify({
            "error": "Unable to delete employee account!"
        }), 500

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


if __name__ == "__main__":
    app.run(debug=True)
