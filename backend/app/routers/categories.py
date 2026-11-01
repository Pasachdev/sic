from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User, UserRole
from app.models.department import Category, Department
from app.schemas.department import CategoryCreate, CategoryUpdate, CategoryResponse
from app.dependencies import get_current_active_user, require_role

router = APIRouter(prefix="/categories", tags=["Categories"])


@router.get("", response_model=List[CategoryResponse])
def get_categories(
    department_id: Optional[str] = None,
    is_active: Optional[bool] = True,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> List[Category]:
    """List active categories, optionally filtered by department."""
    query = db.query(Category)
    if is_active is not None:
        query = query.filter(Category.is_active == is_active)
    if department_id:
        query = query.filter(Category.department_id == department_id)
    return query.order_by(Category.name.asc()).all()


@router.post("", response_model=CategoryResponse, status_code=status.HTTP_201_CREATED)
def create_category(
    req: CategoryCreate,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_role(UserRole.admin)),
) -> Category:
    """Admin creates a new complaint category."""
    dept = db.query(Department).filter(Department.id == req.department_id).first()
    if not dept:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")

    existing_name = db.query(Category).filter(Category.name == req.name).first()
    if existing_name:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A category with this name already exists",
        )

    category = Category(
        name=req.name,
        description=req.description,
        department_id=req.department_id,
        is_active=req.is_active if req.is_active is not None else True,
    )
    db.add(category)
    db.commit()
    db.refresh(category)
    return category


@router.put("/{cat_id}", response_model=CategoryResponse)
def update_category(
    cat_id: str,
    req: CategoryUpdate,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_role(UserRole.admin)),
) -> Category:
    """Admin updates category details."""
    category = db.query(Category).filter(Category.id == cat_id).first()
    if not category:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")

    if req.name is not None and req.name != category.name:
        conflict = db.query(Category).filter(Category.name == req.name).first()
        if conflict:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Category name already in use")
        category.name = req.name

    if req.department_id is not None:
        dept = db.query(Department).filter(Department.id == req.department_id).first()
        if not dept:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")
        category.department_id = req.department_id

    if req.description is not None:
        category.description = req.description
    if req.is_active is not None:
        category.is_active = req.is_active

    db.commit()
    db.refresh(category)
    return category


@router.delete("/{cat_id}")
def delete_category(
    cat_id: str,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_role(UserRole.admin)),
) -> dict:
    """Admin soft deletes a category."""
    category = db.query(Category).filter(Category.id == cat_id).first()
    if not category:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")

    category.is_active = False
    db.commit()
    return {"message": "Category deactivated successfully"}
