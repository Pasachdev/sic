from datetime import datetime, timedelta
from typing import List, Dict
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.models.user import User, UserRole
from app.models.department import Department, Category
from app.models.complaint import Complaint, ComplaintStatus, ComplaintPriority
from app.schemas.analytics import (
    SummaryAnalyticsResponse,
    CategoryAnalyticsItem,
    StatusAnalyticsItem,
    DepartmentAnalyticsItem,
    TrendDataPoint,
    SLABreachItem,
)
from app.dependencies import require_role

router = APIRouter(
    prefix="/analytics",
    tags=["Analytics"],
    dependencies=[Depends(require_role(UserRole.admin))],
)


@router.get("/summary", response_model=SummaryAnalyticsResponse)
def get_summary_analytics(db: Session = Depends(get_db)) -> SummaryAnalyticsResponse:
    """Summary overview metrics including total, status breakdown, SLA breaches, and resolution averages."""
    total_complaints = db.query(Complaint).count()

    closed_statuses = [ComplaintStatus.resolved, ComplaintStatus.closed, ComplaintStatus.rejected]
    open_complaints = db.query(Complaint).filter(~Complaint.status.in_(closed_statuses)).count()
    resolved_complaints = (
        db.query(Complaint)
        .filter(Complaint.status.in_([ComplaintStatus.resolved, ComplaintStatus.closed]))
        .count()
    )

    # Status counts
    status_records = db.query(Complaint.status, func.count(Complaint.id)).group_by(Complaint.status).all()
    status_counts: Dict[str, int] = {s.value: 0 for s in ComplaintStatus}
    for st, count in status_records:
        val = st.value if hasattr(st, "value") else str(st)
        status_counts[val] = count

    # Priority counts
    priority_records = (
        db.query(Complaint.priority, func.count(Complaint.id)).group_by(Complaint.priority).all()
    )
    priority_counts: Dict[str, int] = {p.value: 0 for p in ComplaintPriority}
    for pr, count in priority_records:
        val = pr.value if hasattr(pr, "value") else str(pr)
        priority_counts[val] = count

    # Calculate average resolution hours
    resolved_list = (
        db.query(Complaint)
        .filter(Complaint.resolved_at != None)
        .all()
    )
    if resolved_list:
        total_hours = sum(
            (c.resolved_at - c.created_at).total_seconds() / 3600.0 for c in resolved_list
        )
        avg_resolution_hours = round(total_hours / len(resolved_list), 2)
    else:
        avg_resolution_hours = 0.0

    # Count SLA Breaches
    now = datetime.utcnow()
    sla_breaches = 0
    all_complaints = db.query(Complaint).all()
    for c in all_complaints:
        sla_limit = c.department.sla_hours if c.department and c.department.sla_hours else 72
        if c.resolved_at:
            duration = (c.resolved_at - c.created_at).total_seconds() / 3600.0
            if duration > sla_limit:
                sla_breaches += 1
        elif c.status not in closed_statuses:
            duration = (now - c.created_at).total_seconds() / 3600.0
            if duration > sla_limit:
                sla_breaches += 1

    return SummaryAnalyticsResponse(
        total_complaints=total_complaints,
        open_complaints=open_complaints,
        resolved_complaints=resolved_complaints,
        status_counts=status_counts,
        priority_counts=priority_counts,
        avg_resolution_hours=avg_resolution_hours,
        sla_breach_count=sla_breaches,
    )


@router.get("/by-category", response_model=List[CategoryAnalyticsItem])
def get_complaints_by_category(db: Session = Depends(get_db)) -> List[CategoryAnalyticsItem]:
    """Breakdown of complaints categorized with percentage share."""
    total_complaints = db.query(Complaint).count()
    if total_complaints == 0:
        return []

    records = (
        db.query(
            Complaint.category_id,
            Category.name,
            func.count(Complaint.id).label("count"),
        )
        .outerjoin(Category, Complaint.category_id == Category.id)
        .group_by(Complaint.category_id, Category.name)
        .all()
    )

    items = []
    for cat_id, cat_name, count in records:
        name = cat_name or "Unassigned / General"
        pct = round((count / total_complaints) * 100, 2)
        items.append(
            CategoryAnalyticsItem(
                category_id=cat_id,
                category_name=name,
                count=count,
                percentage=pct,
            )
        )

    return sorted(items, key=lambda x: x.count, reverse=True)


@router.get("/by-status", response_model=List[StatusAnalyticsItem])
def get_complaints_by_status(db: Session = Depends(get_db)) -> List[StatusAnalyticsItem]:
    """Breakdown of complaints across all statuses."""
    total = db.query(Complaint).count()
    if total == 0:
        return []

    records = db.query(Complaint.status, func.count(Complaint.id)).group_by(Complaint.status).all()
    items = []
    for st, count in records:
        st_val = st.value if hasattr(st, "value") else str(st)
        items.append(
            StatusAnalyticsItem(
                status=st_val,
                count=count,
                percentage=round((count / total) * 100, 2),
            )
        )
    return sorted(items, key=lambda x: x.count, reverse=True)


@router.get("/by-department", response_model=List[DepartmentAnalyticsItem])
def get_complaints_by_department(db: Session = Depends(get_db)) -> List[DepartmentAnalyticsItem]:
    """Departmental performance analytics: caseload, resolution speed, and SLA compliance."""
    departments = db.query(Department).all()
    result = []

    for dept in departments:
        dept_complaints = db.query(Complaint).filter(Complaint.department_id == dept.id).all()
        total_assigned = len(dept_complaints)

        resolved_complaints = [
            c for c in dept_complaints if c.status in (ComplaintStatus.resolved, ComplaintStatus.closed)
        ]
        open_complaints = [
            c for c in dept_complaints if c.status not in (ComplaintStatus.resolved, ComplaintStatus.closed, ComplaintStatus.rejected)
        ]

        resolved_count = len(resolved_complaints)
        open_count = len(open_complaints)

        # Average resolution time
        resolved_with_time = [c for c in resolved_complaints if c.resolved_at]
        if resolved_with_time:
            total_hours = sum(
                (c.resolved_at - c.created_at).total_seconds() / 3600.0 for c in resolved_with_time
            )
            avg_hours = round(total_hours / len(resolved_with_time), 2)
            within_sla_count = sum(
                1 for c in resolved_with_time if ((c.resolved_at - c.created_at).total_seconds() / 3600.0) <= dept.sla_hours
            )
            compliance = round((within_sla_count / len(resolved_with_time)) * 100, 2)
        else:
            avg_hours = 0.0
            compliance = 100.0

        result.append(
            DepartmentAnalyticsItem(
                department_id=dept.id,
                department_name=dept.name,
                department_code=dept.code,
                total_assigned=total_assigned,
                resolved_count=resolved_count,
                open_count=open_count,
                avg_resolution_hours=avg_hours,
                sla_compliance_rate=compliance,
            )
        )

    return result


@router.get("/trend", response_model=List[TrendDataPoint])
def get_complaint_trends(days: int = 30, db: Session = Depends(get_db)) -> List[TrendDataPoint]:
    """Daily trend analysis of complaint submissions and resolutions over the past N days."""
    today = datetime.utcnow().date()
    start_date = today - timedelta(days=days - 1)

    # Initialize daily map
    trend_map: Dict[str, Dict[str, int]] = {}
    curr = start_date
    while curr <= today:
        date_str = curr.strftime("%Y-%m-%d")
        trend_map[date_str] = {"submitted": 0, "resolved": 0}
        curr += timedelta(days=1)

    # Query complaints in date range
    start_datetime = datetime.combine(start_date, datetime.min.time())
    complaints = db.query(Complaint).filter(Complaint.created_at >= start_datetime).all()

    for c in complaints:
        c_date_str = c.created_at.strftime("%Y-%m-%d")
        if c_date_str in trend_map:
            trend_map[c_date_str]["submitted"] += 1

    resolved_complaints = (
        db.query(Complaint)
        .filter(Complaint.resolved_at >= start_datetime)
        .all()
    )
    for c in resolved_complaints:
        if c.resolved_at:
            r_date_str = c.resolved_at.strftime("%Y-%m-%d")
            if r_date_str in trend_map:
                trend_map[r_date_str]["resolved"] += 1

    result = []
    for d_str, counts in sorted(trend_map.items()):
        result.append(
            TrendDataPoint(
                date=d_str,
                submitted_count=counts["submitted"],
                resolved_count=counts["resolved"],
            )
        )

    return result


@router.get("/sla", response_model=List[SLABreachItem])
def get_sla_breaches(db: Session = Depends(get_db)) -> List[SLABreachItem]:
    """Retrieve all open complaints that have breached their department SLA threshold."""
    now = datetime.utcnow()
    closed_statuses = [ComplaintStatus.resolved, ComplaintStatus.closed, ComplaintStatus.rejected]

    open_complaints = db.query(Complaint).filter(~Complaint.status.in_(closed_statuses)).all()
    breaches = []

    for c in open_complaints:
        sla_hours = c.department.sla_hours if c.department and c.department.sla_hours else 72
        elapsed = (now - c.created_at).total_seconds() / 3600.0
        if elapsed > sla_hours:
            breaches.append(
                SLABreachItem(
                    complaint_id=c.id,
                    complaint_number=c.complaint_number,
                    title=c.title,
                    department_name=c.department.name if c.department else None,
                    assigned_officer_name=c.assigned_officer.full_name if c.assigned_officer else None,
                    created_at=c.created_at,
                    elapsed_hours=round(elapsed, 1),
                    sla_hours=sla_hours,
                    overdue_hours=round(elapsed - sla_hours, 1),
                    priority=c.priority,
                    status=c.status,
                )
            )

    return sorted(breaches, key=lambda x: x.overdue_hours, reverse=True)
