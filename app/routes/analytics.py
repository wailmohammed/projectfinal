"""
Analytics Routes

Provides analytics data for admin dashboard.
"""

from fastapi import APIRouter, HTTPException, Depends, Query
from typing import Optional

from app.services.analytics_service import analytics_service
from app.database import get_db

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("/revenue")
async def get_revenue_analytics(
    days: int = Query(30, ge=1, le=365),
    db=Depends(get_db)
):
    """
    Get revenue analytics
    
    Query params:
        days: Number of days to analyze (default: 30)
    
    Returns:
        Revenue metrics including total, daily data, and growth
    """
    try:
        metrics = await analytics_service.get_revenue_metrics(db, days)
        return metrics
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/users")
async def get_user_analytics(
    days: int = Query(30, ge=1, le=365),
    db=Depends(get_db)
):
    """
    Get user growth analytics
    
    Query params:
        days: Number of days to analyze (default: 30)
    
    Returns:
        User growth metrics including signups, active users, and plan distribution
    """
    try:
        metrics = await analytics_service.get_user_growth_metrics(db, days)
        return metrics
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/conversions")
async def get_conversion_analytics(db=Depends(get_db)):
    """
    Get subscription conversion analytics
    
    Returns:
        Conversion metrics including rate, funnel, and ARPU
    """
    try:
        metrics = await analytics_service.get_conversion_metrics(db)
        return metrics
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/dashboard")
async def get_dashboard_summary(db=Depends(get_db)):
    """
    Get complete dashboard summary
    
    Returns:
        Combined metrics for dashboard overview
    """
    try:
        revenue = await analytics_service.get_revenue_metrics(db, 30)
        users = await analytics_service.get_user_growth_metrics(db, 30)
        conversions = await analytics_service.get_conversion_metrics(db)
        
        return {
            "revenue": revenue,
            "users": users,
            "conversions": conversions
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
