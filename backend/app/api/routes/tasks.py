from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.task import Task
from app.models.user import User
from app.schemas.task import TaskCreate, TaskPriority, TaskRead, TaskStats, TaskStatus, TaskUpdate

router = APIRouter(prefix="/tasks", tags=["tasks"])


@router.get("/stats", response_model=TaskStats)
def get_task_stats(
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
) -> TaskStats:
    total, todo, in_progress, done, overdue = db.execute(
        select(
            func.count(Task.id),
            func.count(Task.id).filter(Task.status == "todo"),
            func.count(Task.id).filter(Task.status == "in_progress"),
            func.count(Task.id).filter(Task.status == "done"),
            func.count(Task.id).filter(
                Task.due_date < date.today(), Task.status != "done", Task.due_date.is_not(None)
            ),
        ).where(Task.owner_id == current_user.id)
    ).one()
    return TaskStats(total=total, todo=todo, in_progress=in_progress, done=done, overdue=overdue)


@router.get("", response_model=list[TaskRead])
def list_tasks(
    q: str | None = Query(default=None, max_length=200),
    status_filter: TaskStatus | None = Query(default=None, alias="status"),
    priority: TaskPriority | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[Task]:
    statement = select(Task).where(Task.owner_id == current_user.id)
    if q and q.strip():
        term = f"%{q.strip()}%"
        statement = statement.where(
            or_(Task.title.ilike(term), Task.description.ilike(term))
        )
    if status_filter:
        statement = statement.where(Task.status == status_filter)
    if priority:
        statement = statement.where(Task.priority == priority)
    return list(db.scalars(statement.order_by(Task.created_at.desc(), Task.id.desc())).all())


@router.post("", response_model=TaskRead, status_code=status.HTTP_201_CREATED)
def create_task(
    payload: TaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Task:
    task = Task(**payload.model_dump(), owner_id=current_user.id)
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


@router.get("/{task_id}", response_model=TaskRead)
def get_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Task:
    return _get_owned_task(task_id, db, current_user.id)


@router.patch("/{task_id}", response_model=TaskRead)
def update_task(
    task_id: int,
    payload: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Task:
    task = _get_owned_task(task_id, db, current_user.id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(task, field, value)
    db.commit()
    db.refresh(task)
    return task


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    task = _get_owned_task(task_id, db, current_user.id)
    db.delete(task)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


def _get_owned_task(task_id: int, db: Session, owner_id: int) -> Task:
    task = db.scalar(select(Task).where(Task.id == task_id, Task.owner_id == owner_id))
    if task is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    return task
