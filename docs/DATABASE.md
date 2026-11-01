# Database schema

SQLAlchemy models define the canonical schema. Alembic's initial revision is in `backend/alembic/versions/0001_initial_schema.py`. SQLite is the local default; set a PostgreSQL SQLAlchemy URL and install `psycopg` for deployment.

| Table | Purpose and main relationships |
|---|---|
| `users` | Citizen/officer/admin accounts, bcrypt hash, role, active flag, optional department |
| `departments` | Department directory and SLA hours; optionally headed by an officer |
| `categories` | Configurable category names mapped to departments |
| `complaints` | Citizen submission, human-approved category/priority, AI category/priority, assignment, status, escalation/rejection and resolution fields |
| `ai_analyses` | Original AI recommendation, sentiment, keywords, summary, confidence, reasons, fallback and override audit metadata |
| `complaint_attachments` | Generated storage name, original name, MIME, size, uploader and complaint foreign key |
| `complaint_tags` | Extracted complaint keywords/tags |
| `complaint_assignments` | Assignment history: complaint, officer, department, assigning user, note, timestamp |
| `complaint_status_histories` | From/to status, actor, note, timestamp |
| `complaint_comments` | Public conversation or internal staff notes |
| `notifications` | Per-user application notifications and read state |
| `password_reset_challenges` | HMAC-hashed one-time OTPs, expiry, attempt counts, verification, and consumption state |
| `feedback` | One citizen rating/comment per complaint |
| `audit_logs` | Security-relevant create, update, assignment, upload, and AI override events |

Primary IDs are UUID strings. Complaint number, user email, complaint ownership/status/priority/category/department, assignment, and creation timestamps are indexed where queried. Foreign keys use delete behavior appropriate to record retention (for example, attachments cascade with a complaint, while deleted users are nulled from historical actors). SQLite foreign key enforcement follows SQLAlchemy/SQLite defaults for local tests; PostgreSQL enforces declared foreign keys.

The complete columns, relationships, enum values, and constraints are defined in `backend/app/models/`.
