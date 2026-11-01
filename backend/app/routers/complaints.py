import os
import uuid
import math
from datetime import datetime, timedelta
from typing import Optional, List
from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
    Query,
    UploadFile,
    File,
)
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_

from app.config import settings
from app.database import get_db
from app.models.user import User, UserRole
from app.models.department import Department, Category
from app.models.complaint import (
    Complaint,
    ComplaintPriority,
    ComplaintStatus,
    AIAnalysis,
    ComplaintAttachment,
    ComplaintStatusHistory,
    ComplaintComment,
    ComplaintAssignment,
    ComplaintTag,
)
from app.models.notification import NotificationType
from app.schemas.complaint import (
    ComplaintCreate,
    ComplaintUpdate,
    ComplaintStatusUpdate,
    ComplaintAssignRequest,
    ComplaintEscalateRequest,
    ComplaintRejectRequest,
    ComplaintReopenRequest,
    ComplaintAIOverrideRequest,
    ComplaintCommentCreate,
    ComplaintCommentResponse,
    ComplaintAttachmentResponse,
    AIAnalysisResponse,
    ComplaintResponse,
    ComplaintListItem,
    ComplaintListResponse,
)
from app.services.complaint_service import (
    generate_complaint_number,
    run_ai_analysis,
    record_status_history,
    log_audit,
)
from app.services.notification_service import create_notification
from app.dependencies import get_current_active_user, require_role

router = APIRouter(prefix="/complaints", tags=["Complaints"])


def check_complaint_access(complaint: Complaint, user: User) -> None:
    """Verify that current user has permission to view the complaint."""
    if user.role == UserRole.admin:
        return
    if user.role == UserRole.officer:
        if complaint.assigned_officer_id == user.id:
            return
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access forbidden: you are not assigned to this complaint",
        )
    if user.role == UserRole.citizen:
        if complaint.citizen_id == user.id:
            return
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access forbidden: you do not own this complaint",
        )
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")


def check_staff_mutation_access(complaint: Complaint, user: User) -> None:
    """Only administrators and the assigned officer may change complaint records."""
    if user.role == UserRole.admin:
        return
    if user.role == UserRole.officer and complaint.assigned_officer_id == user.id:
        return
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the assigned officer or an administrator may update this complaint")


def validate_category(db: Session, category_id: Optional[str]) -> Optional[Category]:
    if category_id is None:
        return None
    category = db.query(Category).filter(Category.id == category_id, Category.is_active.is_(True)).first()
    if not category:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Category does not exist or is inactive")
    return category


@router.get("", response_model=ComplaintListResponse)
def get_complaints(
    status: Optional[ComplaintStatus] = None,
    priority: Optional[ComplaintPriority] = None,
    category_id: Optional[str] = None,
    department_id: Optional[str] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> ComplaintListResponse:
    """List complaints with role-based visibility and filters."""
    query = db.query(Complaint)

    # Role-based visibility
    if current_user.role == UserRole.citizen:
        query = query.filter(Complaint.citizen_id == current_user.id)
    elif current_user.role == UserRole.officer:
        query = query.filter(Complaint.assigned_officer_id == current_user.id)
    # Admin sees all

    # Apply query filters
    if status is not None:
        query = query.filter(Complaint.status == status)
    if priority is not None:
        query = query.filter(Complaint.priority == priority)
    if category_id is not None:
        query = query.filter(Complaint.category_id == category_id)
    if department_id is not None:
        query = query.filter(Complaint.department_id == department_id)
    if search:
        search_fmt = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Complaint.title.ilike(search_fmt),
                Complaint.description.ilike(search_fmt),
                Complaint.complaint_number.ilike(search_fmt),
                Complaint.location.ilike(search_fmt),
            )
        )

    total = query.count()
    total_pages = math.ceil(total / per_page) if total > 0 else 1
    offset = (page - 1) * per_page
    complaints = query.order_by(Complaint.created_at.desc()).offset(offset).limit(per_page).all()

    items = []
    for c in complaints:
        items.append(
            ComplaintListItem(
                id=c.id,
                complaint_number=c.complaint_number,
                title=c.title,
                location=c.location,
                priority=c.priority,
                status=c.status,
                category_name=c.category.name if c.category else None,
                ai_category_name=c.ai_category.name if c.ai_category else None,
                ai_priority=c.ai_priority,
                ai_confidence=c.ai_analysis.confidence_score if c.ai_analysis else None,
                department_name=c.department.name if c.department else None,
                citizen_name=c.citizen.full_name if c.citizen else None,
                assigned_officer_name=c.assigned_officer.full_name if c.assigned_officer else None,
                is_escalated=c.is_escalated,
                created_at=c.created_at,
                updated_at=c.updated_at,
            )
        )

    return ComplaintListResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        total_pages=total_pages,
    )


@router.post("", response_model=ComplaintResponse, status_code=status.HTTP_201_CREATED)
def submit_complaint(
    req: ComplaintCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.citizen)),
) -> Complaint:
    """Citizen complaint submission. Automatically triggers AI pipeline analysis."""
    complaint_number = generate_complaint_number(db)

    selected_category = validate_category(db, req.category_id)
    complaint = Complaint(
        complaint_number=complaint_number,
        citizen_id=current_user.id,
        title=req.title,
        description=req.description,
        location=req.location,
        category_id=selected_category.id if selected_category else None,
        priority=req.priority or ComplaintPriority.medium,
        status=ComplaintStatus.submitted,
    )
    db.add(complaint)
    db.commit()
    db.refresh(complaint)

    # Initial status history record
    record_status_history(
        db=db,
        complaint_id=complaint.id,
        from_status=None,
        to_status=ComplaintStatus.submitted,
        changed_by_id=current_user.id,
        note="Grievance filed by citizen",
    )

    # Execute AI Analysis
    ai_result = run_ai_analysis(title=complaint.title, description=complaint.description)

    # Attempt to link AI suggested category and department
    suggested_dept_name = ai_result.get("suggested_department")
    suggested_cat_name = ai_result.get("suggested_category")
    matched_cat = (
        db.query(Category).filter(Category.name.ilike(suggested_cat_name)).first()
        if suggested_cat_name
        else None
    )
    # Category-to-department mapping is administrator-configurable and is the
    # source of truth. A classifier's bundled demo label never overrides it.
    matched_dept = matched_cat.department if matched_cat else None
    if matched_dept:
        suggested_dept_name = matched_dept.name

    ai_analysis = AIAnalysis(
        complaint_id=complaint.id,
        suggested_category=suggested_cat_name,
        suggested_department=suggested_dept_name,
        suggested_priority=ai_result.get("suggested_priority"),
        sentiment=ai_result.get("sentiment"),
        summary=ai_result.get("summary"),
        confidence_score=ai_result.get("confidence_score"),
        model_version=ai_result.get("model_version", "1.0.0"),
        fallback_used=ai_result.get("fallback_used", False),
    )
    ai_analysis.keywords = ai_result.get("keywords", [])
    ai_analysis.reasoning = ai_result.get("reasoning", {})

    db.add(ai_analysis)
    for keyword in ai_result.get("keywords", [])[:8]:
        db.add(ComplaintTag(complaint_id=complaint.id, tag=str(keyword)[:100]))

    # Update complaint with AI attributes and move status to ai_analysed
    complaint.ai_category_id = matched_cat.id if matched_cat else None
    complaint.ai_priority = ai_result.get("suggested_priority")
    complaint.status = ComplaintStatus.ai_analysed

    # Set initial department if not specified
    if not complaint.department_id:
        initial_department = selected_category.department if selected_category else None
        if initial_department:
            complaint.department_id = initial_department.id

    db.commit()
    db.refresh(complaint)

    # Status history for AI analysis transition
    record_status_history(
        db=db,
        complaint_id=complaint.id,
        from_status=ComplaintStatus.submitted,
        to_status=ComplaintStatus.ai_analysed,
        changed_by_id=None,
        note="Automated AI triage completed",
    )

    # Notify administrators about new complaint
    admins = db.query(User).filter(User.role == UserRole.admin, User.is_active == True).all()
    for admin in admins:
        create_notification(
            db=db,
            user_id=admin.id,
            title="New Complaint Filed",
            message=f"New grievance #{complaint.complaint_number}: '{complaint.title}' has been submitted.",
            type=NotificationType.info,
            complaint_id=complaint.id,
        )

    log_audit(
        db=db,
        action="CREATE_COMPLAINT",
        entity_type="Complaint",
        entity_id=complaint.id,
        user_id=current_user.id,
        details={"complaint_number": complaint.complaint_number, "priority": complaint.priority.value},
    )

    return complaint


@router.get("/attachments/{filename}")
def serve_attachment(
    filename: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Serve attachment file ensuring role-based access to associated complaint."""
    attachment = db.query(ComplaintAttachment).filter(ComplaintAttachment.filename == filename).first()
    if not attachment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attachment not found")

    complaint = attachment.complaint
    check_complaint_access(complaint, current_user)

    file_path = os.path.join(settings.UPLOAD_DIR, filename)
    if not os.path.isfile(file_path):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Stored file could not be found")

    return FileResponse(
        path=file_path,
        media_type=attachment.file_type,
        filename=attachment.original_filename,
    )


@router.get("/{complaint_id}", response_model=ComplaintResponse)
def get_complaint(
    complaint_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Complaint:
    """Get full complaint details with role-filtered comments and history."""
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found")

    check_complaint_access(complaint, current_user)

    # If user is a citizen, filter out internal comments in the returned object
    if current_user.role == UserRole.citizen:
        complaint.comments = [c for c in complaint.comments if not c.is_internal]

    return complaint


@router.put("/{complaint_id}", response_model=ComplaintResponse)
def update_complaint(
    complaint_id: str,
    req: ComplaintUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.admin, UserRole.officer)),
) -> Complaint:
    """Admin or assigned officer update complaint fields and resolution."""
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found")

    check_staff_mutation_access(complaint, current_user)

    classification_changed = (
        (req.category_id is not None and req.category_id != complaint.category_id)
        or (req.priority is not None and req.priority != complaint.priority)
    )
    if classification_changed and not (req.override_reason or "").strip():
        raise HTTPException(status_code=422, detail="A reason is required when changing category or priority")

    old_status = complaint.status

    if req.category_id is not None:
        validate_category(db, req.category_id)
        complaint.category_id = req.category_id
    if req.priority is not None:
        complaint.priority = req.priority
    if req.department_id is not None:
        if not db.query(Department).filter(Department.id == req.department_id).first():
            raise HTTPException(status_code=422, detail="Department does not exist")
        complaint.department_id = req.department_id
    if req.resolution_notes is not None:
        complaint.resolution_notes = req.resolution_notes
    if req.status is not None and req.status != old_status:
        if req.status == ComplaintStatus.rejected:
            raise HTTPException(status_code=400, detail="Use the rejection action and provide a mandatory reason")
        if req.status == ComplaintStatus.escalated:
            raise HTTPException(status_code=400, detail="Use the escalation action and provide a mandatory reason")
        if req.status == ComplaintStatus.resolved and not (req.resolution_notes or "").strip():
            raise HTTPException(status_code=422, detail="Resolution details are required")
        complaint.status = req.status
        if req.status == ComplaintStatus.resolved:
            complaint.resolved_at = datetime.utcnow()
        record_status_history(
            db=db,
            complaint_id=complaint.id,
            from_status=old_status,
            to_status=req.status,
            changed_by_id=current_user.id,
            note=req.resolution_notes or f"Status transitioned by {current_user.full_name}",
        )
        # Notify citizen
        create_notification(
            db=db,
            user_id=complaint.citizen_id,
            title="Complaint Status Updated",
            message=f"Complaint #{complaint.complaint_number} status updated to {req.status.value}.",
            type=NotificationType.info,
            complaint_id=complaint.id,
        )

    if classification_changed and complaint.ai_analysis:
        complaint.ai_analysis.is_overridden = True
        complaint.ai_analysis.override_reason = req.override_reason.strip()
        complaint.ai_analysis.overridden_by_id = current_user.id
        complaint.ai_analysis.overridden_at = datetime.utcnow()

    db.commit()
    db.refresh(complaint)

    log_audit(
        db=db,
        action="UPDATE_COMPLAINT",
        entity_type="Complaint",
        entity_id=complaint.id,
        user_id=current_user.id,
        details={"status": complaint.status.value, "priority": complaint.priority.value},
    )

    return complaint


@router.post("/{complaint_id}/attachments", response_model=ComplaintAttachmentResponse, status_code=status.HTTP_201_CREATED)
async def upload_attachment(
    complaint_id: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> ComplaintAttachment:
    """Upload an attachment image, pdf, or video to a complaint."""
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found")

    check_complaint_access(complaint, current_user)

    # Validate extension, declared MIME type, size, and file signature. The
    # stored name is generated by the server and never includes user input.
    original_filename = os.path.basename(file.filename or "evidence")
    ext = original_filename.rsplit(".", 1)[-1].lower() if "." in original_filename else ""
    if ext not in settings.ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File extension '{ext}' not allowed. Allowed: {settings.ALLOWED_EXTENSIONS}",
        )

    # Read and validate file size
    contents = await file.read(settings.MAX_UPLOAD_SIZE + 1)
    file_size = len(contents)
    if file_size > settings.MAX_UPLOAD_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File size exceeds maximum allowed limit of {settings.MAX_UPLOAD_SIZE} bytes",
        )
    attachment_count = db.query(ComplaintAttachment).filter(ComplaintAttachment.complaint_id == complaint.id).count()
    if attachment_count >= 3:
        raise HTTPException(status_code=400, detail="A complaint can have at most three evidence files")

    mime_for_ext = {
        "jpg": "image/jpeg", "jpeg": "image/jpeg", "png": "image/png",
        "pdf": "application/pdf", "mp4": "video/mp4", "mov": "video/quicktime",
    }
    declared_type = (file.content_type or "").lower()
    if declared_type and declared_type != mime_for_ext[ext]:
        raise HTTPException(status_code=400, detail="File content type does not match its extension")
    signatures = {
        "jpg": contents.startswith(b"\xff\xd8\xff"),
        "jpeg": contents.startswith(b"\xff\xd8\xff"),
        "png": contents.startswith(b"\x89PNG\r\n\x1a\n"),
        "pdf": contents.startswith(b"%PDF-"),
        "mp4": len(contents) >= 12 and contents[4:8] == b"ftyp",
        "mov": len(contents) >= 12 and contents[4:8] == b"ftyp",
    }
    if not contents or not signatures[ext]:
        raise HTTPException(status_code=400, detail="Uploaded file content is invalid for the selected type")

    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    stored_filename = f"{uuid.uuid4()}.{ext}"
    dest_path = os.path.join(settings.UPLOAD_DIR, stored_filename)

    with open(dest_path, "wb") as f:
        f.write(contents)

    attachment = ComplaintAttachment(
        complaint_id=complaint.id,
        filename=stored_filename,
        original_filename=original_filename,
        file_type=mime_for_ext[ext],
        file_size=file_size,
        uploaded_by_id=current_user.id,
    )
    db.add(attachment)
    db.commit()
    db.refresh(attachment)

    log_audit(
        db=db,
        action="UPLOAD_ATTACHMENT",
        entity_type="ComplaintAttachment",
        entity_id=attachment.id,
        user_id=current_user.id,
        details={"original_filename": file.filename, "size": file_size},
    )

    return attachment


@router.post("/{complaint_id}/status", response_model=ComplaintResponse)
def update_status(
    complaint_id: str,
    req: ComplaintStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.admin, UserRole.officer)),
) -> Complaint:
    """Transition complaint status with historical record and notification."""
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found")

    check_staff_mutation_access(complaint, current_user)
    if req.status == ComplaintStatus.rejected:
        raise HTTPException(status_code=400, detail="Use the rejection action and provide a mandatory reason")
    if req.status == ComplaintStatus.escalated:
        raise HTTPException(status_code=400, detail="Use the escalation action and provide a mandatory reason")
    if req.status == ComplaintStatus.resolved and not (req.note or "").strip():
        raise HTTPException(status_code=422, detail="Resolution details are required")

    old_status = complaint.status
    complaint.status = req.status

    if req.status == ComplaintStatus.resolved:
        complaint.resolved_at = datetime.utcnow()
        if req.note:
            complaint.resolution_notes = req.note

    record_status_history(
        db=db,
        complaint_id=complaint.id,
        from_status=old_status,
        to_status=req.status,
        changed_by_id=current_user.id,
        note=req.note,
    )

    db.commit()
    db.refresh(complaint)

    # Notify citizen
    create_notification(
        db=db,
        user_id=complaint.citizen_id,
        title="Status Changed",
        message=f"Your complaint #{complaint.complaint_number} is now marked as {req.status.value}. {req.note or ''}",
        type=NotificationType.info if req.status != ComplaintStatus.resolved else NotificationType.success,
        complaint_id=complaint.id,
    )

    return complaint


@router.post("/{complaint_id}/assign", response_model=ComplaintResponse)
def assign_complaint(
    complaint_id: str,
    req: ComplaintAssignRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.admin)),
) -> Complaint:
    """Admin assigns complaint to department and officer."""
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found")

    officer = db.query(User).filter(User.id == req.assigned_officer_id, User.role == UserRole.officer).first()
    if not officer:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assigned officer not found")

    department = db.query(Department).filter(Department.id == req.department_id).first()
    if not department:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")
    if officer.department_id != department.id:
        raise HTTPException(status_code=422, detail="Officer must belong to the selected department")

    complaint.department_id = req.department_id
    complaint.assigned_officer_id = req.assigned_officer_id
    old_status = complaint.status
    complaint.status = ComplaintStatus.assigned

    assignment = ComplaintAssignment(
        complaint_id=complaint.id,
        officer_id=officer.id,
        assigned_by_id=current_user.id,
        department_id=department.id,
        note=req.note,
    )
    db.add(assignment)

    record_status_history(
        db=db,
        complaint_id=complaint.id,
        from_status=old_status,
        to_status=ComplaintStatus.assigned,
        changed_by_id=current_user.id,
        note=f"Assigned to {officer.full_name} ({department.name})",
    )

    db.commit()
    db.refresh(complaint)

    # Notify officer
    create_notification(
        db=db,
        user_id=officer.id,
        title="New Complaint Assigned",
        message=f"Complaint #{complaint.complaint_number} '{complaint.title}' has been assigned to you.",
        type=NotificationType.alert,
        complaint_id=complaint.id,
    )

    # Notify citizen
    create_notification(
        db=db,
        user_id=complaint.citizen_id,
        title="Officer Assigned",
        message=f"Complaint #{complaint.complaint_number} has been assigned to {department.name}.",
        type=NotificationType.info,
        complaint_id=complaint.id,
    )

    return complaint


@router.post("/{complaint_id}/comments", response_model=ComplaintCommentResponse, status_code=status.HTTP_201_CREATED)
def add_comment(
    complaint_id: str,
    req: ComplaintCommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> ComplaintComment:
    """Add public or internal comment to complaint."""
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found")

    check_complaint_access(complaint, current_user)

    # Citizens can ONLY post public comments
    is_internal = req.is_internal if current_user.role != UserRole.citizen else False

    comment = ComplaintComment(
        complaint_id=complaint.id,
        author_id=current_user.id,
        content=req.content,
        is_internal=is_internal,
    )
    db.add(comment)
    db.commit()
    db.refresh(comment)

    # Notify party if not internal
    if not is_internal:
        if current_user.role == UserRole.citizen and complaint.assigned_officer_id:
            create_notification(
                db=db,
                user_id=complaint.assigned_officer_id,
                title="Citizen Comment Received",
                message=f"Citizen commented on #{complaint.complaint_number}: '{req.content[:60]}...'",
                type=NotificationType.info,
                complaint_id=complaint.id,
            )
        elif current_user.role in (UserRole.officer, UserRole.admin):
            create_notification(
                db=db,
                user_id=complaint.citizen_id,
                title="Officer Commented on Your Complaint",
                message=f"Update on #{complaint.complaint_number}: '{req.content[:60]}...'",
                type=NotificationType.info,
                complaint_id=complaint.id,
            )

    return comment


@router.get("/{complaint_id}/comments", response_model=List[ComplaintCommentResponse])
def get_comments(
    complaint_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> List[ComplaintComment]:
    """Retrieve comments for a complaint (internal comments hidden from citizens)."""
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found")

    check_complaint_access(complaint, current_user)

    query = db.query(ComplaintComment).filter(ComplaintComment.complaint_id == complaint.id)
    if current_user.role == UserRole.citizen:
        query = query.filter(ComplaintComment.is_internal == False)

    return query.order_by(ComplaintComment.created_at.asc()).all()


@router.post("/{complaint_id}/escalate", response_model=ComplaintResponse)
def escalate_complaint(
    complaint_id: str,
    req: ComplaintEscalateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.admin, UserRole.officer)),
) -> Complaint:
    """Escalate a complaint with mandatory reason."""
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found")

    check_staff_mutation_access(complaint, current_user)

    old_status = complaint.status
    complaint.is_escalated = True
    complaint.escalation_reason = req.escalation_reason
    complaint.status = ComplaintStatus.escalated

    record_status_history(
        db=db,
        complaint_id=complaint.id,
        from_status=old_status,
        to_status=ComplaintStatus.escalated,
        changed_by_id=current_user.id,
        note=f"Escalation: {req.escalation_reason}",
    )

    db.commit()
    db.refresh(complaint)

    # Notify admins
    admins = db.query(User).filter(User.role == UserRole.admin, User.is_active == True).all()
    for admin in admins:
        create_notification(
            db=db,
            user_id=admin.id,
            title="Complaint Escalated",
            message=f"Complaint #{complaint.complaint_number} was escalated: '{req.escalation_reason}'",
            type=NotificationType.warning,
            complaint_id=complaint.id,
        )

    return complaint


@router.post("/{complaint_id}/reopen", response_model=ComplaintResponse)
def reopen_complaint(
    complaint_id: str,
    req: ComplaintReopenRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Complaint:
    """Citizen reopens a resolved or closed complaint within 30 days."""
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found")

    if current_user.role != UserRole.citizen or complaint.citizen_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the complaint owner may reopen it")

    if complaint.status not in (ComplaintStatus.resolved, ComplaintStatus.closed):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only resolved or closed complaints can be reopened",
        )

    # Validate 30-day window
    if complaint.resolved_at and (datetime.utcnow() - complaint.resolved_at) > timedelta(days=30):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Complaints can only be reopened within 30 days of resolution",
        )

    old_status = complaint.status
    complaint.status = ComplaintStatus.reopened
    complaint.resolved_at = None

    record_status_history(
        db=db,
        complaint_id=complaint.id,
        from_status=old_status,
        to_status=ComplaintStatus.reopened,
        changed_by_id=current_user.id,
        note=f"Reopened by citizen: {req.reason.strip()}",
    )

    db.commit()
    db.refresh(complaint)

    # Notify assigned officer or admins
    if complaint.assigned_officer_id:
        create_notification(
            db=db,
            user_id=complaint.assigned_officer_id,
            title="Complaint Reopened",
            message=f"Complaint #{complaint.complaint_number} was reopened by the citizen.",
            type=NotificationType.alert,
            complaint_id=complaint.id,
        )

    return complaint


@router.post("/{complaint_id}/reject", response_model=ComplaintResponse)
def reject_complaint(
    complaint_id: str,
    req: ComplaintRejectRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.admin)),
) -> Complaint:
    """Admin rejects complaint with reason."""
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found")
    if complaint.status in (ComplaintStatus.resolved, ComplaintStatus.closed):
        raise HTTPException(status_code=400, detail="Resolved or closed complaints cannot be rejected")

    old_status = complaint.status
    complaint.status = ComplaintStatus.rejected
    complaint.rejection_reason = req.rejection_reason

    record_status_history(
        db=db,
        complaint_id=complaint.id,
        from_status=old_status,
        to_status=ComplaintStatus.rejected,
        changed_by_id=current_user.id,
        note=f"Rejected: {req.rejection_reason}",
    )

    db.commit()
    db.refresh(complaint)

    # Notify citizen
    create_notification(
        db=db,
        user_id=complaint.citizen_id,
        title="Complaint Rejected",
        message=f"Your complaint #{complaint.complaint_number} was rejected: {req.rejection_reason}",
        type=NotificationType.warning,
        complaint_id=complaint.id,
    )

    return complaint


@router.get("/{complaint_id}/ai-analysis", response_model=AIAnalysisResponse)
def get_ai_analysis(
    complaint_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> AIAnalysis:
    """Fetch AI Analysis details for complaint."""
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found")

    check_complaint_access(complaint, current_user)

    if not complaint.ai_analysis:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="AI analysis not found for this complaint")

    return complaint.ai_analysis


@router.post("/{complaint_id}/ai-override", response_model=ComplaintResponse)
@router.put("/{complaint_id}/ai-override", response_model=ComplaintResponse, include_in_schema=False)
def override_ai_analysis(
    complaint_id: str,
    req: ComplaintAIOverrideRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.admin, UserRole.officer)),
) -> Complaint:
    """Admin or officer manually overrides AI category or priority recommendation."""
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found")

    if not complaint.ai_analysis:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="AI analysis record does not exist")

    check_staff_mutation_access(complaint, current_user)
    validate_category(db, req.category_id)

    ai = complaint.ai_analysis
    ai.is_overridden = True
    ai.override_reason = req.override_reason
    ai.overridden_by_id = current_user.id
    ai.overridden_at = datetime.utcnow()

    if req.category_id is not None:
        validate_category(db, req.category_id)
        complaint.category_id = req.category_id
    if req.priority is not None:
        complaint.priority = req.priority

    db.commit()
    db.refresh(complaint)

    log_audit(
        db=db,
        action="OVERRIDE_AI_ANALYSIS",
        entity_type="AIAnalysis",
        entity_id=ai.id,
        user_id=current_user.id,
        details={"override_reason": req.override_reason, "new_priority": str(req.priority)},
    )

    return complaint
