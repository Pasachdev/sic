# GrievEase

GrievEase is an SFIC 2026 prototype for complaint and grievance tracking (PS000103). Citizens submit and follow complaints, a local NLP pipeline offers explainable triage, and authorized staff assign, update, and resolve cases.

## What is implemented

- React/Vite responsive client with citizen, officer, and administrator workspaces.
- FastAPI API with JWT access/refresh tokens, bcrypt password hashing, role checks, and ownership checks.
- SQLAlchemy persistence for SQLite locally and PostgreSQL through `DATABASE_URL`.
- Local TF-IDF + Logistic Regression category classification trained on synthetic examples, vocabulary rules, sentiment, priority rules, keyword extraction, and an extractive summary. No paid API or network call is needed. Training data is synthetic and is not government data. AI recommendations are not decisions; authorized staff can override them with a reason.
- Private, authenticated evidence downloads; CSV export; notifications; status history; and feedback.

## Run locally

Requirements: Python 3.10+, Node.js 18+, and npm.

### One-command launcher

From the repository root, run:

```sh
./run_grievease.sh
```

The script creates `backend/.env` with a generated local JWT key if needed, installs missing dependencies, runs migrations and seed setup, and starts both servers. Open <http://127.0.0.1:5173>; press Ctrl+C to stop both processes. Dependency installation needs access to the Python and npm package registries if packages are not already installed. If frontend installation fails, it leaves the API running at <http://127.0.0.1:8000> and explains the npm issue.

### Windows launcher

On Windows, double-click `run_grievease.bat` or run `./run_grievease.ps1` from PowerShell. It performs the same environment setup, migrations, demo seeding, and server startup. If PowerShell blocks scripts, the batch launcher uses a one-time process-scoped execution-policy bypass. Keep the window open while using GrievEase; press Ctrl+C to stop both servers.

1. Prepare backend configuration and environment:

   ```sh
   cd backend
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   cp .env.example .env
   ```

   Set `SECRET_KEY` in `backend/.env` to a random value (for example, `python3 -c 'import secrets; print(secrets.token_urlsafe(48))'`). Keep this file private. The default database is `sqlite:///./grievease.db` and uploads are stored under `backend/uploads/`.

   Password recovery sends codes through SMTP (`SMTP_HOST`, `SMTP_FROM_EMAIL`, and optional SMTP credentials) or Twilio SMS (`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_FROM_NUMBER`). In development, `PASSWORD_RESET_DEV_LOG_OTP` also writes the one-time code and challenge ID to the backend terminal, whether or not a provider is configured. Disable it in production.

2. Initialize schema and demo records:

   ```sh
   alembic upgrade head
   python seed.py
   ```

   To start with a fresh demo dataset, stop the backend and remove `backend/grievease.db` before running these commands. Seeding an already initialized database is intentionally non-destructive and does not overwrite records.

3. Start the API in `backend/`:

   ```sh
   .venv/bin/uvicorn main:app --reload --host 127.0.0.1 --port 8000
   ```

   Interactive API docs: <http://127.0.0.1:8000/docs>. Health check: <http://127.0.0.1:8000/health>.

4. In another terminal, start the client:

   ```sh
   cd frontend
   npm install
   cp .env.example .env
   npm run dev
   ```

   Open the Vite URL shown in the terminal (normally <http://localhost:5173>).

## Demo accounts

All seeded demo accounts use the password listed below. Change these before any shared or deployed demo.

| Role | Email | Password |
|---|---|---|
| Administrator | `admin@grievease.gov` | `Admin@123` |
| Officer (Water) | `officer1@grievease.gov` | `Officer@123` |
| Citizen | `citizen1@example.com` | `Citizen@123` |

More seeded officers cover infrastructure, utilities, education, healthcare, safety, administration, and transit. Their addresses follow `officer2@grievease.gov` through `officer9@grievease.gov`; each uses `Officer@123`.

## Verification

From `backend/`, run `.venv/bin/pytest -q`. From `frontend/`, run `npm run build` after installing npm dependencies. The test suite exercises AI, auth, complaint ownership, assignment, status history, comments, and feedback.

## Documentation

- [Architecture and implementation checklist](ARCHITECTURE.md)
- [API contracts](docs/API.md)
- [Database schema](docs/DATABASE.md)
- [Deployment notes](docs/DEPLOYMENT.md)

The API also publishes OpenAPI documentation at `/docs`.
