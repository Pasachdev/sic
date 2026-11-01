from datetime import datetime
from typing import Dict, List, Optional
from pydantic import BaseModel
from app.models.complaint import ComplaintPriority, ComplaintStatus


class SummaryAnalyticsResponse(BaseModel):
    total_complaints: int
    open_complaints: int
    resolved_complaints: int
    status_counts: Dict[str, int]
    priority_counts: Dict[str, int]
    avg_resolution_hours: float
    sla_breach_count: int


class CategoryAnalyticsItem(BaseModel):
    category_id: Optional[str] = None
    category_name: str
    count: int
    percentage: float


class StatusAnalyticsItem(BaseModel):
    status: str
    count: int
    percentage: float


class DepartmentAnalyticsItem(BaseModel):
    department_id: str
    department_name: str
    department_code: str
    total_assigned: int
    resolved_count: int
    open_count: int
    avg_resolution_hours: float
    sla_compliance_rate: float  # Percentage 0 - 100


class TrendDataPoint(BaseModel):
    date: str
    submitted_count: int
    resolved_count: int


class SLABreachItem(BaseModel):
    complaint_id: str
    complaint_number: str
    title: str
    department_name: Optional[str] = None
    assigned_officer_name: Optional[str] = None
    created_at: datetime
    elapsed_hours: float
    sla_hours: int
    overdue_hours: float
    priority: ComplaintPriority
    status: ComplaintStatus
