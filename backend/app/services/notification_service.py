from typing import Optional, Union
from sqlalchemy.orm import Session
from app.models.notification import Notification, NotificationType


def create_notification(
    db: Session,
    user_id: str,
    title: str,
    message: str,
    type: Union[NotificationType, str] = NotificationType.info,
    complaint_id: Optional[str] = None,
) -> Notification:
    """Create and persist a new notification for a specific user."""
    if isinstance(type, str):
        try:
            notification_type = NotificationType(type)
        except ValueError:
            notification_type = NotificationType.info
    else:
        notification_type = type

    notification = Notification(
        user_id=user_id,
        title=title,
        message=message,
        type=notification_type,
        complaint_id=complaint_id,
        is_read=False,
    )
    db.add(notification)
    db.commit()
    db.refresh(notification)
    return notification
