"""
WealthOS API Endpoints - Enhancements
FastAPI routes for Phase 1-3 feature persistence
"""

from fastapi import APIRouter, Depends, HTTPException, status
from typing import List, Optional
from datetime import datetime, date
from pydantic import BaseModel, Field
from decimal import Decimal
import uuid

# Import database connection
from app.database import get_db
from app.auth import get_current_user

router = APIRouter(prefix="/api/v1", tags=["enhancements"])

# ============================================
# PYDANTIC MODELS
# ============================================

# Achievement Models
class AchievementUnlock(BaseModel):
    achievement_id: str
    progress: Optional[Decimal] = 0
    tier: Optional[str] = None

class UserAchievement(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    achievement_id: str
    unlocked_at: datetime
    progress: Decimal
    tier: Optional[str]

# Goal Models
class GoalCreate(BaseModel):
    name: str = Field(..., max_length=200)
    type: str
    target_amount: Decimal
    current_amount: Optional[Decimal] = 0
    target_date: Optional[date] = None
    monthly_contribution: Optional[Decimal] = None

class GoalUpdate(BaseModel):
    name: Optional[str] = None
    current_amount: Optional[Decimal] = None
    monthly_contribution: Optional[Decimal] = None
    status: Optional[str] = None

class Goal(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    name: str
    type: str
    target_amount: Decimal
    current_amount: Decimal
    target_date: Optional[date]
    monthly_contribution: Optional[Decimal]
    status: str
    created_at: datetime
    updated_at: datetime

# Tax Harvest Models
class TaxHarvestExecute(BaseModel):
    symbol: str
    shares: Decimal
    cost_basis: Decimal
    sale_price: Decimal
    replacement_symbol: Optional[str] = None
    notes: Optional[str] = None

class TaxHarvest(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    symbol: str
    shares: Decimal
    loss_amount: Decimal
    tax_savings: Decimal
    executed_at: datetime

# Dividend Models
class DividendPayment(BaseModel):
    symbol: str
    ex_date: date
    payment_date: date
    amount: Decimal
    shares: Decimal
    total_payment: Decimal
    frequency: Optional[str] = None

# Rebalancing Models
class RebalancePlanCreate(BaseModel):
    drift_threshold: Optional[Decimal] = 5.0
    notes: Optional[str] = None

class RebalanceTrade(BaseModel):
    symbol: str
    action: str
    shares: Decimal
    price: Optional[Decimal] = None

# Risk Models
class RiskSnapshot(BaseModel):
    beta: Optional[Decimal] = None
    sharpe_ratio: Optional[Decimal] = None
    sortino_ratio: Optional[Decimal] = None
    max_drawdown: Optional[Decimal] = None
    volatility: Optional[Decimal] = None
    var_95: Optional[Decimal] = None
    cvar_95: Optional[Decimal] = None

# AI Insights Models
class AIInsightCreate(BaseModel):
    type: str
    title: str
    description: str
    confidence: Optional[Decimal] = None
    priority: Optional[str] = "medium"
    actionable: bool = False
    action: Optional[str] = None
    related_symbol: Optional[str] = None

# Alert Models
class AlertCreate(BaseModel):
    type: str
    symbol: Optional[str] = None
    name: str
    condition: str
    threshold: Decimal
    notification_channels: List[str] = ["app"]

class AlertUpdate(BaseModel):
    enabled: Optional[bool] = None
    threshold: Optional[Decimal] = None

# Social Models
class ConnectionRequest(BaseModel):
    friend_id: uuid.UUID

# Optimization Models
class OptimizationRequest(BaseModel):
    objective: str = "max-sharpe"
    constraints: Optional[dict] = None

# ============================================
# ACHIEVEMENT ENDPOINTS
# ============================================

@router.post("/achievements/unlock", response_model=UserAchievement)
async def unlock_achievement(
    achievement: AchievementUnlock,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Unlock an achievement for the current user"""
    query = """
        INSERT INTO user_achievements (user_id, achievement_id, progress, tier)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (user_id, achievement_id) 
        DO UPDATE SET progress = $3, tier = $4, unlocked_at = NOW()
        RETURNING *
    """
    result = await db.fetchrow(
        query,
        current_user["id"],
        achievement.achievement_id,
        achievement.progress,
        achievement.tier
    )
    return result

@router.get("/achievements/history", response_model=List[UserAchievement])
async def get_achievement_history(
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Get all achievements for the current user"""
    query = """
        SELECT * FROM user_achievements
        WHERE user_id = $1
        ORDER BY unlocked_at DESC
    """
    results = await db.fetch(query, current_user["id"])
    return results

# ============================================
# GOAL ENDPOINTS
# ============================================

@router.post("/goals", response_model=Goal)
async def create_goal(
    goal: GoalCreate,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Create a new financial goal"""
    query = """
        INSERT INTO financial_goals (
            user_id, name, type, target_amount, current_amount,
            target_date, monthly_contribution
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING *
    """
    result = await db.fetchrow(
        query,
        current_user["id"],
        goal.name,
        goal.type,
        goal.target_amount,
        goal.current_amount,
        goal.target_date,
        goal.monthly_contribution
    )
    return result

@router.get("/goals", response_model=List[Goal])
async def get_goals(
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Get all goals for the current user"""
    query = """
        SELECT * FROM financial_goals
        WHERE user_id = $1 AND status = 'active'
        ORDER BY created_at DESC
    """
    results = await db.fetch(query, current_user["id"])
    return results

@router.put("/goals/{goal_id}", response_model=Goal)
async def update_goal(
    goal_id: uuid.UUID,
    goal_update: GoalUpdate,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Update a financial goal"""
    # Build dynamic update query
    updates = []
    values = []
    param_count = 1
    
    if goal_update.name is not None:
        updates.append(f"name = ${param_count}")
        values.append(goal_update.name)
        param_count += 1
    
    if goal_update.current_amount is not None:
        updates.append(f"current_amount = ${param_count}")
        values.append(goal_update.current_amount)
        param_count += 1
    
    if goal_update.monthly_contribution is not None:
        updates.append(f"monthly_contribution = ${param_count}")
        values.append(goal_update.monthly_contribution)
        param_count += 1
    
    if goal_update.status is not None:
        updates.append(f"status = ${param_count}")
        values.append(goal_update.status)
        param_count += 1
    
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    values.extend([current_user["id"], goal_id])
    
    query = f"""
        UPDATE financial_goals
        SET {', '.join(updates)}, updated_at = NOW()
        WHERE user_id = ${param_count} AND id = ${param_count + 1}
        RETURNING *
    """
    
    result = await db.fetchrow(query, *values)
    if not result:
        raise HTTPException(status_code=404, detail="Goal not found")
    
    return result

@router.delete("/goals/{goal_id}")
async def delete_goal(
    goal_id: uuid.UUID,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Delete a financial goal"""
    query = """
        UPDATE financial_goals
        SET status = 'deleted'
        WHERE user_id = $1 AND id = $2
    """
    await db.execute(query, current_user["id"], goal_id)
    return {"message": "Goal deleted successfully"}

# ============================================
# TAX HARVEST ENDPOINTS
# ============================================

@router.post("/tax-harvest/execute", response_model=TaxHarvest)
async def execute_tax_harvest(
    harvest: TaxHarvestExecute,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Execute a tax-loss harvest"""
    loss_amount = (harvest.cost_basis - harvest.sale_price) * harvest.shares
    tax_rate = 0.22  # Default short-term rate
    tax_savings = loss_amount * tax_rate
    
    query = """
        INSERT INTO tax_harvest_history (
            user_id, symbol, shares, cost_basis, sale_price,
            loss_amount, tax_savings, tax_rate, replacement_symbol, notes
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *
    """
    result = await db.fetchrow(
        query,
        current_user["id"],
        harvest.symbol,
        harvest.shares,
        harvest.cost_basis,
        harvest.sale_price,
        loss_amount,
        tax_savings,
        tax_rate,
        harvest.replacement_symbol,
        harvest.notes
    )
    return result

@router.get("/tax-harvest/history", response_model=List[TaxHarvest])
async def get_tax_harvest_history(
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Get tax harvest history"""
    query = """
        SELECT * FROM tax_harvest_history
        WHERE user_id = $1
        ORDER BY executed_at DESC
        LIMIT 100
    """
    results = await db.fetch(query, current_user["id"])
    return results

# ============================================
# DIVIDEND ENDPOINTS
# ============================================

@router.post("/dividends", response_model=DividendPayment)
async def record_dividend(
    dividend: DividendPayment,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Record a dividend payment"""
    query = """
        INSERT INTO dividend_payments (
            user_id, symbol, ex_date, payment_date, amount,
            shares, total_payment, frequency, status
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending')
        RETURNING *
    """
    result = await db.fetchrow(
        query,
        current_user["id"],
        dividend.symbol,
        dividend.ex_date,
        dividend.payment_date,
        dividend.amount,
        dividend.shares,
        dividend.total_payment,
        dividend.frequency
    )
    return result

@router.get("/dividends")
async def get_dividends(
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Get dividend payment history"""
    query = """
        SELECT * FROM dividend_payments
        WHERE user_id = $1
        ORDER BY payment_date DESC
        LIMIT 100
    """
    results = await db.fetch(query, current_user["id"])
    return results

# ============================================
# REBALANCING ENDPOINTS
# ============================================

@router.post("/rebalance/plan")
async def create_rebalance_plan(
    plan: RebalancePlanCreate,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Create a rebalancing plan"""
    query = """
        INSERT INTO rebalancing_plans (
            user_id, drift_threshold, notes, status
        )
        VALUES ($1, $2, $3, 'pending')
        RETURNING *
    """
    result = await db.fetchrow(
        query,
        current_user["id"],
        plan.drift_threshold,
        plan.notes
    )
    return result

@router.get("/rebalance/history")
async def get_rebalance_history(
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Get rebalancing history"""
    query = """
        SELECT * FROM rebalancing_plans
        WHERE user_id = $1
        ORDER BY created_at DESC
        LIMIT 50
    """
    results = await db.fetch(query, current_user["id"])
    return results

# ============================================
# RISK ANALYSIS ENDPOINTS
# ============================================

@router.post("/risk/snapshot")
async def create_risk_snapshot(
    snapshot: RiskSnapshot,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Create a risk snapshot"""
    query = """
        INSERT INTO risk_snapshots (
            user_id, beta, sharpe_ratio, sortino_ratio,
            max_drawdown, volatility, var_95, cvar_95
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *
    """
    result = await db.fetchrow(
        query,
        current_user["id"],
        snapshot.beta,
        snapshot.sharpe_ratio,
        snapshot.sortino_ratio,
        snapshot.max_drawdown,
        snapshot.volatility,
        snapshot.var_95,
        snapshot.cvar_95
    )
    return result

@router.get("/risk/history")
async def get_risk_history(
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Get risk snapshot history"""
    query = """
        SELECT * FROM risk_snapshots
        WHERE user_id = $1
        ORDER BY recorded_at DESC
        LIMIT 100
    """
    results = await db.fetch(query, current_user["id"])
    return results

# ============================================
# AI INSIGHTS ENDPOINTS
# ============================================

@router.post("/ai/insights")
async def create_ai_insight(
    insight: AIInsightCreate,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Create an AI insight"""
    query = """
        INSERT INTO ai_insights_history (
            user_id, type, title, description, confidence,
            priority, actionable, action, related_symbol
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *
    """
    result = await db.fetchrow(
        query,
        current_user["id"],
        insight.type,
        insight.title,
        insight.description,
        insight.confidence,
        insight.priority,
        insight.actionable,
        insight.action,
        insight.related_symbol
    )
    return result

@router.get("/ai/insights")
async def get_ai_insights(
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Get AI insights"""
    query = """
        SELECT * FROM ai_insights_history
        WHERE user_id = $1 AND dismissed = FALSE
        ORDER BY created_at DESC
        LIMIT 50
    """
    results = await db.fetch(query, current_user["id"])
    return results

# ============================================
# ALERT ENDPOINTS
# ============================================

@router.post("/alerts")
async def create_alert(
    alert: AlertCreate,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Create an alert"""
    query = """
        INSERT INTO alerts (
            user_id, type, symbol, name, condition,
            threshold, notification_channels
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING *
    """
    result = await db.fetchrow(
        query,
        current_user["id"],
        alert.type,
        alert.symbol,
        alert.name,
        alert.condition,
        alert.threshold,
        alert.notification_channels
    )
    return result

@router.get("/alerts")
async def get_alerts(
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Get all alerts"""
    query = """
        SELECT * FROM alerts
        WHERE user_id = $1
        ORDER BY created_at DESC
    """
    results = await db.fetch(query, current_user["id"])
    return results

@router.put("/alerts/{alert_id}")
async def update_alert(
    alert_id: uuid.UUID,
    alert_update: AlertUpdate,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Update an alert"""
    updates = []
    values = []
    param_count = 1
    
    if alert_update.enabled is not None:
        updates.append(f"enabled = ${param_count}")
        values.append(alert_update.enabled)
        param_count += 1
    
    if alert_update.threshold is not None:
        updates.append(f"threshold = ${param_count}")
        values.append(alert_update.threshold)
        param_count += 1
    
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    values.extend([current_user["id"], alert_id])
    
    query = f"""
        UPDATE alerts
        SET {', '.join(updates)}, updated_at = NOW()
        WHERE user_id = ${param_count} AND id = ${param_count + 1}
        RETURNING *
    """
    
    result = await db.fetchrow(query, *values)
    if not result:
        raise HTTPException(status_code=404, detail="Alert not found")
    
    return result

@router.delete("/alerts/{alert_id}")
async def delete_alert(
    alert_id: uuid.UUID,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Delete an alert"""
    query = """
        DELETE FROM alerts
        WHERE user_id = $1 AND id = $2
    """
    await db.execute(query, current_user["id"], alert_id)
    return {"message": "Alert deleted successfully"}

# ============================================
# SOCIAL ENDPOINTS
# ============================================

@router.post("/social/connect")
async def send_connection_request(
    request: ConnectionRequest,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Send a friend connection request"""
    query = """
        INSERT INTO user_connections (user_id, friend_id, status)
        VALUES ($1, $2, 'pending')
        ON CONFLICT (user_id, friend_id) DO NOTHING
        RETURNING *
    """
    result = await db.fetchrow(
        query,
        current_user["id"],
        request.friend_id
    )
    return result

@router.get("/social/leaderboard")
async def get_leaderboard(
    period: str = "monthly",
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Get leaderboard for a period"""
    query = """
        SELECT * FROM leaderboard_entries
        WHERE period = $1
        ORDER BY rank ASC
        LIMIT 50
    """
    results = await db.fetch(query, period)
    return results

# ============================================
# OPTIMIZATION ENDPOINTS
# ============================================

@router.post("/optimize")
async def create_optimization(
    request: OptimizationRequest,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Create a portfolio optimization"""
    # This would call the optimization algorithm
    # For now, just store the request
    query = """
        INSERT INTO optimization_results (
            user_id, objective, constraints
        )
        VALUES ($1, $2, $3)
        RETURNING *
    """
    result = await db.fetchrow(
        query,
        current_user["id"],
        request.objective,
        request.constraints
    )
    return result

@router.get("/optimize/history")
async def get_optimization_history(
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Get optimization history"""
    query = """
        SELECT * FROM optimization_results
        WHERE user_id = $1
        ORDER BY created_at DESC
        LIMIT 50
    """
    results = await db.fetch(query, current_user["id"])
    return results
