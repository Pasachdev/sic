import logging
from datetime import datetime
from typing import Optional, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.models.complaint import (
    Complaint,
    AIAnalysis,
    ComplaintPriority,
    ComplaintStatus,
    SentimentType,
    ComplaintStatusHistory,
)
from app.models.audit import AuditLog

logger = logging.getLogger(__name__)


def generate_complaint_number(db: Session) -> str:
    """Generate a unique complaint number formatted as GRV-YYYYMMDD-NNNN."""
    today_str = datetime.utcnow().strftime("%Y%m%d")
    prefix = f"GRV-{today_str}-"

    # Query highest complaint number for today
    last_complaint = (
        db.query(Complaint.complaint_number)
        .filter(Complaint.complaint_number.like(f"{prefix}%"))
        .order_by(Complaint.complaint_number.desc())
        .first()
    )

    if last_complaint and last_complaint[0]:
        try:
            last_seq = int(last_complaint[0].split("-")[-1])
            new_seq = last_seq + 1
        except ValueError:
            count = (
                db.query(func.count(Complaint.id))
                .filter(Complaint.complaint_number.like(f"{prefix}%"))
                .scalar()
                or 0
            )
            new_seq = count + 1
    else:
        new_seq = 1

    complaint_number = f"{prefix}{new_seq:04d}"

    # Ensure uniqueness in case of race condition
    while db.query(Complaint.id).filter(Complaint.complaint_number == complaint_number).first():
        new_seq += 1
        complaint_number = f"{prefix}{new_seq:04d}"

    return complaint_number


def run_ai_analysis(title: str, description: str) -> Dict[str, Any]:
    """Execute AI analysis on complaint content using the AI pipeline or fallback."""
    try:
        from app.ai.pipeline import analyze_complaint

        return analyze_complaint(title=title, description=description)
    except Exception as exc:
        logger.warning("AI pipeline import/execution failed (%s), using default rule-based analysis.", exc)
        return _fallback_ai_analysis(title, description)


def _fallback_ai_analysis(title: str, description: str) -> Dict[str, Any]:
    """Robust rule-based heuristic fallback for AI complaint analysis."""
    text = f"{title} {description}".lower()

    # Priority determination
    urgent_keywords = ["emergency", "hazard", "fire", "danger", "burst", "collapse", "critical", "injury", "electric shock"]
    high_keywords = ["leak", "overflow", "pothole", "broken", "severe", "garbage", "accident", "damage", "no water"]
    medium_keywords = ["delay", "maintenance", "noise", "light", "street light", "clean", "traffic"]

    if any(k in text for k in urgent_keywords):
        suggested_priority = ComplaintPriority.critical
        sentiment = SentimentType.urgent
    elif any(k in text for k in high_keywords):
        suggested_priority = ComplaintPriority.high
        sentiment = SentimentType.negative
    elif any(k in text for k in medium_keywords):
        suggested_priority = ComplaintPriority.medium
        sentiment = SentimentType.neutral
    else:
        suggested_priority = ComplaintPriority.low
        sentiment = SentimentType.neutral

    # Department and category heuristic matching
    if any(k in text for k in ["water", "sewage", "drain", "leak", "pipe", "overflow"]):
        suggested_dept = "Water & Sanitation Dept"
        suggested_cat = "Water Supply"
    elif any(k in text for k in ["road", "pothole", "bridge", "asphalt", "footpath", "construction"]):
        suggested_dept = "Infrastructure Dept"
        suggested_cat = "Roads and Infrastructure"
    elif any(k in text for k in ["light", "street light", "lamp", "dark", "electricity", "pole"]):
        suggested_dept = "Public Services Dept"
        suggested_cat = "Electricity"
    elif any(k in text for k in ["garbage", "waste", "trash", "dump", "debris", "cleanliness"]):
        suggested_dept = "Public Services Dept"
        suggested_cat = "Sanitation and Waste Management"
    elif any(k in text for k in ["health", "hospital", "food", "hygiene", "mosquito", "dengue", "safety"]):
        suggested_dept = "Healthcare Dept"
        suggested_cat = "Healthcare"
    elif any(k in text for k in ["noise", "loudspeaker", "music", "disturbance"]):
        suggested_dept = "Public Safety Dept"
        suggested_cat = "Public Safety"
    elif any(k in text for k in ["dog", "animal", "stray", "cattle", "bite"]):
        suggested_dept = "Public Safety Dept"
        suggested_cat = "Public Safety"
    elif any(k in text for k in ["traffic", "signal", "jam", "congestion"]):
        suggested_dept = "Infrastructure Dept"
        suggested_cat = "Roads and Infrastructure"
    elif any(k in text for k in ["school", "student", "teacher", "classroom"]):
        suggested_dept = "Education Dept"
        suggested_cat = "Education"
    elif any(k in text for k in ["bus", "transit", "metro", "route"]):
        suggested_dept = "Public Transport Dept"
        suggested_cat = "Public Transport"
    elif any(k in text for k in ["certificate", "permit", "license", "pension", "application"]):
        suggested_dept = "Administrative Dept"
        suggested_cat = "Administrative Services"
    else:
        suggested_dept = "Administrative Dept"
        suggested_cat = "Other"

    # Extract keywords
    words = [w.strip(".,!?:;\"'()[]{}") for w in text.split()]
    stopwords = {
        "the", "is", "at", "which", "on", "and", "a", "an", "in", "to", "for", "with",
        "of", "by", "from", "up", "about", "into", "over", "after", "it", "this", "that",
        "there", "was", "were", "been", "have", "has", "had", "be", "are", "very", "please"
    }
    extracted_keywords = list(dict.fromkeys([w for w in words if len(w) > 3 and w not in stopwords]))[:6]

    summary = (title[:120] + "...") if len(title) > 120 else title

    return {
        "suggested_category": suggested_cat,
        "suggested_department": suggested_dept,
        "suggested_priority": suggested_priority,
        "sentiment": sentiment,
        "keywords": extracted_keywords,
        "summary": summary,
        # Execution failure means no calibrated confidence can be reported.
        "confidence_score": 0.0,
        "reasoning": {
            "dept_reason": f"Matched civic domain terms for {suggested_dept}.",
            "priority_reason": f"Heuristic analysis flagged priority as {suggested_priority.value}.",
            "model": "rule_based_fallback_v1",
            "fallback_disclosure": "Statistical classifier was unavailable; this low-confidence rule-based result must be reviewed by a human.",
        },
        "model_version": "1.0.0-fallback",
        "fallback_used": True,
    }


def record_status_history(
    db: Session,
    complaint_id: str,
    from_status: Optional[ComplaintStatus],
    to_status: ComplaintStatus,
    changed_by_id: Optional[str] = None,
    note: Optional[str] = None,
) -> ComplaintStatusHistory:
    """Record a complaint status transition."""
    history = ComplaintStatusHistory(
        complaint_id=complaint_id,
        from_status=from_status,
        to_status=to_status,
        changed_by_id=changed_by_id,
        note=note,
    )
    db.add(history)
    db.commit()
    db.refresh(history)
    return history


def log_audit(
    db: Session,
    action: str,
    entity_type: str,
    entity_id: Optional[str] = None,
    user_id: Optional[str] = None,
    details: Optional[Any] = None,
    ip_address: Optional[str] = None,
) -> AuditLog:
    """Create an audit log record for security and regulatory compliance."""
    audit = AuditLog(
        user_id=user_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        ip_address=ip_address,
    )
    audit.details = details
    db.add(audit)
    db.commit()
    db.refresh(audit)
    return audit
