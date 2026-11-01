from datetime import datetime
from typing import Optional, List, Any
from pydantic import BaseModel, Field
from app.models.complaint import ComplaintPriority, ComplaintStatus, SentimentType
from app.schemas.user import UserSummary
from app.schemas.department import CategoryResponse, DepartmentResponse


class ComplaintCommentCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=5000)
    is_internal: bool = False


class ComplaintCommentResponse(BaseModel):
    id: str
    complaint_id: str
    author_id: str
    content: str
    is_internal: bool
    created_at: datetime
    author: Optional[UserSummary] = None

    model_config = {"from_attributes": True}


class ComplaintAttachmentResponse(BaseModel):
    id: str
    complaint_id: str
    filename: str
    original_filename: str
    file_type: str
    file_size: int
    uploaded_by_id: str
    created_at: datetime

    model_config = {"from_attributes": True}


class ComplaintTagResponse(BaseModel):
    id: str
    complaint_id: str
    tag: str

    model_config = {"from_attributes": True}


class ComplaintStatusHistoryResponse(BaseModel):
    id: str
    complaint_id: str
    from_status: Optional[ComplaintStatus] = None
    to_status: ComplaintStatus
    changed_by_id: Optional[str] = None
    note: Optional[str] = None
    created_at: datetime
    changed_by: Optional[UserSummary] = None

    model_config = {"from_attributes": True}


class ComplaintAssignmentResponse(BaseModel):
    id: str
    complaint_id: str
    officer_id: str
    assigned_by_id: str
    department_id: str
    note: Optional[str] = None
    created_at: datetime
    officer: Optional[UserSummary] = None
    assigned_by: Optional[UserSummary] = None

    model_config = {"from_attributes": True}


class AIAnalysisResponse(BaseModel):
    id: str
    complaint_id: str
    suggested_category: Optional[str] = None
    suggested_department: Optional[str] = None
    suggested_priority: Optional[ComplaintPriority] = None
    sentiment: Optional[SentimentType] = None
    keywords: List[str] = []
    summary: Optional[str] = None
    confidence_score: Optional[float] = None
    reasoning: Any = None
    model_version: Optional[str] = None
    is_overridden: bool = False
    override_reason: Optional[str] = None
    overridden_by_id: Optional[str] = None
    overridden_at: Optional[datetime] = None
    fallback_used: bool = False
    created_at: datetime

    model_config = {"from_attributes": True}


class FeedbackCreate(BaseModel):
    rating: int = Field(..., ge=1, le=5)
    comment: Optional[str] = None


class FeedbackResponse(BaseModel):
    id: str
    complaint_id: str
    citizen_id: str
    rating: int
    comment: Optional[str] = None
    created_at: datetime
    citizen: Optional[UserSummary] = None

    model_config = {"from_attributes": True}


class ComplaintCreate(BaseModel):
    title: str = Field(..., min_length=5, max_length=255)
    description: str = Field(..., min_length=10, max_length=10000)
    location: Optional[str] = Field(None, max_length=255)
    category_id: Optional[str] = None
    priority: Optional[ComplaintPriority] = ComplaintPriority.medium


class ComplaintUpdate(BaseModel):
    category_id: Optional[str] = None
    priority: Optional[ComplaintPriority] = None
    department_id: Optional[str] = None
    resolution_notes: Optional[str] = Field(None, max_length=5000)
    status: Optional[ComplaintStatus] = None
    override_reason: Optional[str] = Field(None, min_length=5, max_length=1000)


class ComplaintStatusUpdate(BaseModel):
    status: ComplaintStatus
    note: Optional[str] = Field(None, max_length=5000)


class ComplaintAssignRequest(BaseModel):
    department_id: str
    assigned_officer_id: str
    note: Optional[str] = None


class ComplaintEscalateRequest(BaseModel):
    escalation_reason: str = Field(..., min_length=5)


class ComplaintRejectRequest(BaseModel):
    rejection_reason: str = Field(..., min_length=5)


class ComplaintReopenRequest(BaseModel):
    reason: str = Field(..., min_length=5, max_length=1000)


class ComplaintAIOverrideRequest(BaseModel):
    category_id: Optional[str] = None
    priority: Optional[ComplaintPriority] = None
    override_reason: str = Field(..., min_length=5)


class ComplaintResponse(BaseModel):
    id: str
    complaint_number: str
    citizen_id: str
    title: str
    description: str
    location: Optional[str] = None
    category_id: Optional[str] = None
    ai_category_id: Optional[str] = None
    priority: ComplaintPriority
    ai_priority: Optional[ComplaintPriority] = None
    status: ComplaintStatus
    department_id: Optional[str] = None
    assigned_officer_id: Optional[str] = None
    resolution_notes: Optional[str] = None
    resolved_at: Optional[datetime] = None
    is_escalated: bool
    escalation_reason: Optional[str] = None
    rejection_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    # Relationships
    citizen: Optional[UserSummary] = None
    category: Optional[CategoryResponse] = None
    ai_category: Optional[CategoryResponse] = None
    department: Optional[DepartmentResponse] = None
    assigned_officer: Optional[UserSummary] = None
    attachments: List[ComplaintAttachmentResponse] = []
    tags: List[ComplaintTagResponse] = []
    status_history: List[ComplaintStatusHistoryResponse] = []
    comments: List[ComplaintCommentResponse] = []
    assignments: List[ComplaintAssignmentResponse] = []
    ai_analysis: Optional[AIAnalysisResponse] = None
    feedback: Optional[FeedbackResponse] = None

    model_config = {"from_attributes": True}


class ComplaintListItem(BaseModel):
    id: str
    complaint_number: str
    title: str
    location: Optional[str] = None
    priority: ComplaintPriority
    status: ComplaintStatus
    category_name: Optional[str] = None
    ai_category_name: Optional[str] = None
    ai_priority: Optional[ComplaintPriority] = None
    ai_confidence: Optional[float] = None
    department_name: Optional[str] = None
    citizen_name: Optional[str] = None
    assigned_officer_name: Optional[str] = None
    is_escalated: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ComplaintListResponse(BaseModel):
    items: List[ComplaintListItem]
    total: int
    page: int
    per_page: int
    total_pages: int
