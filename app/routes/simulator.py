"""
WealthOS Phase 4: Investment Simulator API Routes
Handles paper trading, competitions, and leaderboards
"""

from fastapi import APIRouter, Depends, HTTPException, status
from typing import List, Optional
from pydantic import BaseModel, UUID4
from datetime import datetime, date
from decimal import Decimal
import asyncpg

router = APIRouter(prefix="/api/v1/simulator", tags=["Investment Simulator"])

# ============================================
# MODELS
# ============================================

class SimulatorPortfolio(BaseModel):
    id: UUID4
    user_id: UUID4
    name: str
    starting_cash: Decimal
    current_cash: Decimal
    total_value: Decimal
    total_return: Decimal
    total_return_pct: Decimal
    is_active: bool
    created_at: datetime

class CreatePortfolio(BaseModel):
    name: str
    starting_cash: Decimal = Decimal('100000.00')

class ExecuteTrade(BaseModel):
    symbol: str
    action: str  # 'BUY' or 'SELL'
    shares: Decimal
    price: Optional[Decimal] = None  # If None, use current market price

class SimulatorTrade(BaseModel):
    id: UUID4
    portfolio_id: UUID4
    symbol: str
    action: str
    shares: Decimal
    price: Decimal
    total_cost: Decimal
    commission: Decimal
    executed_at: datetime

class SimulatorHolding(BaseModel):
    id: UUID4
    portfolio_id: UUID4
    symbol: str
    shares: Decimal
    avg_cost: Decimal
    current_price: Decimal
    current_value: Decimal
    unrealized_gain: Decimal
    unrealized_gain_pct: Decimal

class Challenge(BaseModel):
    id: UUID4
    title: str
    description: Optional[str]
    starting_cash: Decimal
    duration_days: int
    start_date: date
    end_date: date
    rules: dict
    prize_description: Optional[str]
    status: str

class LeaderboardEntry(BaseModel):
    rank: int
    user_id: UUID4
    username: str
    portfolio_id: UUID4
    final_value: Decimal
    final_return_pct: Decimal

# ============================================
# DEPENDENCIES
# ============================================

async def get_db():
    """Get database connection"""
    pass

async def get_current_user():
    """Get current authenticated user"""
    pass

async def get_current_market_price(symbol: str) -> Decimal:
    """Get current market price for a symbol"""
    # This would call your existing price API
    # For now, return a placeholder
    return Decimal('100.00')

# ============================================
# PORTFOLIO ROUTES
# ============================================

@router.post("/portfolios", response_model=SimulatorPortfolio, status_code=status.HTTP_201_CREATED)
async def create_simulator_portfolio(
    portfolio: CreatePortfolio,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Create a new simulator portfolio
    
    - **name**: Portfolio name
    - **starting_cash**: Starting cash (default: $100,000)
    """
    query = """
        INSERT INTO simulator_portfolios (
            user_id, name, starting_cash, current_cash, total_value
        )
        VALUES ($1, $2, $3, $3, $3)
        RETURNING *
    """
    
    result = await db.fetchrow(
        query,
        current_user['id'],
        portfolio.name,
        portfolio.starting_cash
    )
    
    return dict(result)

@router.get("/portfolios", response_model=List[SimulatorPortfolio])
async def list_simulator_portfolios(
    active_only: bool = True,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """List user's simulator portfolios"""
    query = """
        SELECT * FROM simulator_portfolios
        WHERE user_id = $1
        AND ($2 = false OR is_active = true)
        ORDER BY created_at DESC
    """
    
    portfolios = await db.fetch(query, current_user['id'], active_only)
    return [dict(p) for p in portfolios]

@router.get("/portfolios/{portfolio_id}", response_model=SimulatorPortfolio)
async def get_simulator_portfolio(
    portfolio_id: UUID4,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Get simulator portfolio details"""
    query = """
        SELECT * FROM simulator_portfolios
        WHERE id = $1 AND user_id = $2
    """
    
    portfolio = await db.fetchrow(query, portfolio_id, current_user['id'])
    if not portfolio:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Portfolio not found"
        )
    
    return dict(portfolio)

# ============================================
# TRADING ROUTES
# ============================================

@router.post("/portfolios/{portfolio_id}/trade", response_model=SimulatorTrade)
async def execute_simulated_trade(
    portfolio_id: UUID4,
    trade: ExecuteTrade,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Execute a simulated trade
    
    - **symbol**: Stock ticker
    - **action**: 'BUY' or 'SELL'
    - **shares**: Number of shares
    - **price**: Execution price (if None, uses current market price)
    """
    # Get portfolio
    portfolio_query = """
        SELECT * FROM simulator_portfolios
        WHERE id = $1 AND user_id = $2 AND is_active = true
    """
    portfolio = await db.fetchrow(portfolio_query, portfolio_id, current_user['id'])
    
    if not portfolio:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Portfolio not found or inactive"
        )
    
    # Get price
    price = trade.price if trade.price else await get_current_market_price(trade.symbol)
    total_cost = price * trade.shares
    commission = Decimal('0.00')  # Free trading in simulator
    
    # Validate trade
    if trade.action == 'BUY':
        if portfolio['current_cash'] < total_cost:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Insufficient cash"
            )
    elif trade.action == 'SELL':
        # Check if user has enough shares
        holding_query = """
            SELECT shares FROM simulator_holdings
            WHERE portfolio_id = $1 AND symbol = $2
        """
        current_shares = await db.fetchval(holding_query, portfolio_id, trade.symbol.upper())
        if not current_shares or current_shares < trade.shares:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Insufficient shares"
            )
    
    # Execute trade
    trade_query = """
        INSERT INTO simulator_trades (
            portfolio_id, symbol, action, shares, price, total_cost, commission
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING *
    """
    
    trade_result = await db.fetchrow(
        trade_query,
        portfolio_id,
        trade.symbol.upper(),
        trade.action,
        trade.shares,
        price,
        total_cost,
        commission
    )
    
    # Update portfolio cash
    if trade.action == 'BUY':
        new_cash = portfolio['current_cash'] - total_cost
    else:
        new_cash = portfolio['current_cash'] + total_cost
    
    await db.execute(
        "UPDATE simulator_portfolios SET current_cash = $1 WHERE id = $2",
        new_cash,
        portfolio_id
    )
    
    # Update holdings
    if trade.action == 'BUY':
        # Add to holdings
        holding_update = """
            INSERT INTO simulator_holdings (portfolio_id, symbol, shares, avg_cost)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (portfolio_id, symbol) DO UPDATE
            SET shares = simulator_holdings.shares + $3,
                avg_cost = (simulator_holdings.avg_cost * simulator_holdings.shares + $4 * $3) / (simulator_holdings.shares + $3)
        """
        await db.execute(holding_update, portfolio_id, trade.symbol.upper(), trade.shares, price)
    else:
        # Subtract from holdings
        holding_update = """
            UPDATE simulator_holdings
            SET shares = shares - $1
            WHERE portfolio_id = $2 AND symbol = $3
        """
        await db.execute(holding_update, trade.shares, portfolio_id, trade.symbol.upper())
        
        # Delete if shares = 0
        await db.execute(
            "DELETE FROM simulator_holdings WHERE portfolio_id = $1 AND shares <= 0",
            portfolio_id
        )
    
    return dict(trade_result)

@router.get("/portfolios/{portfolio_id}/holdings", response_model=List[SimulatorHolding])
async def get_simulator_holdings(
    portfolio_id: UUID4,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Get current holdings in simulator portfolio"""
    # Verify ownership
    portfolio_query = """
        SELECT id FROM simulator_portfolios
        WHERE id = $1 AND user_id = $2
    """
    portfolio = await db.fetchval(portfolio_query, portfolio_id, current_user['id'])
    
    if not portfolio:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Portfolio not found"
        )
    
    # Get holdings
    query = """
        SELECT * FROM simulator_holdings
        WHERE portfolio_id = $1
        ORDER BY current_value DESC
    """
    
    holdings = await db.fetch(query, portfolio_id)
    return [dict(h) for h in holdings]

@router.get("/portfolios/{portfolio_id}/trades", response_model=List[SimulatorTrade])
async def get_trade_history(
    portfolio_id: UUID4,
    limit: int = 50,
    offset: int = 0,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Get trade history for simulator portfolio"""
    # Verify ownership
    portfolio_query = """
        SELECT id FROM simulator_portfolios
        WHERE id = $1 AND user_id = $2
    """
    portfolio = await db.fetchval(portfolio_query, portfolio_id, current_user['id'])
    
    if not portfolio:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Portfolio not found"
        )
    
    # Get trades
    query = """
        SELECT * FROM simulator_trades
        WHERE portfolio_id = $1
        ORDER BY executed_at DESC
        LIMIT $2 OFFSET $3
    """
    
    trades = await db.fetch(query, portfolio_id, limit, offset)
    return [dict(t) for t in trades]

# ============================================
# CHALLENGES & LEADERBOARD
# ============================================

@router.get("/challenges", response_model=List[Challenge])
async def list_challenges(
    status_filter: Optional[str] = None,
    db: asyncpg.Connection = Depends(get_db)
):
    """
    List trading challenges
    
    - **status_filter**: Filter by status ('upcoming', 'active', 'completed')
    """
    query = """
        SELECT * FROM simulator_challenges
        WHERE ($1::text IS NULL OR status = $1)
        ORDER BY start_date DESC
    """
    
    challenges = await db.fetch(query, status_filter)
    return [dict(c) for c in challenges]

@router.post("/challenges/{challenge_id}/join")
async def join_challenge(
    challenge_id: UUID4,
    portfolio_id: UUID4,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Join a trading challenge with a simulator portfolio"""
    # Verify portfolio ownership
    portfolio_query = """
        SELECT * FROM simulator_portfolios
        WHERE id = $1 AND user_id = $2
    """
    portfolio = await db.fetchrow(portfolio_query, portfolio_id, current_user['id'])
    
    if not portfolio:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Portfolio not found"
        )
    
    # Join challenge
    query = """
        INSERT INTO challenge_participants (challenge_id, user_id, portfolio_id)
        VALUES ($1, $2, $3)
        ON CONFLICT (challenge_id, user_id) DO NOTHING
        RETURNING id
    """
    
    try:
        result = await db.fetchval(query, challenge_id, current_user['id'], portfolio_id)
        if result:
            return {"message": "Successfully joined challenge"}
        else:
            return {"message": "Already participating in this challenge"}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

@router.get("/leaderboard", response_model=List[LeaderboardEntry])
async def get_global_leaderboard(
    period: str = 'all_time',  # 'daily', 'weekly', 'monthly', 'all_time'
    limit: int = 100,
    db: asyncpg.Connection = Depends(get_db)
):
    """
    Get global simulator leaderboard
    
    - **period**: Time period for leaderboard
    - **limit**: Number of entries
    """
    query = """
        SELECT 
            ROW_NUMBER() OVER (ORDER BY total_return_pct DESC) as rank,
            user_id,
            id as portfolio_id,
            total_value as final_value,
            total_return_pct as final_return_pct
        FROM simulator_portfolios
        WHERE is_active = true
        ORDER BY total_return_pct DESC
        LIMIT $1
    """
    
    leaderboard = await db.fetch(query, limit)
    
    # Add usernames (would need to join with users table)
    result = []
    for entry in leaderboard:
        result.append({
            "rank": entry['rank'],
            "user_id": entry['user_id'],
            "username": f"User_{str(entry['user_id'])[:8]}",  # Placeholder
            "portfolio_id": entry['portfolio_id'],
            "final_value": entry['final_value'],
            "final_return_pct": entry['final_return_pct']
        })
    
    return result
