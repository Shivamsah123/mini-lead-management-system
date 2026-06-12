# Architecture Explanation - Mini Lead Management System

This document explains the technical architecture, design patterns, folder structure, and design trade-offs of the LeadFlow CRM.

---

## 🏛️ Overall System Architecture

The application is built using a **decoupled Client-Server Architecture**:

```mermaid
graph TD
    Client[React Frontend - localhost:5173]
    Server[Node.js Express Backend - localhost:5000]
    Database[(PostgreSQL Database)]
    RandomUser[RandomUser.me Enrichment API]

    Client -- HTTP / REST API with JWT --> Server
    Server -- SQL Queries --> Database
    Server -- Axios Async Fetch --> RandomUser
```

---

## 📂 Backend Architecture

The backend is written in Node.js (Express.js) following a structured **Layered MVC/Service Architecture** pattern to separate concerns and guarantee scalability:

1.  **Routes Layer (`src/routes/`)**:
    Declares the REST endpoints and binds specific route middlewares (authentication, rate-limiters, role validators) to controllers.
2.  **Controllers Layer (`src/controllers/`)**:
    Parses request objects (headers, query params, bodies), validates payloads, calls the appropriate service layers, and formats JSON responses.
3.  **Services Layer (`src/services/`)**:
    Contains the core business logic, including:
    *   `leadAssignmentService.js`: Automatically assigns new leads using atomic SQL queries to find the least-loaded agent.
    *   `enrichmentService.js`: Pulls public profile details asynchronously from third-party APIs.
    *   `emailService.js`: Simulates dispatching deal update notification emails.
4.  **Middleware Layer (`src/middleware/`)**:
    Shared filters intercepting incoming requests:
    *   `authMiddleware.js`: Validates JWT structure and attaches active user scopes to the request context.
    *   `roleMiddleware.js`: Restricts controller actions to authorized user roles (`Admin`, `Manager`, `Agent`).
    *   `rateLimiter.js`: Protects routes against denial of service and brute force.
    *   `errorMiddleware.js`: Unified global exception handler preventing server crashes.
5.  **DB Configuration (`src/config/db.js`)**:
    Exposes a PostgreSQL connection pool manager utilizing `pg.Pool` with connection timeout limits.

---

## 🛰️ Frontend Architecture

The frontend is a modern Single Page Application (SPA) built using React.js and Vite:

*   **State Management (AuthContext)**:
    Centralizes user authentication state, loading screens, and JWT persistence inside browser local storage. It intercepts outgoing API requests via Axios interceptors to attach `Bearer <JWT_TOKEN>` automatically.
*   **Routing Shell (`App.jsx`)**:
    Guards routes using protected route components. If an unauthorized user or unauthenticated client accesses a page, they are redirected to the Login page.
*   **Design System (`App.css`)**:
    Utilizes vanilla CSS with structured HSL variables (Enterprise-themed tokens) for dark modes, interactive tables, and sidebar shells, ensuring the UI remains premium and consistent without massive CSS library overhead.

---

## 🔑 Key Engineering Choices

### 1. Atomic Workload Assignment (Least-Loaded Agent)
To solve the race condition where multiple managers register leads at the exact same millisecond, the assignment logic queries, ranks, and updates the assignee in a single atomic SQL transaction. This eliminates double assignments without the complexity of Redis locking queues.

### 2. Graceful Enrichment Fallback
The third-party API fetch logic is wrapped in a timeout window. If the external server hangs or the local machine is offline, the service falls back to a clean mock user payload so that the main lead registration transaction succeeds immediately.

### 3. Cascade Observability
Activity logs are linked to leads using database constraints. When a lead changes hands or status, a log is recorded. When a lead is deleted, related logs are cleared automatically to keep the database size optimized.
