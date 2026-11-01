import os
import logging
import traceback
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import create_tables
from app.routers import (
    auth_router,
    complaints_router,
    assignments_router,
    users_router,
    departments_router,
    categories_router,
    notifications_router,
    feedback_router,
    analytics_router,
    reports_router,
)

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("grievease")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifecycle manager for startup and shutdown initialization."""
    logger.info("Initializing GrievEase civic complaint tracking platform...")

    # Ensure upload directory exists
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    logger.info("Upload directory verified: %s", settings.UPLOAD_DIR)

    # Create all database tables
    try:
        create_tables()
        logger.info("Database tables initialized successfully.")
    except Exception as exc:
        logger.exception("Failed to initialize database tables")
        raise RuntimeError("Database initialization failed") from exc

    yield

    logger.info("Shutting down GrievEase platform.")


app = FastAPI(
    title="GrievEase API",
    description="Intelligent Civic Grievance and Complaint Tracking Platform with AI Classification & SLA Monitoring",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# Configure CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global 500 Unhandled Exception Handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Log full trace for internal error and return safe message to client."""
    logger.error(
        "Unhandled 500 Exception on %s %s:\n%s",
        request.method,
        request.url,
        traceback.format_exc(),
    )
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "An unexpected server error occurred. Please try again later."},
    )


# Health check endpoint
@app.get("/health", tags=["Health"])
def health_check():
    """System health status endpoint."""
    return {
        "status": "healthy",
        "service": "GrievEase Backend",
        "version": "1.0.0",
    }


# Include all routers under the /api prefix
app.include_router(auth_router, prefix="/api")
app.include_router(complaints_router, prefix="/api")
app.include_router(assignments_router, prefix="/api")
app.include_router(users_router, prefix="/api")
app.include_router(departments_router, prefix="/api")
app.include_router(categories_router, prefix="/api")
app.include_router(notifications_router, prefix="/api")
app.include_router(feedback_router, prefix="/api")
app.include_router(analytics_router, prefix="/api")
app.include_router(reports_router, prefix="/api")

os.makedirs(settings.UPLOAD_DIR, exist_ok=True)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
