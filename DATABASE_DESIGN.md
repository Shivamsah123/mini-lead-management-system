# Database Design - Mini Lead Management System

This document outlines the detailed database schema, normalization decisions, foreign keys, and indexing strategy utilized in the PostgreSQL database for the LeadFlow CRM.

---

## 🏛️ Schema Architecture

The database is normalized to the **Third Normal Form (3NF)** to ensure consistency, eliminate redundancy, and maintain data integrity. The schema is comprised of three primary relational tables:

```mermaid
erDiagram
    USERS {
        SERIAL id PK
        VARCHAR name
        VARCHAR email UK
        VARCHAR password_hash
        VARCHAR role "Admin, Manager, Agent"
        TIMESTAMP created_at
    }
    LEADS {
        SERIAL id PK
        VARCHAR name
        VARCHAR email
        VARCHAR phone
        VARCHAR source
        VARCHAR status "New, Contacted, Qualified, Lost, Won"
        INTEGER assigned_to FK
        TEXT notes
        JSONB enrichment_data
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    ACTIVITY_LOGS {
        SERIAL id PK
        INTEGER lead_id FK
        INTEGER user_id FK
        VARCHAR action
        TEXT details
        TIMESTAMP created_at
    }

    USERS ||--o{ LEADS : "receives assignments"
    LEADS ||--o{ ACTIVITY_LOGS : "logs events"
    USERS ||--o{ ACTIVITY_LOGS : "logs actions"
```

---

## 🗄️ Tables and Fields

### 1. `users` Table
Stores authentication details, hashed passwords, and organizational roles.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | Unique identifier for each user. |
| `name` | `VARCHAR(255)` | `NOT NULL` | The full name of the user. |
| `email` | `VARCHAR(255)` | `NOT NULL`, `UNIQUE` | Email used for logging in. |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | Safe bcrypt password hash value. |
| `role` | `VARCHAR(50)` | `NOT NULL`, Check Constraint | Restricted to `'Admin'`, `'Manager'`, or `'Agent'`. |
| `created_at` | `TIMESTAMP` | `DEFAULT NOW()` | Record creation timestamp. |

### 2. `leads` Table
Stores contact information, status tracking, source, and agent assignment.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | Unique identifier for each lead. |
| `name` | `VARCHAR(255)` | `NOT NULL` | Full name or company name of the lead. |
| `email` | `VARCHAR(255)` | `NOT NULL` | Primary email of the lead. |
| `phone` | `VARCHAR(50)` | `NOT NULL` | Contact number. |
| `source` | `VARCHAR(100)` | `NOT NULL`, `DEFAULT 'Website'` | E.g., Website, LinkedIn, Referral, Cold Call, Other. |
| `status` | `VARCHAR(50)` | `NOT NULL`, `DEFAULT 'New'` | E.g., New, Contacted, Qualified, Lost, Won. |
| `assigned_to` | `INTEGER` | `FOREIGN KEY` (references `users(id) ON DELETE SET NULL`) | ID of the Agent managing the lead. |
| `notes` | `TEXT` | | Customer interaction logs or custom deal notes. |
| `enrichment_data` | `JSONB` | | Unstructured JSON for API-enriched profile details. |
| `created_at` | `TIMESTAMP` | `DEFAULT NOW()` | Lead capture timestamp. |
| `updated_at` | `TIMESTAMP` | `DEFAULT NOW()` | Last update timestamp. |

### 3. `activity_logs` Table
A ledger recording crucial changes for auditing and monitoring actions on leads.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | Unique identifier for each log entry. |
| `lead_id` | `INTEGER` | `FOREIGN KEY` (references `leads(id) ON DELETE CASCADE`) | The lead associated with the activity. |
| `user_id` | `INTEGER` | `FOREIGN KEY` (references `users(id) ON DELETE SET NULL`) | The user who triggered the action (nullable for auto-system actions). |
| `action` | `VARCHAR(100)` | `NOT NULL` | Action type, e.g., Lead Created, Lead Assigned, Status Changed. |
| `details` | `TEXT` | `NOT NULL` | Detailed textual description of the action. |
| `created_at` | `TIMESTAMP` | `DEFAULT NOW()` | Audit timestamp. |

---

## ⚡ Indexing Strategy

To keep search, filter, and sorting operations lightning-fast even under heavy workloads, the following indexes are defined:

1.  **Foreign Key Optimization**:
    *   Index on `leads(assigned_to)` for fast agent lead lookup queries.
    *   Index on `activity_logs(lead_id)` for instantly loading the timeline of a specific lead.
2.  **Filter & Sort Performance**:
    *   Indexes on `leads(status)` and `leads(source)` to optimize queries filtering directory records.
    *   Index on `leads(created_at)` to accelerate descending timeline sorts in directories.
3.  **Advanced Text Search**:
    *   B-tree functional indexes on `lower(leads.name)` and `lower(leads.email)` to optimize search input queries without full table scans.

---

## 🔒 Relational Integrity & Cascades
*   `ON DELETE SET NULL` on `leads(assigned_to)`: If an agent's account is deactivated or deleted, their leads remain intact in the database as "Unassigned" instead of getting deleted.
*   `ON DELETE CASCADE` on `activity_logs(lead_id)`: If a lead is permanently deleted, all its activity logs are purged to prevent database storage bloat.
*   `ON DELETE SET NULL` on `activity_logs(user_id)`: If a user is deleted, the historical logs describing actions they took are preserved for audit safety (marked as "Unknown User").
