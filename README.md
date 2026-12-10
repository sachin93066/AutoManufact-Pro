# 🚗 AutoManufact Pro
### Automobile Manufacturing & Production Management System

AutoManufact Pro is a web-based automobile manufacturing management system designed to manage and monitor different activities of an automobile production department.

The system provides a centralized platform to manage vehicle models, production planning, production operations, quality inspections, raw materials, production reports, user accounts, and activity logs.

---

## 📌 Project Overview

The main purpose of AutoManufact Pro is to simplify automobile manufacturing operations through a digital management system.

It helps administrators and department staff organize production-related information, monitor manufacturing activities, manage resources, and maintain operational records.

## 🎯 Project Objectives

- Digitize automobile manufacturing operations.
- Manage vehicle models and their information.
- Plan and monitor production activities.
- Track production quantities and shifts.
- Maintain quality inspection records.
- Monitor raw material availability.
- Generate production reports.
- Manage employees and user roles.
- Maintain activity logs for important operations.

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend development |
| JavaScript | Application logic |
| HTML5 | Web page structure |
| CSS3 | Styling and responsive UI |
| Python | Backend programming |
| Flask | REST API development |
| MySQL | Database management |
| Git & GitHub | Version control and source code hosting |

## 📦 Main Modules

### 1. Dashboard
- Displays important manufacturing information.
- Provides an overview of vehicles, production plans, production records, quality inspections, and raw materials.

### 2. Vehicle Models Management
- Add new vehicle models.
- View vehicle model information.
- Edit existing model details.
- Delete vehicle model records.

### 3. Production Planning
- Create production plans.
- Select vehicle models.
- Set target production quantities.
- Manage production dates and plan status.

### 4. Production Management
- Maintain production records.
- Track produced quantities.
- Manage production shifts.
- Update production status and remarks.

### 5. Quality Inspection
- Record inspected quantities.
- Track passed and rejected quantities.
- Maintain defect details.
- Monitor inspection results.

### 6. Raw Material Management
- Add and manage raw materials.
- Maintain material codes and units.
- Track available quantities.
- Set minimum stock quantities.

### 7. Production Reports
- View production-related information.
- Monitor manufacturing performance.
- Review production records and reports.

### 8. Activity Logs
- Maintain records of important system activities.
- Track Create, Update, and Delete operations.
- Review activity history.

### 9. User Management
- Create employee accounts.
- Manage user information.
- Edit and delete user accounts.
- Assign roles to users.
- Securely store password hashes.

## 🔐 Authentication & User Roles

The system includes login and logout functionality.

Supported user roles:

- Admin
- Production Manager
- Supervisor
- Quality Inspector
- Store Manager

User passwords are stored using password hashing.

## ✨ Key Features

- Professional dashboard interface.
- Modular application structure.
- React-based frontend.
- Flask REST API backend.
- MySQL database integration.
- CRUD operations.
- User account management.
- Production and quality tracking.
- Raw material monitoring.
- Activity logging.
- Role-based user management.

## 📁 Project Structure

```text
AutoManufact-Pro/
│
├── backend/
│   ├── app.py
│   ├── db.py
│   ├── create_admin.py
│   └── requirements.txt
│
├── public/
│
├── src/
│   ├── ActivityLogs.jsx
│   ├── Dashboard.jsx
│   ├── Login.jsx
│   ├── VehicleModels.jsx
│   ├── ProductionPlanning.jsx
│   ├── ProductionManagement.jsx
│   ├── QualityInspection.jsx
│   ├── RawMaterialManagement.jsx
│   ├── ProductionReports.jsx
│   ├── UserManagement.jsx
│   ├── App.jsx
│   └── CSS files
│
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
└── README.md
```

## ⚙️ Installation & Setup

### Prerequisites

Install the following software before running the project:

- Node.js and npm
- Python
- MySQL Server
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/sachin93066/AutoManufact-Pro.git
```

Navigate to the project folder:

```bash
cd AutoManufact-Pro
```

### 2. Frontend Setup

Install frontend dependencies:

```bash
npm install
```

Start the React development server:

```bash
npm run dev
```

### 3. Backend Setup

Open another terminal and navigate to the backend folder:

```bash
cd backend
```

Create a Python virtual environment:

```bash
python -m venv venv
```

Activate the virtual environment on Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Install backend dependencies:

```bash
pip install -r requirements.txt
```
### 4. Create Admin Account

After configuring the database connection, run the following command from the `backend` folder:

```powershell
python create_admin.py
```

Enter the Admin Name, Admin Username, and Admin Password when prompted.

After successful creation, use these credentials to log in to AutoManufact Pro.

**Note:** The password is securely stored as a hash in the database.
### 4. Database Configuration

Create a MySQL database:

```sql
CREATE DATABASE automanu_db;
```

Configure the database connection using environment variables:

```powershell
$env:DB_HOST="localhost"
$env:DB_USER="root"
$env:DB_PASSWORD="your_mysql_password"
$env:DB_NAME="automanu_db"
$env:DB_PORT="3306"
$env:SECRET_KEY="your_strong_secret_key"
```

Replace the database credentials with your own local MySQL configuration.

Import the database structure from the included `automanu_db.sql` file.

Using MySQL Workbench:

1. Open MySQL Workbench and connect to your local MySQL Server.
2. Create the database:

   ```sql
   CREATE DATABASE automanu_db;
   ```

3. Select **Server → Data Import**.
4. Choose **Import from Self-Contained File**.
5. Browse and select the `automanu_db.sql` file from the project folder.
6. Under Default Target Schema, select `automanu_db`.
7. Click **Start Import**.
8. Refresh the Schemas panel and verify that the application tables have been created.

**Note:** The SQL file contains database structure only. It does not include existing user accounts or sample records. Create the initial admin account using the `create_admin.py` script after configuring the backend.

### 5. Start Flask Backend

From the backend folder, run:

```bash
python app.py
```

The backend runs locally at:

```text
http://127.0.0.1:5000
```

API base URL:

```text
http://127.0.0.1:5000/api
```

## 🔗 GitHub Repository

Source Code:

https://github.com/sachin93066/AutoManufact-Pro

## 🚀 Deployment Status

- Source code successfully uploaded to GitHub.
- Local frontend and backend functionality tested.
- Cloud database and live deployment are planned for a future stage.

## 👨‍💻 Project Information

**Project Name:** AutoManufact Pro

**Project Domain:** Automobile Manufacturing

**Department:** Production / Manufacturing

**Project Type:** Full Stack Web Application

**Frontend:** React.js

**Backend:** Python Flask

**Database:** MySQL

---

### Thank You

Thank you for visiting the AutoManufact Pro project repository!