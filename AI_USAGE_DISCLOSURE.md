# AI Usage Disclosure

This document discloses the usage of artificial intelligence tools in the development of the Mini Lead Management System, in accordance with the assessment guidelines.

## 1. AI Tools Utilized

- **Antigravity AI (Google DeepMind Coding Assistant)**: Used for scaffolding folder structure, writing SQL scripts, composing Express routing logic, constructing React components, and creating unit test assertions.

## 2. Work Division & Manual Engineering Decisions

While AI was utilized to accelerate codebase generation, the core architectural planning, design system variables, database indexing strategies, and concurrency safety logic were directed by active engineering decisions:

### Core Engineering Decisions (Manual Direction):
1. **Atomic Lead Assignment**: Selected the atomic PostgreSQL `UPDATE ... SET assigned_to = (SELECT ...)` query approach to solve workload balancing and tie-breaking in a single query. This guarantees database-level safety against race conditions when multiple leads are processed concurrently without needing a heavy caching lock system like Redis.
2. **Offline Testing Fallbacks**: Configured the external enrichment service (`enrichmentService.js`) to use a local mockup fallback and a fetch abort timeout signal. This ensures that unit tests and backend operations run fast and do not fail or hang when local instances are offline.
3. **Role-based Log Scoping**: Engineered `getLeadById` to fetch specific logs so that agents can securely review updates on their assigned leads, while restricting global access to `/logs` only to Manager and Admin roles.
4. **Responsive Theme Tokens**: Replaced standard CSS utility classes with structured CSS variables (HSL design tokens) for dark modes and custom scrollbars to achieve maximum UI customizability.
