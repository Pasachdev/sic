from app.routers.auth import router as auth_router
from app.routers.complaints import router as complaints_router
from app.routers.assignments import router as assignments_router
from app.routers.users import router as users_router
from app.routers.departments import router as departments_router
from app.routers.categories import router as categories_router
from app.routers.notifications import router as notifications_router
from app.routers.feedback import router as feedback_router
from app.routers.analytics import router as analytics_router
from app.routers.reports import router as reports_router

__all__ = [
    "auth_router",
    "complaints_router",
    "assignments_router",
    "users_router",
    "departments_router",
    "categories_router",
    "notifications_router",
    "feedback_router",
    "analytics_router",
    "reports_router",
]
