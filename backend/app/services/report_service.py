import csv
import io
from datetime import datetime
from typing import Dict, Any, Optional
from sqlalchemy.orm import Session
from sqlalchemy import and_

from app.models.complaint import Complaint
from app.models.user import User
from app.models.department import Department, Category


def _spreadsheet_safe(value: Any) -> Any:
    """Prevent user-controlled CSV text from being evaluated as a formula."""
    if isinstance(value, str) and value.lstrip().startswith(("=", "+", "-", "@", "\t", "\r")):
        return "'" + value
    return value


def generate_complaints_csv(db: Session, filters: Optional[Dict[str, Any]] = None) -> str:
    """Generate a RFC 4180 compliant CSV string of complaints matching query filters."""
    filters = filters or {}
    query = db.query(Complaint)

    conditions = []

    if filters.get("status"):
        conditions.append(Complaint.status == filters["status"])

    if filters.get("priority"):
        conditions.append(Complaint.priority == filters["priority"])

    if filters.get("department_id"):
        conditions.append(Complaint.department_id == filters["department_id"])

    if filters.get("category_id"):
        conditions.append(Complaint.category_id == filters["category_id"])

    if filters.get("start_date"):
        try:
            start_dt = datetime.fromisoformat(filters["start_date"].replace("Z", "+00:00"))
            conditions.append(Complaint.created_at >= start_dt)
        except Exception:
            pass

    if filters.get("end_date"):
        try:
            end_dt = datetime.fromisoformat(filters["end_date"].replace("Z", "+00:00"))
            conditions.append(Complaint.created_at <= end_dt)
        except Exception:
            pass

    if conditions:
        query = query.filter(and_(*conditions))

    complaints = query.order_by(Complaint.created_at.desc()).all()

    output = io.StringIO()
    writer = csv.writer(output, quoting=csv.QUOTE_MINIMAL)

    # Write CSV Header
    headers = [
        "Complaint Number",
        "Title",
        "Category",
        "Priority",
        "Status",
        "Citizen Email",
        "Citizen Name",
        "Department",
        "Assigned Officer",
        "Created At",
        "Resolved At",
        "Resolution Notes",
        "Is Escalated",
    ]
    writer.writerow(headers)

    for c in complaints:
        citizen_email = c.citizen.email if c.citizen else ""
        citizen_name = c.citizen.full_name if c.citizen else ""
        category_name = c.category.name if c.category else ""
        department_name = c.department.name if c.department else ""
        officer_name = c.assigned_officer.full_name if c.assigned_officer else ""
        created_str = c.created_at.strftime("%Y-%m-%d %H:%M:%S") if c.created_at else ""
        resolved_str = c.resolved_at.strftime("%Y-%m-%d %H:%M:%S") if c.resolved_at else ""

        writer.writerow([_spreadsheet_safe(value) for value in [
            c.complaint_number,
            c.title,
            category_name,
            c.priority.value if hasattr(c.priority, "value") else str(c.priority),
            c.status.value if hasattr(c.status, "value") else str(c.status),
            citizen_email,
            citizen_name,
            department_name,
            officer_name,
            created_str,
            resolved_str,
            c.resolution_notes or "",
            "Yes" if c.is_escalated else "No",
        ]])

    return output.getvalue()
