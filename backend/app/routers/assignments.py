from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User, UserRole
from app.models.complaint import Complaint, ComplaintStatus, ComplaintAssignment
from app.models.department import Department
from app.models.notification import NotificationType
from app.schemas.complaint import ComplaintAssignmentResponse, ComplaintAssignRequest
from app.services.complaint_service import record_status_history, log_audit
from app.services.notification_service import create_notification
from app.dependencies import get_current_active_user, require_role

router = APIRouter(prefix="/assignments", tags=["Assignments"])


@router.get("", response_model=List[ComplaintAssignmentResponse])
def get_assignments(
    complaint_id: Optional[str] = None,
    officer_id: Optional[str] = None,
    department_id: Optional[str] = None,
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> List[ComplaintAssignment]:
    """List complaint assignments with role-based filtering."""
    query = db.query(ComplaintAssignment)

    if current_user.role == UserRole.officer:
        query = query.filter(ComplaintAssignment.officer_id == current_user.id)
    elif current_user.role == UserRole.citizen:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Citizens cannot view assignment records",
        )
    else:
        # Admin
        if officer_id:
            query = query.filter(ComplaintAssignment.officer_id == officer_id)
        if department_id:
            query = query.filter(ComplaintAssignment.department_id == department_id)

    if complaint_id:
        query = query.filter(ComplaintAssignment.complaint_id == complaint_id)

    return query.order_by(ComplaintAssignment.created_at.desc()).limit(limit).all()


@router.get("/{complaint_id}", response_model=List[ComplaintAssignmentResponse])
def get_assignments_for_complaint(
    complaint_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.admin, UserRole.officer)),
) -> List[ComplaintAssignment]:
    """Get all assignments for a specific complaint."""
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found")
    if current_user.role == UserRole.officer and complaint.assigned_officer_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You are not assigned to this complaint")

    return (
        db.query(ComplaintAssignment)
        .filter(ComplaintAssignment.complaint_id == complaint_id)
        .order_by(ComplaintAssignment.created_at.desc())
        .all()
    )


@router.post("", response_model=ComplaintAssignmentResponse, status_code=status.HTTP_201_CREATED)
def create_assignment(
    complaint_id: str,
    req: ComplaintAssignRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.admin)),
) -> ComplaintAssignment:
    """Admin assigns or reassigns complaint to officer and department."""
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found")

    officer = db.query(User).filter(User.id == req.assigned_officer_id, User.role == UserRole.officer).first()
    if not officer:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Officer not found")

    dept = db.query(Department).filter(Department.id == req.department_id).first()
    if not dept:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")
    if officer.department_id != dept.id:
        raise HTTPException(status_code=422, detail="Officer must belong to the selected department")

    old_status = complaint.status
    complaint.department_id = dept.id
    complaint.assigned_officer_id = officer.id
    complaint.status = ComplaintStatus.assigned

    assignment = ComplaintAssignment(
        complaint_id=complaint.id,
        officer_id=officer.id,
        assigned_by_id=current_user.id,
        department_id=dept.id,
        note=req.note,
    )
    db.add(assignment)

    record_status_history(
        db=db,
        complaint_id=complaint.id,
        from_status=old_status,
        to_status=ComplaintStatus.assigned,
        changed_by_id=current_user.id,
        note=f"Assigned to {officer.full_name} ({dept.name})",
    )

    db.commit()
    db.refresh(assignment)

    # Notifications
    create_notification(
        db=db,
        user_id=officer.id,
        title="Grievance Assigned to You",
        message=f"Complaint #{complaint.complaint_number} has been assigned to you. Note: {req.note or 'N/A'}",
        type=NotificationType.alert,
        complaint_id=complaint.id,
    )
    create_notification(
        db=db,
        user_id=complaint.citizen_id,
        title="Complaint Assigned to Officer",
        message=f"Complaint #{complaint.complaint_number} assigned to {dept.name}.",
        type=NotificationType.info,
        complaint_id=complaint.id,
    )

    log_audit(
        db=db,
        action="ASSIGN_COMPLAINT",
        entity_type="Complaint",
        entity_id=complaint.id,
        user_id=current_user.id,
        details={"officer_id": officer.id, "department_id": dept.id},
    )

    return assignment
