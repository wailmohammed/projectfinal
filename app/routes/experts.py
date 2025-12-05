"""
WealthOS Phase 4: Expert Insights API Routes
Handles expert profiles, insights, likes, comments, and followers
"""

from fastapi import APIRouter, Depends, HTTPException, status
from typing import List, Optional
from pydantic import BaseModel, UUID4
from datetime import datetime
import asyncpg

router = APIRouter(prefix="/api/v1/experts", tags=["Expert Insights"])

# ============================================
# MODELS
# ============================================

class ExpertProfile(BaseModel):
    id: UUID4
    user_id: UUID4
    verified: bool
    verification_date: Optional[datetime]
    expertise_areas: List[str]
    bio: str
    track_record: dict
    rating: float
    total_followers: int
    total_insights: int
    created_at: datetime

class ExpertInsight(BaseModel):
    id: UUID4
    expert_id: UUID4
    title: str
    content: str
    symbols: List[str]
    category: str
    premium: bool
    price: float
    views: int
    likes: int
    comments_count: int
    published_at: datetime

class CreateInsight(BaseModel):
    title: str
    content: str
    symbols: List[str]
    category: str
    premium: bool = False
    price: float = 0.00

class InsightComment(BaseModel):
    id: UUID4
    insight_id: UUID4
    user_id: UUID4
    content: str
    created_at: datetime

class CreateComment(BaseModel):
    content: str

# ============================================
# DEPENDENCIES
# ============================================

async def get_db():
    """Get database connection"""
    # This would be injected from main.py
    pass

async def get_current_user():
    """Get current authenticated user"""
    # This would be from auth middleware
    pass

# ============================================
# EXPERT PROFILE ROUTES
# ============================================

@router.post("/apply", status_code=status.HTTP_201_CREATED)
async def apply_to_become_expert(
    expertise_areas: List[str],
    bio: str,
    track_record: dict,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Apply to become a verified expert
    
    - **expertise_areas**: List of expertise (e.g., ['stocks', 'options'])
    - **bio**: Expert biography
    - **track_record**: Performance history
    """
    query = """
        INSERT INTO expert_profiles (user_id, expertise_areas, bio, track_record)
        VALUES ($1, $2, $3, $4)
        RETURNING id
    """
    
    try:
        expert_id = await db.fetchval(
            query,
            current_user['id'],
            expertise_areas,
            bio,
            track_record
        )
        
        return {
            "message": "Application submitted successfully",
            "expert_id": expert_id,
            "status": "pending_verification"
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

@router.get("/", response_model=List[ExpertProfile])
async def list_experts(
    verified_only: bool = True,
    limit: int = 50,
    offset: int = 0,
    db: asyncpg.Connection = Depends(get_db)
):
    """
    List all expert profiles
    
    - **verified_only**: Only show verified experts
    - **limit**: Number of results
    - **offset**: Pagination offset
    """
    query = """
        SELECT * FROM expert_profiles
        WHERE ($1 = false OR verified = true)
        ORDER BY rating DESC, total_followers DESC
        LIMIT $2 OFFSET $3
    """
    
    experts = await db.fetch(query, verified_only, limit, offset)
    return [dict(expert) for expert in experts]

@router.get("/{expert_id}", response_model=ExpertProfile)
async def get_expert_profile(
    expert_id: UUID4,
    db: asyncpg.Connection = Depends(get_db)
):
    """Get expert profile by ID"""
    query = "SELECT * FROM expert_profiles WHERE id = $1"
    expert = await db.fetchrow(query, expert_id)
    
    if not expert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Expert not found"
        )
    
    return dict(expert)

@router.post("/{expert_id}/follow")
async def follow_expert(
    expert_id: UUID4,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Follow an expert"""
    query = """
        INSERT INTO expert_followers (expert_id, user_id)
        VALUES ($1, $2)
        ON CONFLICT (expert_id, user_id) DO NOTHING
        RETURNING id
    """
    
    try:
        result = await db.fetchval(query, expert_id, current_user['id'])
        if result:
            return {"message": "Successfully followed expert"}
        else:
            return {"message": "Already following this expert"}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

@router.delete("/{expert_id}/follow")
async def unfollow_expert(
    expert_id: UUID4,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Unfollow an expert"""
    query = """
        DELETE FROM expert_followers
        WHERE expert_id = $1 AND user_id = $2
        RETURNING id
    """
    
    result = await db.fetchval(query, expert_id, current_user['id'])
    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Not following this expert"
        )
    
    return {"message": "Successfully unfollowed expert"}

# ============================================
# INSIGHTS ROUTES
# ============================================

@router.post("/insights", response_model=ExpertInsight, status_code=status.HTTP_201_CREATED)
async def create_insight(
    insight: CreateInsight,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Create a new insight (expert only)
    
    Requires user to be a verified expert
    """
    # Check if user is a verified expert
    expert_query = """
        SELECT id FROM expert_profiles
        WHERE user_id = $1 AND verified = true
    """
    expert_id = await db.fetchval(expert_query, current_user['id'])
    
    if not expert_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only verified experts can create insights"
        )
    
    # Create insight
    query = """
        INSERT INTO expert_insights (
            expert_id, title, content, symbols, category, premium, price
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING *
    """
    
    result = await db.fetchrow(
        query,
        expert_id,
        insight.title,
        insight.content,
        insight.symbols,
        insight.category,
        insight.premium,
        insight.price
    )
    
    return dict(result)

@router.get("/insights/feed", response_model=List[ExpertInsight])
async def get_insights_feed(
    category: Optional[str] = None,
    symbols: Optional[List[str]] = None,
    premium_only: bool = False,
    limit: int = 20,
    offset: int = 0,
    db: asyncpg.Connection = Depends(get_db)
):
    """
    Get insights feed
    
    - **category**: Filter by category
    - **symbols**: Filter by stock symbols
    - **premium_only**: Only show premium insights
    - **limit**: Number of results
    - **offset**: Pagination offset
    """
    query = """
        SELECT * FROM expert_insights
        WHERE ($1::text IS NULL OR category = $1)
        AND ($2::text[] IS NULL OR symbols && $2)
        AND ($3 = false OR premium = true)
        ORDER BY published_at DESC
        LIMIT $4 OFFSET $5
    """
    
    insights = await db.fetch(query, category, symbols, premium_only, limit, offset)
    return [dict(insight) for insight in insights]

@router.get("/{expert_id}/insights", response_model=List[ExpertInsight])
async def get_expert_insights(
    expert_id: UUID4,
    limit: int = 20,
    offset: int = 0,
    db: asyncpg.Connection = Depends(get_db)
):
    """Get all insights from a specific expert"""
    query = """
        SELECT * FROM expert_insights
        WHERE expert_id = $1
        ORDER BY published_at DESC
        LIMIT $2 OFFSET $3
    """
    
    insights = await db.fetch(query, expert_id, limit, offset)
    return [dict(insight) for insight in insights]

@router.post("/insights/{insight_id}/like")
async def like_insight(
    insight_id: UUID4,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Like an insight"""
    query = """
        INSERT INTO insight_likes (insight_id, user_id)
        VALUES ($1, $2)
        ON CONFLICT (insight_id, user_id) DO NOTHING
        RETURNING id
    """
    
    try:
        result = await db.fetchval(query, insight_id, current_user['id'])
        if result:
            return {"message": "Insight liked"}
        else:
            return {"message": "Already liked"}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

@router.delete("/insights/{insight_id}/like")
async def unlike_insight(
    insight_id: UUID4,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Unlike an insight"""
    query = """
        DELETE FROM insight_likes
        WHERE insight_id = $1 AND user_id = $2
        RETURNING id
    """
    
    result = await db.fetchval(query, insight_id, current_user['id'])
    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Insight not liked"
        )
    
    return {"message": "Insight unliked"}

@router.post("/insights/{insight_id}/comments", response_model=InsightComment)
async def create_comment(
    insight_id: UUID4,
    comment: CreateComment,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Add a comment to an insight"""
    query = """
        INSERT INTO insight_comments (insight_id, user_id, content)
        VALUES ($1, $2, $3)
        RETURNING *
    """
    
    result = await db.fetchrow(query, insight_id, current_user['id'], comment.content)
    return dict(result)

@router.get("/insights/{insight_id}/comments", response_model=List[InsightComment])
async def get_insight_comments(
    insight_id: UUID4,
    limit: int = 50,
    offset: int = 0,
    db: asyncpg.Connection = Depends(get_db)
):
    """Get all comments for an insight"""
    query = """
        SELECT * FROM insight_comments
        WHERE insight_id = $1
        ORDER BY created_at DESC
        LIMIT $2 OFFSET $3
    """
    
    comments = await db.fetch(query, insight_id, limit, offset)
    return [dict(comment) for comment in comments]

# ============================================
# ANALYTICS
# ============================================

@router.get("/{expert_id}/analytics")
async def get_expert_analytics(
    expert_id: UUID4,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Get expert analytics (expert only)
    
    Returns insights performance, follower growth, etc.
    """
    # Verify user owns this expert profile
    owner_query = """
        SELECT user_id FROM expert_profiles WHERE id = $1
    """
    owner_id = await db.fetchval(owner_query, expert_id)
    
    if owner_id != current_user['id']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to view these analytics"
        )
    
    # Get analytics
    analytics_query = """
        SELECT 
            COUNT(*) as total_insights,
            SUM(views) as total_views,
            SUM(likes) as total_likes,
            SUM(comments_count) as total_comments,
            AVG(likes::float / NULLIF(views, 0)) as engagement_rate
        FROM expert_insights
        WHERE expert_id = $1
    """
    
    analytics = await db.fetchrow(analytics_query, expert_id)
    
    return {
        "expert_id": expert_id,
        "total_insights": analytics['total_insights'],
        "total_views": analytics['total_views'],
        "total_likes": analytics['total_likes'],
        "total_comments": analytics['total_comments'],
        "engagement_rate": float(analytics['engagement_rate'] or 0)
    }
