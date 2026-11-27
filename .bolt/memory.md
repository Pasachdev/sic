# Project memory

## Product intent & audience

- **Grievease**: grievance/complaint management platform for government use.
- Three user roles with distinct dashboards: **citizen**, **officer**, **admin**.
- Citizens submit complaints; officers and admins manage/resolve them.
- Backend includes an AI pipeline (purpose not fully detailed — likely complaint classification or assistance).

## Brand personality & voice

- Government/civic service tone; professional, clear, and trustworthy.
- Demo accounts use `@grievease.gov` domain.

## Visual design & UX direction

- **Frontend**: React SPA built with Vite; entry is `frontend/index.html` → `/src/main.jsx`.
- Role-based dashboards (citizen, officer, admin) each with dedicated pages.
- State managed via React Context API.
- API clients abstract backend communication.
- Dev server runs on port 5173 (Vite default).
- Removed orphaned static demo files (`app.js`, `data.js`, `style.css`) — avoid reintroducing non-Vite static assets at frontend root.

## Decisions, constraints & rationale

- **Backend**: FastAPI with modular structure (routers, models, services, AI pipeline).
- `backend/config.py` hard-fails if `SECRET_KEY` is empty — `.env` (not committed) is required to boot; `.env.example` is the template.
- `backend/.env` was created with a generated secret key so the server starts.
- **Test suite**: 23 backend tests covering auth, AI, complaints, ownership, password reset — all passing.
- Frontend production build verified; all pages compile.
- `run_grievease.sh` script starts both frontend and backend in one command.
- Demo login: `admin@grievease.gov` / `Admin@123` (other demo accounts in README).

## Open questions & assumptions

- AI pipeline scope and model details not fully explored.
- Database choice and configuration not confirmed from this turn.
- Deployment environment and production env setup not discussed.
- No `.bolt/prompt` file present yet — no explicit global instructions to reference.