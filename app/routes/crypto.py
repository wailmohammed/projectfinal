"""
WealthOS Phase 4: Cryptocurrency Integration API Routes
Handles crypto wallets, holdings, DeFi positions, and NFTs
"""

from fastapi import APIRouter, Depends, HTTPException, status
from typing import List, Optional
from pydantic import BaseModel, UUID4
from datetime import datetime
import asyncpg

router = APIRouter(prefix="/api/v1/crypto", tags=["Cryptocurrency"])

# ============================================
# MODELS
# ============================================

class CryptoWallet(BaseModel):
    id: UUID4
    user_id: UUID4
    wallet_address: str
    blockchain: str
    wallet_type: Optional[str]
    label: Optional[str]
    is_active: bool
    last_synced_at: Optional[datetime]
    created_at: datetime

class AddWallet(BaseModel):
    wallet_address: str
    blockchain: str
    wallet_type: Optional[str] = None
    label: Optional[str] = None

class CryptoHolding(BaseModel):
    id: UUID4
    wallet_id: UUID4
    token_address: str
    token_symbol: str
    token_name: Optional[str]
    balance: float
    usd_value: float
    cost_basis: Optional[float]
    last_updated: datetime

class DeFiPosition(BaseModel):
    id: UUID4
    wallet_id: UUID4
    protocol: str
    position_type: str
    tokens: dict
    usd_value: float
    apy: float
    rewards_earned: float
    last_updated: datetime

class NFTHolding(BaseModel):
    id: UUID4
    wallet_id: UUID4
    contract_address: str
    token_id: str
    collection_name: Optional[str]
    token_name: Optional[str]
    image_url: Optional[str]
    floor_price: Optional[float]
    last_sale_price: Optional[float]
    metadata: dict
    last_updated: datetime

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
            detail="Crypto integration requires Pro or Enterprise plan"
        )

# ============================================
# WALLET ROUTES
# ============================================

@router.post("/wallets", response_model=CryptoWallet, status_code=status.HTTP_201_CREATED)
async def add_wallet(
    wallet: AddWallet,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Add a crypto wallet
    
    - **wallet_address**: Wallet public address
    - **blockchain**: 'ethereum', 'bsc', 'polygon', 'solana', 'bitcoin'
    - **wallet_type**: 'metamask', 'coinbase', 'ledger', etc.
    - **label**: Custom label for wallet
    
    Requires: Pro or Enterprise plan
    """
    await check_pro_access(current_user)
    
    query = """
        INSERT INTO crypto_wallets (
            user_id, wallet_address, blockchain, wallet_type, label
        )
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *
    """
    
    try:
        result = await db.fetchrow(
            query,
            current_user['id'],
            wallet.wallet_address,
            wallet.blockchain,
            wallet.wallet_type,
            wallet.label
        )
        return dict(result)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

@router.get("/wallets", response_model=List[CryptoWallet])
async def list_wallets(
    blockchain: Optional[str] = None,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    List user's crypto wallets
    
    - **blockchain**: Filter by blockchain
    """
    await check_pro_access(current_user)
    
    query = """
        SELECT * FROM crypto_wallets
        WHERE user_id = $1
        AND ($2::text IS NULL OR blockchain = $2)
        AND is_active = true
        ORDER BY created_at DESC
    """
    
    wallets = await db.fetch(query, current_user['id'], blockchain)
    return [dict(wallet) for wallet in wallets]

@router.delete("/wallets/{wallet_id}")
async def remove_wallet(
    wallet_id: UUID4,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Remove a crypto wallet"""
    query = """
        UPDATE crypto_wallets
        SET is_active = false
        WHERE id = $1 AND user_id = $2
        RETURNING id
    """
    
    result = await db.fetchval(query, wallet_id, current_user['id'])
    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Wallet not found"
        )
    
    return {"message": "Wallet removed successfully"}

# ============================================
# HOLDINGS ROUTES
# ============================================

@router.get("/wallets/{wallet_id}/holdings", response_model=List[CryptoHolding])
async def get_wallet_holdings(
    wallet_id: UUID4,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Get all token holdings for a wallet"""
    # Verify wallet ownership
    wallet_query = """
        SELECT id FROM crypto_wallets
        WHERE id = $1 AND user_id = $2
    """
    wallet = await db.fetchval(wallet_query, wallet_id, current_user['id'])
    
    if not wallet:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Wallet not found"
        )
    
    # Get holdings
    query = """
        SELECT * FROM crypto_holdings
        WHERE wallet_id = $1
        ORDER BY usd_value DESC
    """
    
    holdings = await db.fetch(query, wallet_id)
    return [dict(holding) for holding in holdings]

@router.post("/wallets/{wallet_id}/sync")
async def sync_wallet(
    wallet_id: UUID4,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Sync wallet holdings from blockchain
    
    This would trigger a background job to fetch latest data
    """
    # Verify wallet ownership
    wallet_query = """
        SELECT * FROM crypto_wallets
        WHERE id = $1 AND user_id = $2
    """
    wallet = await db.fetchrow(wallet_query, wallet_id, current_user['id'])
    
    if not wallet:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Wallet not found"
        )
    
    # TODO: Trigger background sync job
    # This would use Web3.js/Ethers.js to fetch on-chain data
    
    # Update last_synced_at
    update_query = """
        UPDATE crypto_wallets
        SET last_synced_at = NOW()
        WHERE id = $1
    """
    await db.execute(update_query, wallet_id)
    
    return {
        "message": "Wallet sync initiated",
        "wallet_id": wallet_id,
        "blockchain": wallet['blockchain']
    }

# ============================================
# DEFI ROUTES
# ============================================

@router.get("/wallets/{wallet_id}/defi", response_model=List[DeFiPosition])
async def get_defi_positions(
    wallet_id: UUID4,
    protocol: Optional[str] = None,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Get DeFi positions for a wallet
    
    - **protocol**: Filter by protocol (uniswap, aave, compound, etc.)
    """
    # Verify wallet ownership
    wallet_query = """
        SELECT id FROM crypto_wallets
        WHERE id = $1 AND user_id = $2
    """
    wallet = await db.fetchval(wallet_query, wallet_id, current_user['id'])
    
    if not wallet:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Wallet not found"
        )
    
    # Get DeFi positions
    query = """
        SELECT * FROM defi_positions
        WHERE wallet_id = $1
        AND ($2::text IS NULL OR protocol = $2)
        ORDER BY usd_value DESC
    """
    
    positions = await db.fetch(query, wallet_id, protocol)
    return [dict(pos) for pos in positions]

# ============================================
# NFT ROUTES
# ============================================

@router.get("/nfts", response_model=List[NFTHolding])
async def get_nft_collection(
    collection_name: Optional[str] = None,
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Get user's NFT collection across all wallets
    
    - **collection_name**: Filter by collection
    """
    await check_pro_access(current_user)
    
    query = """
        SELECT n.* FROM nft_holdings n
        JOIN crypto_wallets w ON n.wallet_id = w.id
        WHERE w.user_id = $1
        AND ($2::text IS NULL OR n.collection_name ILIKE $2)
        ORDER BY n.floor_price DESC NULLS LAST
    """
    
    nfts = await db.fetch(query, current_user['id'], f"%{collection_name}%" if collection_name else None)
    return [dict(nft) for nft in nfts]

# ============================================
# ANALYTICS
# ============================================

@router.get("/analytics")
async def get_crypto_analytics(
    db: asyncpg.Connection = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Get comprehensive crypto portfolio analytics
    
    Returns total value, distribution by blockchain, top holdings, etc.
    """
    await check_pro_access(current_user)
    
    # Total value across all wallets
    total_query = """
        SELECT 
            SUM(h.usd_value) as total_crypto_value,
            COUNT(DISTINCT w.id) as total_wallets,
            COUNT(DISTINCT h.token_symbol) as unique_tokens
        FROM crypto_holdings h
        JOIN crypto_wallets w ON h.wallet_id = w.id
        WHERE w.user_id = $1 AND w.is_active = true
    """
    
    totals = await db.fetchrow(total_query, current_user['id'])
    
    # Distribution by blockchain
    blockchain_query = """
        SELECT 
            w.blockchain,
            SUM(h.usd_value) as value,
            COUNT(h.id) as token_count
        FROM crypto_holdings h
        JOIN crypto_wallets w ON h.wallet_id = w.id
        WHERE w.user_id = $1 AND w.is_active = true
        GROUP BY w.blockchain
        ORDER BY value DESC
    """
    
    by_blockchain = await db.fetch(blockchain_query, current_user['id'])
    
    # Top holdings
    top_holdings_query = """
        SELECT 
            h.token_symbol,
            h.token_name,
            SUM(h.usd_value) as total_value,
            SUM(h.balance) as total_balance
        FROM crypto_holdings h
        JOIN crypto_wallets w ON h.wallet_id = w.id
        WHERE w.user_id = $1 AND w.is_active = true
        GROUP BY h.token_symbol, h.token_name
        ORDER BY total_value DESC
        LIMIT 10
    """
    
    top_holdings = await db.fetch(top_holdings_query, current_user['id'])
    
    # DeFi total value
    defi_query = """
        SELECT 
            SUM(d.usd_value) as total_defi_value,
            SUM(d.rewards_earned) as total_rewards
        FROM defi_positions d
        JOIN crypto_wallets w ON d.wallet_id = w.id
        WHERE w.user_id = $1 AND w.is_active = true
    """
    
    defi_totals = await db.fetchrow(defi_query, current_user['id'])
    
    return {
        "total_value": float(totals['total_crypto_value'] or 0),
        "total_wallets": totals['total_wallets'],
        "unique_tokens": totals['unique_tokens'],
        "by_blockchain": [dict(row) for row in by_blockchain],
        "top_holdings": [dict(row) for row in top_holdings],
        "defi_value": float(defi_totals['total_defi_value'] or 0),
        "defi_rewards": float(defi_totals['total_rewards'] or 0)
    }
