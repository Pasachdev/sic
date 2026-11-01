# GrievEase API

All application endpoints are prefixed by `/api`. Use `Authorization: Bearer <access_token>` except for registration, login, refresh, and `/health`. JSON enum values are lowercase. IDs are UUID strings. FastAPI OpenAPI is served at `/docs` and `/openapi.json`.

## Authentication

| Method | Path | Request | Result |
|---|---|---|---|
| POST | `/auth/register` | `{email, full_name, phone?, password}` | Access/refresh tokens and citizen profile |
| POST | `/auth/login` | OAuth2 form: `username` (email), `password` | Access/refresh tokens and profile |
| POST | `/auth/refresh` | `{refresh_token}` | New access token |
| POST | `/auth/password-reset/request` | `{contact}` (username, full name, email, or phone) | Sends a short-lived code and returns a challenge ID only when exactly one active account matches; otherwise returns 404 and sends nothing |
| POST | `/auth/password-reset/verify` | `{challenge_id, otp}` | Verifies a six-digit, one-use code |
| POST | `/auth/password-reset/complete` | `{challenge_id, new_password}` | Changes password after verification |
| GET/PUT | `/auth/me` | Bearer; PUT accepts `{full_name?, phone?}` | Current profile |
| PUT | `/auth/me/password` | `{current_password, new_password}` | Password change result |

## Complaints

| Method | Path | Access / behavior |
|---|---|---|
| POST | `/complaints` | Citizen creates a complaint; server runs AI and stores analysis, tags, and status history |
| GET | `/complaints` | Authenticated, role-filtered; supports `status`, `priority`, `category_id`, `department_id`, `search`, `page`, `per_page` |
| GET | `/complaints/{id}` | Owner, assigned officer, or admin |
| PUT | `/complaints/{id}` | Assigned officer/admin; status/resolution updates; changing category or priority requires `override_reason` |
| POST | `/complaints/{id}/assign` | Admin; `{department_id, assigned_officer_id, note?}` |
| POST | `/complaints/{id}/status` | Assigned officer/admin; `{status, note?}`; resolution requires a note, rejection must use `/reject` |
| POST | `/complaints/{id}/comments` | Owner/staff; `{content, is_internal?}`; citizens are always public |
| GET | `/complaints/{id}/comments` | Owner/staff; internal notes are hidden from citizens |
| POST | `/complaints/{id}/attachments` | Owner/staff; multipart `file`; max 3 files, 10 MB each |
| GET | `/complaints/attachments/{filename}` | Authenticated and complaint-access checked; returns the file as an attachment |
| POST | `/complaints/{id}/escalate` | Assigned officer/admin; `{escalation_reason}` |
| POST | `/complaints/{id}/reopen` | Complaint owner; `{reason}`; resolved/closed cases within 30 days |
| POST | `/complaints/{id}/reject` | Admin; `{rejection_reason}` required |
| GET | `/complaints/{id}/ai-analysis` | Owner, assigned officer, or admin |
| POST | `/complaints/{id}/ai-override` | Assigned officer/admin; `{category_id?, priority?, override_reason}` |

Feedback is submitted through `POST /feedback?complaint_id={id}` with `{rating: 1..5, comment?}`. It is limited to the owning citizen and resolved/closed complaints.

## Administration and operations

- `/users`: administrator user listing, creation, updates, and soft deactivation (`DELETE /users/{id}`).
- `/departments`: list/create/update/deactivate departments; `/departments/{id}/officers` lists department officers.
- `/categories`: list/create/update/deactivate category-to-department mappings.
- `/assignments`: assignment history, visible to admins and the assigned officer.
- `/notifications`: current user's inbox, unread count, read/unread actions, and bulk read/undo actions.
- `/analytics`: administrator dashboard aggregates.
- `GET /reports/complaints.csv`: administrator CSV export with optional filters.

## AI response fields

`AIAnalysis` includes `suggested_category`, `suggested_department`, `suggested_priority`, `sentiment`, `keywords`, `summary`, `confidence_score`, `reasoning`, `model_version`, and `fallback_used`. `suggested_*` fields preserve the model result; complaint fields hold the currently approved human-facing category/priority. An override never rewrites the original recommendation and requires a reason.
