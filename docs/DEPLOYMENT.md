# Deployment notes

## Configuration

Set these environment variables in the hosting platform (never commit production `.env` files):

- `SECRET_KEY`: long random signing key; required at startup.
- `ENVIRONMENT=production`.
- `DATABASE_URL`: PostgreSQL SQLAlchemy URL, for example `postgresql+psycopg://user:password@host:5432/grievease`.
- `CORS_ORIGINS`: comma-separated frontend origins or a JSON string list.
- `UPLOAD_DIR`: mounted persistent private volume path.
- `MAX_UPLOAD_SIZE`: upload limit in bytes (default 10 MiB).
- Configure SMTP (`SMTP_HOST`, `SMTP_FROM_EMAIL`, credentials/port/TLS) and/or Twilio (`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`) for password-reset delivery. Set `PASSWORD_RESET_DEV_LOG_OTP=false` in production; the development console-code fallback must not be used in production.

## Release steps

1. Install backend dependencies from `backend/requirements.txt`.
2. Run `alembic upgrade head` from `backend/` with production environment variables.
3. Create an administrator using the seed only for a disposable demo, or create a controlled admin account using a reviewed deployment process. Do not expose demo passwords.
4. Run the API with a production ASGI process (for example, Uvicorn behind a TLS reverse proxy); do not enable `--reload`.
5. Install client dependencies and build with `npm install && npm run build`, set `VITE_API_BASE_URL` at build time to the API origin, and serve `frontend/dist` over HTTPS. Commit and use a package lock for repeatable production builds.
6. Persist and back up the PostgreSQL database and the private upload volume. Uploaded evidence is served only through the authenticated API; do not mount the directory as a public static path.

## Operational limits

The demo classifier trains from its bundled synthetic examples in process startup/first analysis. It makes no external calls and reports no real-world accuracy. SQLite and local disk uploads are intended for development/demo use. Production should use PostgreSQL, durable private object storage or a persistent volume, TLS, backups, and operational monitoring.
