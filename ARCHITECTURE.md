# GrievEase architecture and implementation plan

## Repository layout

- `frontend/`: Vite + React, React Router, Tailwind, Axios clients, shared accessible UI, and citizen/officer/admin pages.
- `backend/app/`: FastAPI routers and services, SQLAlchemy models, Pydantic schemas, authentication dependencies, and local NLP pipeline.
- `backend/alembic/`: schema migration environment and revisions; `backend/tests/`: API and AI verification.
- `backend/seed.py`: repeatable local demo data; `backend/uploads/`: generated evidence filenames, excluded from source control.
- Root documentation: architecture and README; `docs/` contains API, schema and deployment instructions.

## Database schema

`users` (role, credentials, optional department) and `departments` (code, SLA) anchor the system. `categories` map configurable complaint categories to departments. `complaints` reference the citizen, final and AI-suggested categories/priorities, department and current officer, with indexed status/priority/timestamps. Related tables are `complaint_attachments`, `complaint_tags`, `complaint_assignments` (assignment history), `complaint_status_histories`, `complaint_comments` (internal/public), `ai_analyses` (original recommendation, confidence, reasons and override audit), `notifications`, `feedback`, and `audit_logs`. Foreign keys and ORM relationships preserve ownership and history. SQLite is the local default; SQLAlchemy URLs support PostgreSQL.

## API contract

All application endpoints are under `/api`, with bearer JWT authentication on protected routes.

| Area | Routes and operations |
|---|---|
| Auth | `/auth/register`, `/auth/login`, `/auth/me` |
| Complaints | `/complaints` create/list; `/{id}` detail/update; `/{id}/assign`, `/status`, `/comments`, `/attachments`, `/escalate`, `/reopen`, `/reject`, `/ai-analysis`, `/ai-override` |
| Administration | `/users`, `/departments`, `/categories` CRUD and configuration |
| Operations | `/notifications`, `/analytics`, `/reports` including CSV export |

Create accepts title, description, location and optional category. Evidence is uploaded as a separate authenticated multipart request. Responses include complaint identifiers, state, AI analysis, timeline, comments and attachment metadata. Lists are paginated and role-filtered. Citizens see their own complaints; officers see assigned complaints; admins can administer all records. Status, rejection and AI override operations write history; AI corrections preserve the original recommendation and record a reason.

## Implementation sequence

1. Audit existing repository and record architecture (complete).
2. Close backend validation, role/ownership checks, private evidence access, category mapping, AI persistence, bcrypt compatibility and initial migration (complete).
3. Align frontend request contracts and complete citizen/officer/admin actions (complete; build verification awaits npm dependencies).
4. Add setup, demo-account, API, schema and deployment docs; align synthetic seed categories and officer coverage (complete).
5. Run the requested tests, migration, imports and workflow review (17 backend tests pass; frontend build could not run because `frontend/node_modules` is absent and Vite is not installed in the workspace).

## Current audit checkpoint

The application uses only local NLP processing; no NLTK download call is present. `SECRET_KEY` is required from environment configuration, and uploads are served only through the access-checked API. The seed contains the ten requested category labels and maps them to departments, with demo officers in each mapped department. Remaining verification is a frontend production build after `npm install` in `frontend/`; this workspace has no installed Vite dependency.
