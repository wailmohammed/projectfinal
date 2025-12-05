"""
WealthOS Phase 4: ML Predictions API Routes
Handles stock price predictions, dividend cut predictions, and earnings predictions
"""

from fastapi import APIRouter, Depends, HTTPException, status
from typing import List, Optional
from pydantic import BaseModel, UUID4
from datetime import datetime, date
import asyncpg

router = APIRouter(prefix="/api/v1/predictions", tags=["ML Predictions"])

# ============================================
# MODELS
# ============================================

class Prediction(BaseModel):
    id: UUID4
    symbol: str
    prediction_type: str
    model_version: str
    prediction_value: float
    confidence_score: float
    prediction_date: date
    target_date: Optional[date]
    actual_value: Optional[float]
    accuracy_score: Optional[float]
    metadata: dict
    created_at: datetime

class ModelPerformance(BaseModel):
    id: UUID4
    model_version: str
    model_type: str
    accuracy: float
    precision_score: float
    recall: float
    f1_score: float
    total_predictions: int
    evaluation_date: date

# ============================================
# DEPENDENCIES
# ============================================

async def get_db():
    """Get database connection"""
    pass

async def get_current_user():
    """Get current authenticated user"""
    pass

async def check_premium_access(current_user: dict):
    """Check if user has premium access for ML predictions"""
    # Check if user has Pro or Enterprise plan
    if current_user.get('plan') not in ['Pro', 'Enterprise']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="ML predictions require Pro or Enterprise plan"
        )

# ============================================
# PREDICTION ROUTES
# ============================================

@router.get("/{symbol}/price", response_model=List[Prediction])
async def get_price_predictions(
    symbol: str,
    days_ahead: int = 30,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Get price predictions for a symbol
    
    - **symbol**: Stock ticker symbol
    - **days_ahead**: Number of days to predict (default: 30)
    
    Requires: Pro or Enterprise plan
    """
    await check_premium_access(current_user)
    
    query = """
        SELECT * FROM ml_predictions
        WHERE symbol = $1 
        AND prediction_type = 'price'
        AND target_date >= CURRENT_DATE
        AND target_date <= CURRENT_DATE + $2
        ORDER BY target_date ASC
    """
    
    predictions = await db.fetch(query, symbol.upper(), days_ahead)
    
    if not predictions:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No price predictions available for {symbol}"
        )
    
    return [dict(pred) for pred in predictions]

@router.get("/{symbol}/dividend", response_model=Prediction)
async def get_dividend_cut_prediction(
    symbol: str,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Get dividend cut probability prediction
    
    - **symbol**: Stock ticker symbol
    
    Returns probability (0-1) of dividend cut in next 12 months
    Requires: Pro or Enterprise plan
    """
    await check_premium_access(current_user)
    
    query = """
        SELECT * FROM ml_predictions
        WHERE symbol = $1 
        AND prediction_type = 'dividend_cut'
        ORDER BY created_at DESC
        LIMIT 1
    """
    
    prediction = await db.fetchrow(query, symbol.upper())
    
    if not prediction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No dividend predictions available for {symbol}"
        )
    
    return dict(prediction)

@router.get("/{symbol}/earnings", response_model=Prediction)
async def get_earnings_prediction(
    symbol: str,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Get next earnings prediction
    
    - **symbol**: Stock ticker symbol
    
    Returns predicted EPS for next earnings report
    Requires: Pro or Enterprise plan
    """
    await check_premium_access(current_user)
    
    query = """
        SELECT * FROM ml_predictions
        WHERE symbol = $1 
        AND prediction_type = 'earnings'
        AND target_date >= CURRENT_DATE
        ORDER BY target_date ASC
        LIMIT 1
    """
    
    prediction = await db.fetchrow(query, symbol.upper())
    
    if not prediction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No earnings predictions available for {symbol}"
        )
    
    return dict(prediction)

@router.post("/batch")
async def batch_predictions(
    symbols: List[str],
    prediction_types: List[str],
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Get predictions for multiple symbols
    
    - **symbols**: List of stock ticker symbols
    - **prediction_types**: Types of predictions ('price', 'dividend_cut', 'earnings')
    
    Requires: Pro or Enterprise plan
    """
    await check_premium_access(current_user)
    
    if len(symbols) > 50:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Maximum 50 symbols per batch request"
        )
    
    query = """
        SELECT * FROM ml_predictions
        WHERE symbol = ANY($1)
        AND prediction_type = ANY($2)
        ORDER BY symbol, prediction_type, created_at DESC
    """
    
    predictions = await db.fetch(
        query,
        [s.upper() for s in symbols],
        prediction_types
    )
    
    # Group by symbol
    result = {}
    for pred in predictions:
        symbol = pred['symbol']
        if symbol not in result:
            result[symbol] = []
        result[symbol].append(dict(pred))
    
    return result

@router.get("/accuracy", response_model=List[ModelPerformance])
async def get_model_accuracy(
    model_type: Optional[str] = None,
    limit: int = 10,
    db: asyncpg.Connection = Depends(get_db)
):
    """
    Get ML model accuracy metrics
    
    - **model_type**: Filter by model type ('price', 'dividend_cut', 'earnings')
    - **limit**: Number of results
    
    Public endpoint - shows model transparency
    """
    query = """
        SELECT * FROM ml_model_performance
        WHERE ($1::text IS NULL OR model_type = $1)
        ORDER BY evaluation_date DESC
        LIMIT $2
    """
    
    performance = await db.fetch(query, model_type, limit)
    return [dict(perf) for perf in performance]

# ============================================
# ADMIN ROUTES (Model Management)
# ============================================

@router.post("/admin/create", status_code=status.HTTP_201_CREATED)
async def create_prediction(
    symbol: str,
    prediction_type: str,
    model_version: str,
    prediction_value: float,
    confidence_score: float,
    target_date: Optional[date],
    metadata: dict,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Create a new prediction (admin only)
    
    Used by ML pipeline to store predictions
    """
    # Check admin access
    if current_user.get('role') not in ['ADMIN', 'SUPER_ADMIN']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )
    
    query = """
        INSERT INTO ml_predictions (
            symbol, prediction_type, model_version, 
            prediction_value, confidence_score, 
            prediction_date, target_date, metadata
        )
        VALUES ($1, $2, $3, $4, $5, CURRENT_DATE, $6, $7)
        RETURNING id
    """
    
    prediction_id = await db.fetchval(
        query,
        symbol.upper(),
        prediction_type,
        model_version,
        prediction_value,
        confidence_score,
        target_date,
        metadata
    )
    
    return {
        "message": "Prediction created",
        "prediction_id": prediction_id
    }

@router.post("/admin/update-actual")
async def update_actual_value(
    prediction_id: UUID4,
    actual_value: float,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Update prediction with actual value (admin only)
    
    Calculates accuracy score automatically
    """
    # Check admin access
    if current_user.get('role') not in ['ADMIN', 'SUPER_ADMIN']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )
    
    # Get prediction
    get_query = "SELECT * FROM ml_predictions WHERE id = $1"
    prediction = await db.fetchrow(get_query, prediction_id)
    
    if not prediction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Prediction not found"
        )
    
    # Calculate accuracy score
    predicted = float(prediction['prediction_value'])
    accuracy = 1 - abs(predicted - actual_value) / actual_value
    
    # Update prediction
    update_query = """
        UPDATE ml_predictions
        SET actual_value = $1, accuracy_score = $2
        WHERE id = $3
    """
    
    await db.execute(update_query, actual_value, accuracy, prediction_id)
    
    return {
        "message": "Actual value updated",
        "accuracy_score": accuracy
    }
