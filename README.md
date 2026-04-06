# 🎓 CCAMS — College Club Activity Management System

A full-stack web application for managing college clubs, events, and student memberships.

**Course:** CS2011E: Database Management Systems  
**Instructor:** Dr. A. Sudarshan Chakravarthy  
**Team:** E Jaswanth Naik · S Hari Charan Teja · R Pavan Teja

---

## 🛠️ Tech Stack

| Layer    | Technology              |
|----------|-------------------------|
| Frontend | HTML, CSS, JavaScript   |
| Backend  | Node.js + Express.js    |
| Database | MySQL                   |

---

## ⚡ Quick Setup

### 1. Install Node.js
Download from https://nodejs.org (v18 or higher)

### 2. Set up MySQL Database

```bash
# Login to MySQL
mysql -u root -p

# Run the schema file
source /path/to/ccams/backend/schema.sql
```

Or from terminal:
```bash
mysql -u root -p < backend/schema.sql
```

### 3. Configure Database Credentials

Edit `backend/server.js` lines 16–19:
```js
const dbConfig = {
    host: 'localhost',
    user: 'root',       // ← Your MySQL username
    password: '',       // ← Your MySQL password
    database: 'ccams',
    ...
};
```

### 4. Install Dependencies & Run

```bash
cd backend
npm install
npm start
```

### 5. Open in Browser

```
http://localhost:3000
```

---

## 👤 Demo Accounts

| Role         | Email                        | Password    |
|--------------|------------------------------|-------------|
| Student      | jaswanth@nitc.ac.in          | student123  |
| System Admin | sysadmin@nitc.ac.in          | admin123    |
| Club Admin   | codingadmin@nitc.ac.in       | admin123    |

---

## 📁 Project Structure

```
ccams/
├── backend/
│   ├── server.js        ← Express API server
│   ├── schema.sql       ← MySQL schema + sample data
│   └── package.json
└── frontend/
    ├── index.html       ← Login / Register page
    ├── css/
    │   └── style.css
    └── pages/
        ├── student.html ← Student Dashboard
        └── admin.html   ← Admin Dashboard
```

---

## 🔑 Features

### Student
- Register / Login
- Browse and join clubs
- View and register for events
- Track membership and event history

### Club Admin
- Manage their specific club
- Create and manage events
- View member list
- Update event attendance status (registered / attended / absent)

### System Admin
- Full access to all clubs and events
- Create and delete clubs
- Monitor all students
- Manage all events across clubs

---

## 🗄️ Database Schema

- **Student** — student_id (PK), name, email, password, department, year
- **Club** — club_id (PK), club_name, description, created_date
- **Admin** — admin_id (PK), name, email, password, role, club_id (FK)
- **Event** — event_id (PK), event_name, event_date, location, club_id (FK)
- **Membership** — membership_id (PK), student_id (FK), club_id (FK), join_date
- **Registration** — registration_id (PK), student_id (FK), event_id (FK), registration_date, status

All tables are normalized to **3NF**.

---

## 🔒 Security

- Passwords hashed with **bcrypt**
- **Session-based authentication**
- **Role-Based Access Control (RBAC)** — student / club_admin / system_admin
