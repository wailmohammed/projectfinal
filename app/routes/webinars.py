"""
WealthOS Phase 4: Webinars API Routes
Handles live webinars, registrations, Q&A, and recordings
"""

from fastapi import APIRouter, Depends, HTTPException, status
from typing import List, Optional
from pydantic import BaseModel, UUID4
from datetime import datetime
from decimal import Decimal
import asyncpg

router = APIRouter(prefix="/api/v1/webinars", tags=["Webinars"])

# ============================================
# MODELS
# ============================================

class Webinar(BaseModel):
    id: UUID4
    host_id: UUID4
    title: str
    description: Optional[str]
    scheduled_at: datetime
    duration_minutes: int
    max_attendees: Optional[int]
    is_premium: bool
    price: Decimal
    recording_url: Optional[str]
    thumbnail_url: Optional[str]
    status: str
    actual_attendees: int
    created_at: datetime

class CreateWebinar(BaseModel):
    title: str
    description: Optional[str] = None
    scheduled_at: datetime
    duration_minutes: int = 60
    max_attendees: Optional[int] = None
    is_premium: bool = False
    price: Decimal = Decimal('0.00')
    thumbnail_url: Optional[str] = None

class WebinarRegistration(BaseModel):
    id: UUID4
    webinar_id: UUID4
    user_id: UUID4
    payment_status: str
    payment_amount: Decimal
    registered_at: datetime
    attended: bool
    attendance_duration_minutes: Optional[int]

class WebinarQuestion(BaseModel):
    id: UUID4
    webinar_id: UUID4
    user_id: UUID4
    question: str
    answer: Optional[str]
    answered_at: Optional[datetime]
    upvotes: int
    created_at: datetime

class AskQuestion(BaseModel):
    question: str

class AnswerQuestion(BaseModel):
    answer: str

# ============================================
# DEPENDENCIES
# ============================================

async def get_db():
    """Get database connection"""
    pass

async def get_current_user():
    """Get current authenticated user"""
    pass

async def check_expert_access(current_user: dict, db: asyncpg.Connection):
    """Check if user is a verified expert"""
    query = """
        SELECT id FROM expert_profiles
        WHERE user_id = $1 AND verified = true
    """
    expert_id = await db.fetchval(query, current_user['id'])
    
    if not expert_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only verified experts can host webinars"
        )
    
    return expert_id

# ============================================
# WEBINAR ROUTES
# ============================================

@router.post("/", response_model=Webinar, status_code=status.HTTP_201_CREATED)
async def create_webinar(
    webinar: CreateWebinar,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Create a new webinar (expert only)
    
    Requires: Verified expert status
    """
    # Check expert access
    expert_id = await check_expert_access(current_user, db)
    
    # Create webinar
    query = """
        INSERT INTO webinars (
            host_id, title, description, scheduled_at, duration_minutes,
            max_attendees, is_premium, price, thumbnail_url
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *
    """
    
    result = await db.fetchrow(
        query,
        expert_id,
        webinar.title,
        webinar.description,
        webinar.scheduled_at,
        webinar.duration_minutes,
        webinar.max_attendees,
        webinar.is_premium,
        webinar.price,
        webinar.thumbnail_url
    )
    
    return dict(result)

@router.get("/", response_model=List[Webinar])
async def list_webinars(
    status_filter: Optional[str] = None,  # 'scheduled', 'live', 'completed'
    upcoming_only: bool = True,
    limit: int = 50,
    offset: int = 0,
    db: asyncpg.Connection = Depends(get_db)
):
    """
    List webinars
    
    - **status_filter**: Filter by status
    - **upcoming_only**: Only show future webinars
    - **limit**: Number of results
    - **offset**: Pagination offset
    """
    query = """
        SELECT * FROM webinars
        WHERE ($1::text IS NULL OR status = $1)
        AND ($2 = false OR scheduled_at > NOW())
        ORDER BY scheduled_at ASC
        LIMIT $3 OFFSET $4
    """
    
    webinars = await db.fetch(query, status_filter, upcoming_only, limit, offset)
    return [dict(w) for w in webinars]

@router.get("/{webinar_id}", response_model=Webinar)
async def get_webinar(
    webinar_id: UUID4,
    db: asyncpg.Connection = Depends(get_db)
):
    """Get webinar details"""
    query = "SELECT * FROM webinars WHERE id = $1"
    webinar = await db.fetchrow(query, webinar_id)
    
    if not webinar:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Webinar not found"
        )
    
    return dict(webinar)

@router.put("/{webinar_id}", response_model=Webinar)
async def update_webinar(
    webinar_id: UUID4,
    webinar: CreateWebinar,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Update webinar details (host only)"""
    # Check if user is the host
    check_query = """
        SELECT w.id FROM webinars w
        JOIN expert_profiles e ON w.host_id = e.id
        WHERE w.id = $1 AND e.user_id = $2
    """
    is_host = await db.fetchval(check_query, webinar_id, current_user['id'])
    
    if not is_host:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the host can update this webinar"
        )
    
    # Update webinar
    update_query = """
        UPDATE webinars
        SET title = $1, description = $2, scheduled_at = $3,
            duration_minutes = $4, max_attendees = $5, is_premium = $6,
            price = $7, thumbnail_url = $8
        WHERE id = $9
        RETURNING *
    """
    
    result = await db.fetchrow(
        update_query,
        webinar.title,
        webinar.description,
        webinar.scheduled_at,
        webinar.duration_minutes,
        webinar.max_attendees,
        webinar.is_premium,
        webinar.price,
        webinar.thumbnail_url,
        webinar_id
    )
    
    return dict(result)

@router.delete("/{webinar_id}")
async def cancel_webinar(
    webinar_id: UUID4,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Cancel a webinar (host only)"""
    # Check if user is the host
    check_query = """
        SELECT w.id FROM webinars w
        JOIN expert_profiles e ON w.host_id = e.id
        WHERE w.id = $1 AND e.user_id = $2
    """
    is_host = await db.fetchval(check_query, webinar_id, current_user['id'])
    
    if not is_host:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the host can cancel this webinar"
        )
    
    # Update status to cancelled
    query = """
        UPDATE webinars
        SET status = 'cancelled'
        WHERE id = $1
        RETURNING id
    """
    
    result = await db.fetchval(query, webinar_id)
    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Webinar not found"
        )
    
    return {"message": "Webinar cancelled successfully"}

# ============================================
# REGISTRATION ROUTES
# ============================================

@router.post("/{webinar_id}/register", response_model=WebinarRegistration)
async def register_for_webinar(
    webinar_id: UUID4,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Register for a webinar
    
    For premium webinars, payment processing would be handled here
    """
    # Get webinar details
    webinar_query = "SELECT * FROM webinars WHERE id = $1"
    webinar = await db.fetchrow(webinar_query, webinar_id)
    
    if not webinar:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Webinar not found"
        )
    
    # Check if already registered
    check_query = """
        SELECT id FROM webinar_registrations
        WHERE webinar_id = $1 AND user_id = $2
    """
    existing = await db.fetchval(check_query, webinar_id, current_user['id'])
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Already registered for this webinar"
        )
    
    # Check capacity
    if webinar['max_attendees']:
        count_query = """
            SELECT COUNT(*) FROM webinar_registrations
            WHERE webinar_id = $1
        """
        current_count = await db.fetchval(count_query, webinar_id)
        
        if current_count >= webinar['max_attendees']:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Webinar is full"
            )
    
    # Register user
    payment_status = 'paid' if not webinar['is_premium'] else 'pending'
    
    register_query = """
        INSERT INTO webinar_registrations (
            webinar_id, user_id, payment_status, payment_amount
        )
        VALUES ($1, $2, $3, $4)
        RETURNING *
    """
    
    result = await db.fetchrow(
        register_query,
        webinar_id,
        current_user['id'],
        payment_status,
        webinar['price']
    )
    
    return dict(result)

@router.get("/{webinar_id}/registrations", response_model=List[WebinarRegistration])
async def get_webinar_registrations(
    webinar_id: UUID4,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Get webinar registrations (host only)"""
    # Check if user is the host
    check_query = """
        SELECT w.id FROM webinars w
        JOIN expert_profiles e ON w.host_id = e.id
        WHERE w.id = $1 AND e.user_id = $2
    """
    is_host = await db.fetchval(check_query, webinar_id, current_user['id'])
    
    if not is_host:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the host can view registrations"
        )
    
    # Get registrations
    query = """
        SELECT * FROM webinar_registrations
        WHERE webinar_id = $1
        ORDER BY registered_at DESC
    """
    
    registrations = await db.fetch(query, webinar_id)
    return [dict(r) for r in registrations]

@router.post("/{webinar_id}/join")
async def join_webinar(
    webinar_id: UUID4,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Join a live webinar
    
    Returns WebRTC connection details
    """
    # Check registration
    check_query = """
        SELECT * FROM webinar_registrations
        WHERE webinar_id = $1 AND user_id = $2
    """
    registration = await db.fetchrow(check_query, webinar_id, current_user['id'])
    
    if not registration:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not registered for this webinar"
        )
    
    if registration['payment_status'] != 'paid':
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail="Payment required to join webinar"
        )
    
    # TODO: Generate WebRTC token (Agora/Twilio)
    # For now, return placeholder
    
    return {
        "webinar_id": webinar_id,
        "join_url": f"https://webinar.wealthos.com/join/{webinar_id}",
        "token": "placeholder_webrtc_token",
        "channel": str(webinar_id)
    }

@router.get("/{webinar_id}/recording")
async def get_webinar_recording(
    webinar_id: UUID4,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Get webinar recording URL"""
    # Get webinar
    query = "SELECT * FROM webinars WHERE id = $1"
    webinar = await db.fetchrow(query, webinar_id)
    
    if not webinar:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Webinar not found"
        )
    
    if not webinar['recording_url']:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Recording not available yet"
        )
    
    # Check if user registered or if it's free
    if webinar['is_premium']:
        check_query = """
            SELECT id FROM webinar_registrations
            WHERE webinar_id = $1 AND user_id = $2 AND payment_status = 'paid'
        """
        has_access = await db.fetchval(check_query, webinar_id, current_user['id'])
        
        if not has_access:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Purchase required to access recording"
            )
    
    return {
        "webinar_id": webinar_id,
        "recording_url": webinar['recording_url'],
        "title": webinar['title'],
        "duration_minutes": webinar['duration_minutes']
    }

# ============================================
# Q&A ROUTES
# ============================================

@router.post("/{webinar_id}/questions", response_model=WebinarQuestion)
async def ask_question(
    webinar_id: UUID4,
    question: AskQuestion,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Ask a question during webinar"""
    # Check registration
    check_query = """
        SELECT id FROM webinar_registrations
        WHERE webinar_id = $1 AND user_id = $2
    """
    registered = await db.fetchval(check_query, webinar_id, current_user['id'])
    
    if not registered:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Must be registered to ask questions"
        )
    
    # Create question
    query = """
        INSERT INTO webinar_questions (webinar_id, user_id, question)
        VALUES ($1, $2, $3)
        RETURNING *
    """
    
    result = await db.fetchrow(query, webinar_id, current_user['id'], question.question)
    return dict(result)

@router.get("/{webinar_id}/questions", response_model=List[WebinarQuestion])
async def get_webinar_questions(
    webinar_id: UUID4,
    answered_only: bool = False,
    limit: int = 100,
    db: asyncpg.Connection = Depends(get_db)
):
    """Get webinar questions"""
    query = """
        SELECT * FROM webinar_questions
        WHERE webinar_id = $1
        AND ($2 = false OR answer IS NOT NULL)
        ORDER BY upvotes DESC, created_at DESC
        LIMIT $3
    """
    
    questions = await db.fetch(query, webinar_id, answered_only, limit)
    return [dict(q) for q in questions]

@router.post("/{webinar_id}/questions/{question_id}/answer")
async def answer_question(
    webinar_id: UUID4,
    question_id: UUID4,
    answer: AnswerQuestion,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Answer a question (host only)"""
    # Check if user is the host
    check_query = """
        SELECT w.id FROM webinars w
        JOIN expert_profiles e ON w.host_id = e.id
        WHERE w.id = $1 AND e.user_id = $2
    """
    is_host = await db.fetchval(check_query, webinar_id, current_user['id'])
    
    if not is_host:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the host can answer questions"
        )
    
    # Update question
    query = """
        UPDATE webinar_questions
        SET answer = $1, answered_at = NOW()
        WHERE id = $2 AND webinar_id = $3
        RETURNING *
    """
    
    result = await db.fetchrow(query, answer.answer, question_id, webinar_id)
    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Question not found"
        )
    
    return dict(result)

@router.post("/{webinar_id}/questions/{question_id}/upvote")
async def upvote_question(
    webinar_id: UUID4,
    question_id: UUID4,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Upvote a question"""
    query = """
        UPDATE webinar_questions
        SET upvotes = upvotes + 1
        WHERE id = $1 AND webinar_id = $2
        RETURNING upvotes
    """
    
    upvotes = await db.fetchval(query, question_id, webinar_id)
    if upvotes is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Question not found"
        )
    
    return {"upvotes": upvotes}
