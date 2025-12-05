"""
WealthOS Phase 4: Developer API & API Key Management Routes
Handles API keys, usage tracking, rate limiting, and developer portal
"""

from fastapi import APIRouter, Depends, HTTPException, status, Header
from typing import List, Optional
from pydantic import BaseModel, UUID4
from datetime import datetime, timedelta
from decimal import Decimal
import asyncpg
import secrets
import hashlib

router = APIRouter(prefix="/api/v1/developer", tags=["Developer API"])

# ============================================
# MODELS
# ============================================

class APIKey(BaseModel):
    id: UUID4
    user_id: UUID4
    key_prefix: str  # First 8 chars for display
    name: str
    scopes: List[str]
    rate_limit: int
    last_used_at: Optional[datetime]
    expires_at: Optional[datetime]
    created_at: datetime
    revoked: bool

class CreateAPIKey(BaseModel):
    name: str
    scopes: List[str]  # e.g., ['read:portfolio', 'write:trades', 'read:predictions']
    rate_limit: int = 1000  # requests per hour
    expires_in_days: Optional[int] = None

class APIUsage(BaseModel):
    id: UUID4
    api_key_id: UUID4
    endpoint: str
    method: str
    status_code: int
    response_time_ms: int
    created_at: datetime

class UsageStats(BaseModel):
    total_requests: int
    successful_requests: int
    failed_requests: int
    avg_response_time_ms: float
    requests_by_endpoint: dict
    requests_by_day: dict

# ============================================
# DEPENDENCIES
# ============================================

async def get_db():
    """Get database connection"""
    pass

async def get_current_user():
    """Get current authenticated user"""
    pass

async def check_enterprise_access(current_user: dict):
    """Check if user has Enterprise plan"""
    if current_user.get('plan') != 'Enterprise':
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="API access requires Enterprise plan"
        )

def generate_api_key() -> tuple[str, str, str]:
    """
    Generate API key
    
    Returns: (full_key, key_hash, key_prefix)
    """
    # Generate random key
    full_key = f"wos_{secrets.token_urlsafe(32)}"
    
    # Hash for storage
    key_hash = hashlib.sha256(full_key.encode()).hexdigest()
    
    # Prefix for display
    key_prefix = full_key[:12]
    
    return full_key, key_hash, key_prefix

# ============================================
# API KEY ROUTES
# ============================================

@router.post("/keys", status_code=status.HTTP_201_CREATED)
async def create_api_key(
    key_data: CreateAPIKey,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Create a new API key
    
    Requires: Enterprise plan
    
    Returns the full API key - SAVE IT! It won't be shown again.
    """
    await check_enterprise_access(current_user)
    
    # Validate scopes
    valid_scopes = [
        'read:portfolio', 'write:portfolio',
        'read:trades', 'write:trades',
        'read:predictions', 'read:analytics',
        'read:crypto', 'write:crypto',
        'read:simulator', 'write:simulator'
    ]
    
    for scope in key_data.scopes:
        if scope not in valid_scopes:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid scope: {scope}"
            )
    
    # Generate key
    full_key, key_hash, key_prefix = generate_api_key()
    
    # Calculate expiration
    expires_at = None
    if key_data.expires_in_days:
        expires_at = datetime.now() + timedelta(days=key_data.expires_in_days)
    
    # Store in database
    query = """
        INSERT INTO api_keys (
            user_id, key_hash, key_prefix, name, scopes, rate_limit, expires_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id, created_at
    """
    
    result = await db.fetchrow(
        query,
        current_user['id'],
        key_hash,
        key_prefix,
        key_data.name,
        key_data.scopes,
        key_data.rate_limit,
        expires_at
    )
    
    return {
        "api_key": full_key,  # Only time this is shown!
        "key_id": result['id'],
        "key_prefix": key_prefix,
        "name": key_data.name,
        "scopes": key_data.scopes,
        "rate_limit": key_data.rate_limit,
        "expires_at": expires_at,
        "created_at": result['created_at'],
        "warning": "Save this API key now. You won't be able to see it again!"
    }

@router.get("/keys", response_model=List[APIKey])
async def list_api_keys(
    include_revoked: bool = False,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """List user's API keys"""
    await check_enterprise_access(current_user)
    
    query = """
        SELECT * FROM api_keys
        WHERE user_id = $1
        AND ($2 = true OR revoked = false)
        ORDER BY created_at DESC
    """
    
    keys = await db.fetch(query, current_user['id'], include_revoked)
    return [dict(k) for k in keys]

@router.delete("/keys/{key_id}")
async def revoke_api_key(
    key_id: UUID4,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Revoke an API key"""
    query = """
        UPDATE api_keys
        SET revoked = true, revoked_at = NOW()
        WHERE id = $1 AND user_id = $2
        RETURNING id
    """
    
    result = await db.fetchval(query, key_id, current_user['id'])
    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="API key not found"
        )
    
    return {"message": "API key revoked successfully"}

# ============================================
# USAGE TRACKING ROUTES
# ============================================

@router.get("/usage", response_model=UsageStats)
async def get_api_usage(
    key_id: Optional[UUID4] = None,
    days: int = 7,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Get API usage statistics
    
    - **key_id**: Filter by specific API key
    - **days**: Number of days to analyze
    """
    await check_enterprise_access(current_user)
    
    # Build query
    if key_id:
        # Verify key ownership
        check_query = """
            SELECT id FROM api_keys
            WHERE id = $1 AND user_id = $2
        """
        exists = await db.fetchval(check_query, key_id, current_user['id'])
        if not exists:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="API key not found"
            )
        
        key_filter = "AND u.api_key_id = $3"
        params = [current_user['id'], days, key_id]
    else:
        key_filter = ""
        params = [current_user['id'], days]
    
    # Total requests
    total_query = f"""
        SELECT 
            COUNT(*) as total_requests,
            COUNT(*) FILTER (WHERE u.status_code < 400) as successful_requests,
            COUNT(*) FILTER (WHERE u.status_code >= 400) as failed_requests,
            AVG(u.response_time_ms) as avg_response_time_ms
        FROM api_usage u
        JOIN api_keys k ON u.api_key_id = k.id
        WHERE k.user_id = $1
        AND u.created_at >= NOW() - INTERVAL '{days} days'
        {key_filter}
    """
    
    totals = await db.fetchrow(total_query, *params)
    
    # Requests by endpoint
    endpoint_query = f"""
        SELECT 
            u.endpoint,
            COUNT(*) as count
        FROM api_usage u
        JOIN api_keys k ON u.api_key_id = k.id
        WHERE k.user_id = $1
        AND u.created_at >= NOW() - INTERVAL '{days} days'
        {key_filter}
        GROUP BY u.endpoint
        ORDER BY count DESC
        LIMIT 10
    """
    
    by_endpoint = await db.fetch(endpoint_query, *params)
    
    # Requests by day
    day_query = f"""
        SELECT 
            DATE(u.created_at) as day,
            COUNT(*) as count
        FROM api_usage u
        JOIN api_keys k ON u.api_key_id = k.id
        WHERE k.user_id = $1
        AND u.created_at >= NOW() - INTERVAL '{days} days'
        {key_filter}
        GROUP BY DATE(u.created_at)
        ORDER BY day DESC
    """
    
    by_day = await db.fetch(day_query, *params)
    
    return {
        "total_requests": totals['total_requests'],
        "successful_requests": totals['successful_requests'],
        "failed_requests": totals['failed_requests'],
        "avg_response_time_ms": float(totals['avg_response_time_ms'] or 0),
        "requests_by_endpoint": {row['endpoint']: row['count'] for row in by_endpoint},
        "requests_by_day": {str(row['day']): row['count'] for row in by_day}
    }

@router.get("/usage/logs", response_model=List[APIUsage])
async def get_usage_logs(
    key_id: Optional[UUID4] = None,
    limit: int = 100,
    offset: int = 0,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Get detailed API usage logs"""
    await check_enterprise_access(current_user)
    
    if key_id:
        # Verify key ownership
        check_query = """
            SELECT id FROM api_keys
            WHERE id = $1 AND user_id = $2
        """
        exists = await db.fetchval(check_query, key_id, current_user['id'])
        if not exists:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="API key not found"
            )
        
        query = """
            SELECT u.* FROM api_usage u
            WHERE u.api_key_id = $1
            ORDER BY u.created_at DESC
            LIMIT $2 OFFSET $3
        """
        logs = await db.fetch(query, key_id, limit, offset)
    else:
        query = """
            SELECT u.* FROM api_usage u
            JOIN api_keys k ON u.api_key_id = k.id
            WHERE k.user_id = $1
            ORDER BY u.created_at DESC
            LIMIT $2 OFFSET $3
        """
        logs = await db.fetch(query, current_user['id'], limit, offset)
    
    return [dict(log) for log in logs]

# ============================================
# DOCUMENTATION ROUTES
# ============================================

@router.get("/docs")
async def get_api_documentation():
    """
    Get API documentation
    
    Returns link to developer portal
    """
    return {
        "documentation_url": "https://developers.wealthos.com",
        "openapi_spec": "https://api.wealthos.com/openapi.json",
        "postman_collection": "https://developers.wealthos.com/postman",
        "sdks": {
            "python": "pip install wealthos-sdk",
            "javascript": "npm install @wealthos/sdk",
            "go": "go get github.com/wealthos/sdk-go"
        }
    }

@router.get("/rate-limits")
async def get_rate_limits(
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Get current rate limit status for user's API keys"""
    await check_enterprise_access(current_user)
    
    query = """
        SELECT 
            k.id,
            k.name,
            k.key_prefix,
            k.rate_limit,
            COALESCE(rl.request_count, 0) as current_usage,
            k.rate_limit - COALESCE(rl.request_count, 0) as remaining
        FROM api_keys k
        LEFT JOIN api_rate_limits rl ON k.id = rl.api_key_id
            AND rl.window_start >= NOW() - INTERVAL '1 hour'
        WHERE k.user_id = $1 AND k.revoked = false
    """
    
    limits = await db.fetch(query, current_user['id'])
    
    return {
        "keys": [
            {
                "key_id": row['id'],
                "name": row['name'],
                "key_prefix": row['key_prefix'],
                "rate_limit": row['rate_limit'],
                "current_usage": row['current_usage'],
                "remaining": row['remaining'],
                "reset_at": datetime.now().replace(minute=0, second=0, microsecond=0) + timedelta(hours=1)
            }
            for row in limits
        ]
    }
