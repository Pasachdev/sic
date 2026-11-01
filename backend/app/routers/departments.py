from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User, UserRole
from app.models.department import Department
from app.schemas.department import DepartmentCreate, DepartmentUpdate, DepartmentResponse
from app.schemas.user import UserResponse
from app.dependencies import require_role

router = APIRouter(prefix="/departments", tags=["Departments"])


@router.get("", response_model=List[DepartmentResponse])
def get_departments(
    is_active: Optional[bool] = True,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.admin)),
) -> List[Department]:
    """List active departments (accessible by any authenticated user)."""
    query = db.query(Department)
    if is_active is not None:
        query = query.filter(Department.is_active == is_active)
    return query.order_by(Department.name.asc()).all()


@router.post("", response_model=DepartmentResponse, status_code=status.HTTP_201_CREATED)
def create_department(
    req: DepartmentCreate,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_role(UserRole.admin)),
) -> Department:
    """Admin creates a new municipal department."""
    existing_name = db.query(Department).filter(Department.name == req.name).first()
    if existing_name:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A department with this name already exists",
        )

    existing_code = db.query(Department).filter(Department.code == req.code.upper()).first()
    if existing_code:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A department with this code already exists",
        )

    if req.head_officer_id and not db.query(User).filter(User.id == req.head_officer_id, User.role == UserRole.officer).first():
        raise HTTPException(status_code=422, detail="Department head must be an existing officer")

    department = Department(
        name=req.name,
        code=req.code.upper(),
        description=req.description,
        head_officer_id=req.head_officer_id,
        sla_hours=req.sla_hours or 72,
        is_active=req.is_active if req.is_active is not None else True,
    )
    db.add(department)
    db.commit()
    db.refresh(department)
    return department


@router.get("/{dept_id}", response_model=DepartmentResponse)
def get_department(
    dept_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.admin)),
) -> Department:
    """Get single department details."""
    department = db.query(Department).filter(Department.id == dept_id).first()
    if not department:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")
    return department


@router.put("/{dept_id}", response_model=DepartmentResponse)
def update_department(
    dept_id: str,
    req: DepartmentUpdate,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_role(UserRole.admin)),
) -> Department:
    """Admin updates department metadata."""
    department = db.query(Department).filter(Department.id == dept_id).first()
    if not department:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")

    if req.name is not None and req.name != department.name:
        existing_name = db.query(Department).filter(Department.name == req.name).first()
        if existing_name:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Department name already taken")
        department.name = req.name

    if req.code is not None and req.code.upper() != department.code:
        existing_code = db.query(Department).filter(Department.code == req.code.upper()).first()
        if existing_code:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Department code already taken")
        department.code = req.code.upper()

    if req.description is not None:
        department.description = req.description
    if req.head_officer_id is not None:
        if req.head_officer_id and not db.query(User).filter(User.id == req.head_officer_id, User.role == UserRole.officer).first():
            raise HTTPException(status_code=422, detail="Department head must be an existing officer")
        department.head_officer_id = req.head_officer_id
    if req.sla_hours is not None:
        department.sla_hours = req.sla_hours
    if req.is_active is not None:
        department.is_active = req.is_active

    db.commit()
    db.refresh(department)
    return department


@router.delete("/{dept_id}")
def delete_department(
    dept_id: str,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_role(UserRole.admin)),
) -> dict:
    """Admin soft deletes a department."""
    department = db.query(Department).filter(Department.id == dept_id).first()
    if not department:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")

    department.is_active = False
    db.commit()
    return {"message": "Department deactivated successfully"}


@router.get("/{dept_id}/officers", response_model=List[UserResponse])
def get_department_officers(
    dept_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.admin)),
) -> List[User]:
    """List officers assigned to the specified department."""
    dept = db.query(Department).filter(Department.id == dept_id).first()
    if not dept:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")

    return (
        db.query(User)
        .filter(
            User.department_id == dept_id,
            User.role == UserRole.officer,
            User.is_active == True,
        )
        .order_by(User.full_name.asc())
        .all()
    )
