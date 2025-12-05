"""
WealthOS Phase 4: Real Estate API Routes
Handles property tracking, valuations, and analytics
"""

from fastapi import APIRouter, Depends, HTTPException, status
from typing import List, Optional
from pydantic import BaseModel, UUID4
from datetime import datetime, date
from decimal import Decimal
import asyncpg

router = APIRouter(prefix="/api/v1/real-estate", tags=["Real Estate"])

# ============================================
# MODELS
# ============================================

class RealEstateProperty(BaseModel):
    id: UUID4
    user_id: UUID4
    address: str
    city: Optional[str]
    state: Optional[str]
    zip_code: Optional[str]
    property_type: str
    purchase_price: Optional[Decimal]
    purchase_date: Optional[date]
    current_value: Optional[Decimal]
    mortgage_balance: Optional[Decimal]
    mortgage_rate: Optional[Decimal]
    mortgage_term_months: Optional[int]
    monthly_rent: Optional[Decimal]
    monthly_expenses: Optional[Decimal]
    square_feet: Optional[int]
    bedrooms: Optional[int]
    bathrooms: Optional[Decimal]
    notes: Optional[str]
    created_at: datetime
    updated_at: datetime

class CreateProperty(BaseModel):
    address: str
    city: Optional[str] = None
    state: Optional[str] = None
    zip_code: Optional[str] = None
    property_type: str  # 'residential', 'commercial', 'land', 'multi_family'
    purchase_price: Optional[Decimal] = None
    purchase_date: Optional[date] = None
    current_value: Optional[Decimal] = None
    mortgage_balance: Optional[Decimal] = None
    mortgage_rate: Optional[Decimal] = None
    mortgage_term_months: Optional[int] = None
    monthly_rent: Optional[Decimal] = None
    monthly_expenses: Optional[Decimal] = None
    square_feet: Optional[int] = None
    bedrooms: Optional[int] = None
    bathrooms: Optional[Decimal] = None
    notes: Optional[str] = None

class PropertyValueHistory(BaseModel):
    id: UUID4
    property_id: UUID4
    value: Decimal
    source: str
    recorded_date: date
    created_at: datetime

class PropertyAnalytics(BaseModel):
    property_id: UUID4
    total_equity: Decimal
    cap_rate: Optional[Decimal]
    cash_flow: Optional[Decimal]
    roi: Optional[Decimal]
    appreciation_rate: Optional[Decimal]
    total_return: Optional[Decimal]

# ============================================
# DEPENDENCIES
# ============================================

async def get_db():
    """Get database connection"""
    pass

async def get_current_user():
    """Get current authenticated user"""
    pass

async def check_pro_access(current_user: dict):
    """Check if user has Pro or Enterprise plan"""
    if current_user.get('plan') not in ['Pro', 'Enterprise']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Real estate tracking requires Pro or Enterprise plan"
        )

# ============================================
# PROPERTY ROUTES
# ============================================

@router.post("/properties", response_model=RealEstateProperty, status_code=status.HTTP_201_CREATED)
async def add_property(
    property_data: CreateProperty,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Add a real estate property
    
    Requires: Pro or Enterprise plan
    """
    await check_pro_access(current_user)
    
    query = """
        INSERT INTO real_estate_properties (
            user_id, address, city, state, zip_code, property_type,
            purchase_price, purchase_date, current_value, mortgage_balance,
            mortgage_rate, mortgage_term_months, monthly_rent, monthly_expenses,
            square_feet, bedrooms, bathrooms, notes
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
        RETURNING *
    """
    
    try:
        result = await db.fetchrow(
            query,
            current_user['id'],
            property_data.address,
            property_data.city,
            property_data.state,
            property_data.zip_code,
            property_data.property_type,
            property_data.purchase_price,
            property_data.purchase_date,
            property_data.current_value,
            property_data.mortgage_balance,
            property_data.mortgage_rate,
            property_data.mortgage_term_months,
            property_data.monthly_rent,
            property_data.monthly_expenses,
            property_data.square_feet,
            property_data.bedrooms,
            property_data.bathrooms,
            property_data.notes
        )
        return dict(result)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

@router.get("/properties", response_model=List[RealEstateProperty])
async def list_properties(
    property_type: Optional[str] = None,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    List user's real estate properties
    
    - **property_type**: Filter by type
    """
    await check_pro_access(current_user)
    
    query = """
        SELECT * FROM real_estate_properties
        WHERE user_id = $1
        AND ($2::text IS NULL OR property_type = $2)
        ORDER BY created_at DESC
    """
    
    properties = await db.fetch(query, current_user['id'], property_type)
    return [dict(prop) for prop in properties]

@router.get("/properties/{property_id}", response_model=RealEstateProperty)
async def get_property(
    property_id: UUID4,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Get property details"""
    query = """
        SELECT * FROM real_estate_properties
        WHERE id = $1 AND user_id = $2
    """
    
    property_data = await db.fetchrow(query, property_id, current_user['id'])
    if not property_data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Property not found"
        )
    
    return dict(property_data)

@router.put("/properties/{property_id}", response_model=RealEstateProperty)
async def update_property(
    property_id: UUID4,
    property_data: CreateProperty,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Update property details"""
    # Verify ownership
    check_query = """
        SELECT id FROM real_estate_properties
        WHERE id = $1 AND user_id = $2
    """
    exists = await db.fetchval(check_query, property_id, current_user['id'])
    
    if not exists:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Property not found"
        )
    
    # Update property
    update_query = """
        UPDATE real_estate_properties
        SET address = $1, city = $2, state = $3, zip_code = $4,
            property_type = $5, purchase_price = $6, purchase_date = $7,
            current_value = $8, mortgage_balance = $9, mortgage_rate = $10,
            mortgage_term_months = $11, monthly_rent = $12, monthly_expenses = $13,
            square_feet = $14, bedrooms = $15, bathrooms = $16, notes = $17,
            updated_at = NOW()
        WHERE id = $18
        RETURNING *
    """
    
    result = await db.fetchrow(
        update_query,
        property_data.address,
        property_data.city,
        property_data.state,
        property_data.zip_code,
        property_data.property_type,
        property_data.purchase_price,
        property_data.purchase_date,
        property_data.current_value,
        property_data.mortgage_balance,
        property_data.mortgage_rate,
        property_data.mortgage_term_months,
        property_data.monthly_rent,
        property_data.monthly_expenses,
        property_data.square_feet,
        property_data.bedrooms,
        property_data.bathrooms,
        property_data.notes,
        property_id
    )
    
    return dict(result)

@router.delete("/properties/{property_id}")
async def delete_property(
    property_id: UUID4,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Delete a property"""
    query = """
        DELETE FROM real_estate_properties
        WHERE id = $1 AND user_id = $2
        RETURNING id
    """
    
    result = await db.fetchval(query, property_id, current_user['id'])
    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Property not found"
        )
    
    return {"message": "Property deleted successfully"}

# ============================================
# VALUATION ROUTES
# ============================================

@router.get("/properties/{property_id}/history", response_model=List[PropertyValueHistory])
async def get_value_history(
    property_id: UUID4,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Get property value history"""
    # Verify ownership
    check_query = """
        SELECT id FROM real_estate_properties
        WHERE id = $1 AND user_id = $2
    """
    exists = await db.fetchval(check_query, property_id, current_user['id'])
    
    if not exists:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Property not found"
        )
    
    # Get history
    query = """
        SELECT * FROM property_value_history
        WHERE property_id = $1
        ORDER BY recorded_date DESC
    """
    
    history = await db.fetch(query, property_id)
    return [dict(h) for h in history]

@router.post("/properties/{property_id}/sync-value")
async def sync_property_value(
    property_id: UUID4,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Sync property value from Zillow/Redfin API
    
    This would trigger a background job to fetch latest valuation
    """
    # Verify ownership
    check_query = """
        SELECT * FROM real_estate_properties
        WHERE id = $1 AND user_id = $2
    """
    property_data = await db.fetchrow(check_query, property_id, current_user['id'])
    
    if not property_data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Property not found"
        )
    
    # TODO: Call Zillow/Redfin API
    # For now, return a placeholder response
    
    return {
        "message": "Property valuation sync initiated",
        "property_id": property_id,
        "address": property_data['address']
    }

# ============================================
# ANALYTICS ROUTES
# ============================================

@router.get("/properties/{property_id}/analytics", response_model=PropertyAnalytics)
async def get_property_analytics(
    property_id: UUID4,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Get property analytics
    
    Calculates:
    - Total equity
    - Cap rate
    - Cash flow
    - ROI
    - Appreciation rate
    """
    # Get property
    query = """
        SELECT * FROM real_estate_properties
        WHERE id = $1 AND user_id = $2
    """
    prop = await db.fetchrow(query, property_id, current_user['id'])
    
    if not prop:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Property not found"
        )
    
    # Calculate metrics
    current_value = Decimal(prop['current_value'] or 0)
    mortgage_balance = Decimal(prop['mortgage_balance'] or 0)
    purchase_price = Decimal(prop['purchase_price'] or 0)
    monthly_rent = Decimal(prop['monthly_rent'] or 0)
    monthly_expenses = Decimal(prop['monthly_expenses'] or 0)
    
    # Total equity
    total_equity = current_value - mortgage_balance
    
    # Cap rate (annual NOI / current value)
    annual_noi = (monthly_rent - monthly_expenses) * 12
    cap_rate = (annual_noi / current_value * 100) if current_value > 0 else None
    
    # Cash flow
    cash_flow = monthly_rent - monthly_expenses
    
    # ROI
    total_invested = purchase_price - mortgage_balance
    roi = (total_equity / total_invested * 100) if total_invested > 0 else None
    
    # Appreciation rate
    appreciation = current_value - purchase_price
    appreciation_rate = (appreciation / purchase_price * 100) if purchase_price > 0 else None
    
    # Total return
    total_return = appreciation + (annual_noi * Decimal('5'))  # Assuming 5 years
    
    return {
        "property_id": property_id,
        "total_equity": total_equity,
        "cap_rate": cap_rate,
        "cash_flow": cash_flow,
        "roi": roi,
        "appreciation_rate": appreciation_rate,
        "total_return": total_return
    }

@router.get("/analytics")
async def get_portfolio_analytics(
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Get real estate portfolio analytics
    
    Returns total value, equity, cash flow, etc.
    """
    await check_pro_access(current_user)
    
    query = """
        SELECT 
            COUNT(*) as total_properties,
            SUM(current_value) as total_value,
            SUM(current_value - COALESCE(mortgage_balance, 0)) as total_equity,
            SUM(COALESCE(monthly_rent, 0)) as total_monthly_rent,
            SUM(COALESCE(monthly_expenses, 0)) as total_monthly_expenses,
            SUM(COALESCE(monthly_rent, 0) - COALESCE(monthly_expenses, 0)) as total_cash_flow
        FROM real_estate_properties
        WHERE user_id = $1
    """
    
    analytics = await db.fetchrow(query, current_user['id'])
    
    # Get property type distribution
    type_query = """
        SELECT 
            property_type,
            COUNT(*) as count,
            SUM(current_value) as total_value
        FROM real_estate_properties
        WHERE user_id = $1
        GROUP BY property_type
    """
    
    by_type = await db.fetch(type_query, current_user['id'])
    
    return {
        "total_properties": analytics['total_properties'],
        "total_value": float(analytics['total_value'] or 0),
        "total_equity": float(analytics['total_equity'] or 0),
        "total_monthly_rent": float(analytics['total_monthly_rent'] or 0),
        "total_monthly_expenses": float(analytics['total_monthly_expenses'] or 0),
        "total_cash_flow": float(analytics['total_cash_flow'] or 0),
        "annual_cash_flow": float((analytics['total_cash_flow'] or 0) * 12),
        "by_type": [dict(row) for row in by_type]
    }

# ============================================
# MORTGAGE CALCULATOR
# ============================================

@router.post("/calculator/mortgage")
async def calculate_mortgage(
    loan_amount: Decimal,
    interest_rate: Decimal,
    term_years: int,
    down_payment: Optional[Decimal] = None
):
    """
    Calculate mortgage payment
    
    - **loan_amount**: Total loan amount
    - **interest_rate**: Annual interest rate (e.g., 3.5 for 3.5%)
    - **term_years**: Loan term in years
    - **down_payment**: Down payment amount
    """
    # Calculate monthly payment
    monthly_rate = interest_rate / 100 / 12
    num_payments = term_years * 12
    
    if monthly_rate == 0:
        monthly_payment = loan_amount / num_payments
    else:
        monthly_payment = loan_amount * (
            monthly_rate * (1 + monthly_rate) ** num_payments
        ) / ((1 + monthly_rate) ** num_payments - 1)
    
    total_payment = monthly_payment * num_payments
    total_interest = total_payment - loan_amount
    
    return {
        "loan_amount": float(loan_amount),
        "down_payment": float(down_payment or 0),
        "interest_rate": float(interest_rate),
        "term_years": term_years,
        "monthly_payment": float(monthly_payment),
        "total_payment": float(total_payment),
        "total_interest": float(total_interest)
    }
