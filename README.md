# Mini Lead Management System

A full-stack, responsive Lead Management System designed for managers to create leads, which are automatically assigned to sales agents based on their workload.

---

## ⚡ Quick Start (Local Host)
Use this option if you want to run the project directly on your machine after pulling the latest code.

1. Open the project folder and install dependencies:
   ```bash
   cd backend
   npm install

   cd ../frontend
   npm install
   ```
2. Make sure PostgreSQL is running locally and create the database used by the backend (default name: `lead_management`).
3. Start the backend:
   ```bash
   cd ../backend
   npm run dev
   ```
   Backend will run on: http://localhost:5000
4. Start the frontend in a new terminal:
   ```bash
   cd ../frontend
   npm run dev
   ```
   Frontend will run on: http://localhost:5173
5. Open the URLs below once both are running:
   - **Frontend UI**: [http://localhost:5173](http://localhost:5173)
   - **Backend API**: [http://localhost:5000](http://localhost:5000)
   - **Interactive API Documentation (Swagger)**: [http://localhost:5000/api-docs](http://localhost:5000/api-docs)

> If your local PostgreSQL uses different credentials, update the backend environment variables in `backend/.env` before starting the server.

---

## 🛠️ Tech Stack
- **Backend**: Node.js + Express.js
- **Frontend**: React.js + Vite + Custom HSL Variables (CSS Modules style theme)
- **Database**: PostgreSQL (v15)
- **Security**: JWT Authentication + Role-Based Access Control (RBAC) + Bcrypt Password Hashing + Rate Limiter
- **Testing**: Jest + Supertest
- **Orchestration**: Docker + Docker Compose

---

## 📂 Project Structure
```
├── backend/
│   ├── src/
│   │   ├── config/            # DB Pools & Configuration
│   │   ├── controllers/       # Route request handlers
│   │   ├── middleware/        # JWT Auth, Roles checks, Rate limiters, Error catchers
│   │   ├── routes/            # API endpoint registries
│   │   ├── services/          # Auto-assignment, Enrichment, Email integrations
│   │   ├── swagger.yaml       # OpenAPI Specification document
│   │   └── app.js             # Main server setup
│   ├── db/
│   │   ├── schema.sql         # DB Tables and indices creation
│   │   ├── seed.sql           # Test users and mock lead inserts
│   │   └── initDb.js          # Direct DB compilation runner
│   ├── tests/                 # Supertest and Jest suites
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/        # Reusable structures (Navbar, etc)
│   │   ├── context/           # Session state (AuthContext)
│   │   ├── pages/             # Login, Dashboard, LeadList, LeadForm, LeadDetails
│   │   ├── styles/            # App.css layout
│   │   └── api.js             # Shared Axios instance with interceptors
│   ├── index.html
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
├── ARCHITECTURE.html          # Interactive presentation slides
└── AI_USAGE_DISCLOSURE.md
```

---

## 🗝️ Quick Credentials for Verification
All seeded passwords are `password123`.

- **Manager Account**: `manager@leadsys.com`
- **Agent 1 Account**: `alice@leadsys.com`
- **Agent 2 Account**: `bob@leadsys.com`
- **System Admin Account**: `admin@leadsys.com`

---

## 🏃 Local Setup (Manual Option)

### 1. Database Setup
Ensure PostgreSQL is running locally on your machine.
Create a database named `lead_management`:
```sql
CREATE DATABASE lead_management;
```
Configure backend configuration environment variables in `./backend/.env` (copy from `./backend/.env.example`).
Run the initialization script from the backend directory to compile the schema and seed mock records:
```bash
cd backend
npm run start:db-init  # Wait, you can run: node db/initDb.js
```
*(Or manually run the SQL files `./backend/db/schema.sql` followed by `./backend/db/seed.sql` in pgAdmin / psql).*

### 2. Run Backend
From the `./backend` directory:
```bash
npm install
npm run dev
```

### 3. Run Frontend
From the `./frontend` directory:
```bash
npm install
npm run dev
```

### 4. Run Backend Tests
Ensure mock suites run cleanly:
```bash
cd backend
npm run test
```

---

## 📊 Database Design
The relational layout has been normalized to the 3rd Normal Form (3NF) to support scale and avoid duplication:

### 1. `users` table:
Stores login details, password hashes, roles (`Admin`, `Manager`, `Agent`).
- Indexes on `role`.

### 2. `leads` table:
Stores client metadata, active status, source, notes, and the assignee reference.
- Foreign Key: `assigned_to` referencing `users(id) ON DELETE SET NULL`.
- `enrichment_data` utilizes the `JSONB` data type to store fluid unstructured details retrieved from third-party lookup APIs.
- Indexes on `status`, `source`, `assigned_to`, `created_at`.
- B-tree text-search indices on `lower(name)` and `lower(email)` for high-speed lookup searches.

### 3. `activity_logs` table:
System observability ledger tracking creation, status alterations, and auto-assignments.
- Foreign Key: `lead_id` referencing `leads(id) ON DELETE CASCADE`.
- Foreign Key: `user_id` referencing `users(id) ON DELETE SET NULL`.
- Indexes on `lead_id`, `created_at`.

---

## ⚙️ Lead Auto-Assignment Logic
The system implements **Least-loaded agent assignment**.
When a Lead is created by a manager:
1. It looks up all active users holding the `Agent` role.
2. It counts the number of leads currently assigned to each agent.
3. It assigns the new lead to the agent with the lowest count.
4. Deterministic Tie-Breaker: If multiple agents share the same lowest workload, the agent with the lowest user ID is selected (acting as an even round-robin balancer).

### Concurrency Safety:
Instead of running a multi-step `SELECT` then `UPDATE` sequence which is vulnerable to race conditions (two manager requests assigning different leads to the same agent simultaneously), we run an atomic update:
```sql
UPDATE leads 
SET assigned_to = (
  SELECT u.id
  FROM users u
  LEFT JOIN leads l ON u.id = l.assigned_to
  WHERE u.role = 'Agent'
  GROUP BY u.id
  ORDER BY COUNT(l.id) ASC, u.id ASC
  LIMIT 1
)
WHERE id = $1
RETURNING assigned_to;
```
This is database-atomic; PostgreSQL locks the rows involved, ensuring that concurrent requests distribute workloads accurately.

---

## 🛰️ Third-Party Enrichment API
- Integrated API: **Random User Generator** (`https://randomuser.me/api/`).
- Trigger: Runs asynchronously upon lead creation.
- Action: Fetches location (city, state, country), a profile thumbnail, and a secondary cell phone number.
- Error Handling: Wrapped inside a try/catch block with a 5-second fetch timeout. If the request fails (due to connection offline or API downtime), a structured local mock fallback is loaded. This guarantees lead creation never hangs or fails due to third-party dependencies.

---

## 🔒 Security & Observability Features
- **JWT Middleware**: Validates token presence in the authorization header and parses details.
- **RBAC Guards**: Restricted access to POST/DELETE leads only to Managers/Admins. Restricted inline modifications on unassigned leads for Agents.
- **Rate Limiter**: Express rate limiter applied to all endpoints (max 500 reqs/15m) and stricter settings on auth endpoints (max 30 reqs/15m) to mitigate denial of service and brute force.
- **Observability Audit Logs**: Database-level activity logging. Every action (Lead Created, Status Changed, Lead Assigned) creates an immutable record inside `activity_logs`. Managers can read the ledger at `/api/logs`.

---

## ⚖️ Tradeoffs & Assumptions

1. **Token Invalidation**: Stateless JWTs do not persist session tables on the database. Logout relies on the client discarding the token. In enterprise production environments, Redis-based token blocklists are preferred to revoke compromised tokens before expiry.
2. **Cascading Deletion**: The `activity_logs` table has a foreign key to `leads` with `ON DELETE CASCADE`. If a manager deletes a lead, all its logs are pruned to avoid storage bloat. If historical logs must persist, a soft-delete mechanism (`is_deleted` boolean) on the leads table would be preferred.
3. **Least-Loaded Workload Scope**: Currently, "workload" counts all leads assigned to an agent. In a production sales funnel, workload would only count active statuses (e.g. `New`, `Contacted`, `Qualified`) and ignore closed statuses (`Won`, `Lost`), as agents have already resolved those leads.
