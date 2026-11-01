from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query, Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.notification import Notification
from app.schemas.notification import (
    NotificationResponse,
    NotificationListResponse,
    UnreadCountResponse,
    MarkNotificationsUnreadRequest,
)
from app.dependencies import get_current_active_user

router = APIRouter(prefix="/notifications", tags=["Notifications"])


@router.get("", response_model=NotificationListResponse)
def get_notifications(
    response: Response,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    is_read: Optional[bool] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> NotificationListResponse:
    """Retrieve current user's notifications, paginated with unread count in header."""
    query = db.query(Notification).filter(Notification.user_id == current_user.id)

    if is_read is not None:
        query = query.filter(Notification.is_read == is_read)

    total = query.count()
    unread_count = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id, Notification.is_read == False)
        .count()
    )

    # Expose unread count in response headers
    response.headers["X-Unread-Count"] = str(unread_count)

    offset = (page - 1) * per_page
    notifications = (
        query.order_by(Notification.created_at.desc())
        .offset(offset)
        .limit(per_page)
        .all()
    )

    items = [NotificationResponse.model_validate(n) for n in notifications]

    return NotificationListResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        unread_count=unread_count,
    )


@router.get("/unread-count", response_model=UnreadCountResponse)
def get_unread_count(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> UnreadCountResponse:
    """Return count of unread notifications for current user."""
    count = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id, Notification.is_read == False)
        .count()
    )
    return UnreadCountResponse(unread_count=count)


@router.put("/{notification_id}/read", response_model=NotificationResponse)
def mark_as_read(
    notification_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Notification:
    """Mark a specific notification as read."""
    notification = (
        db.query(Notification)
        .filter(Notification.id == notification_id, Notification.user_id == current_user.id)
        .first()
    )
    if not notification:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found")

    notification.is_read = True
    db.commit()
    db.refresh(notification)
    return notification


@router.put("/{notification_id}/unread", response_model=NotificationResponse)
def mark_as_unread(
    notification_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Notification:
    """Undo marking a notification as read, restricted to its owner."""
    notification = (
        db.query(Notification)
        .filter(Notification.id == notification_id, Notification.user_id == current_user.id)
        .first()
    )
    if not notification:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found")

    notification.is_read = False
    db.commit()
    db.refresh(notification)
    return notification


@router.put("/unread")
def mark_selected_as_unread(
    req: MarkNotificationsUnreadRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> dict:
    """Undo a bulk read action for the supplied notifications owned by the user."""
    if not req.notification_ids:
        return {"updated_count": 0}

    updated_count = (
        db.query(Notification)
        .filter(
            Notification.user_id == current_user.id,
            Notification.id.in_(req.notification_ids),
        )
        .update({Notification.is_read: False}, synchronize_session=False)
    )
    db.commit()
    return {"updated_count": updated_count}


@router.put("/read-all")
def mark_all_as_read(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> dict:
    """Mark all unread notifications as read for current user."""
    unread_ids = [
        row[0]
        for row in db.query(Notification.id).filter(
            Notification.user_id == current_user.id,
            Notification.is_read == False,
        ).all()
    ]
    updated_count = 0
    if unread_ids:
        updated_count = (
            db.query(Notification)
            .filter(Notification.user_id == current_user.id, Notification.id.in_(unread_ids))
            .update({Notification.is_read: True}, synchronize_session=False)
        )
    db.commit()
    return {
        "message": f"Successfully marked {updated_count} notifications as read",
        "updated_count": updated_count,
        "notification_ids": unread_ids,
    }
