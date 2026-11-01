from typing import Optional
from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User, UserRole
from app.models.complaint import ComplaintPriority, ComplaintStatus
from app.services.report_service import generate_complaints_csv
from app.dependencies import require_role

router = APIRouter(
    prefix="/reports",
    tags=["Reports"],
    dependencies=[Depends(require_role(UserRole.admin))],
)


@router.get("/complaints.csv")
def export_complaints_csv(
    status: Optional[ComplaintStatus] = None,
    priority: Optional[ComplaintPriority] = None,
    department_id: Optional[str] = None,
    category_id: Optional[str] = None,
    start_date: Optional[str] = Query(None, description="ISO formatted start date"),
    end_date: Optional[str] = Query(None, description="ISO formatted end date"),
    db: Session = Depends(get_db),
) -> Response:
    """Admin endpoint to export all complaints matching criteria as a downloadable CSV file."""
    filters = {
        "status": status,
        "priority": priority,
        "department_id": department_id,
        "category_id": category_id,
        "start_date": start_date,
        "end_date": end_date,
    }

    csv_content = generate_complaints_csv(db, filters)

    filename = "grievease_complaints_report.csv"
    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={
            "Content-Disposition": f"attachment; filename={filename}",
            "Cache-Control": "no-cache",
        },
    )
