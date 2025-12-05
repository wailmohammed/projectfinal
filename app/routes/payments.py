"""
Payment Routes

Handles payment initiation, verification, and webhook endpoints.
"""

from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
import uuid

from app.services.crypto_payment import payment_service
from app.database import get_db

router = APIRouter(prefix="/api/payments", tags=["payments"])


# Request/Response Models
class PaymentInitiateRequest(BaseModel):
    user_id: str
    plan_id: str
    amount: float
    currency: str  # 'BTC' or 'ETH'
    wallet_id: str


class PaymentVerifyRequest(BaseModel):
    payment_id: str
    tx_hash: str


class PaymentResponse(BaseModel):
    id: str
    user_id: str
    plan_id: str
    amount: float
    currency: str
    wallet_address: str
    status: str
    tx_hash: Optional[str] = None
    confirmations: Optional[int] = None
    created_at: datetime
    confirmed_at: Optional[datetime] = None


@router.post("/initiate", response_model=PaymentResponse)
async def initiate_payment(request: PaymentInitiateRequest, db=Depends(get_db)):
    """
    Initiate a new payment
    
    Creates a payment record and returns wallet address for user to send to.
    """
    try:
        # Get wallet address from crypto_wallets table
        wallet_query = """
            SELECT address FROM crypto_wallets 
            WHERE id = $1 AND is_enabled = true
        """
        wallet = await db.fetchrow(wallet_query, uuid.UUID(request.wallet_id))
        
        if not wallet:
            raise HTTPException(status_code=404, detail="Wallet not found or disabled")
        
        # Create payment record
        payment_id = str(uuid.uuid4())
        insert_query = """
            INSERT INTO payments (
                id, user_id, plan_id, amount, currency, 
                wallet_id, status, created_at
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING *
        """
        
        payment = await db.fetchrow(
            insert_query,
            uuid.UUID(payment_id),
            uuid.UUID(request.user_id),
            request.plan_id,
            request.amount,
            request.currency,
            uuid.UUID(request.wallet_id),
            'pending',
            datetime.utcnow()
        )
        
        return PaymentResponse(
            id=str(payment['id']),
            user_id=str(payment['user_id']),
            plan_id=payment['plan_id'],
            amount=float(payment['amount']),
            currency=payment['currency'],
            wallet_address=wallet['address'],
            status=payment['status'],
            created_at=payment['created_at']
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/verify")
async def verify_payment(
    request: PaymentVerifyRequest, 
    background_tasks: BackgroundTasks,
    db=Depends(get_db)
):
    """
    Verify a payment transaction
    
    Checks blockchain for transaction and updates payment status.
    """
    try:
        # Get payment details
        payment_query = """
            SELECT p.*, w.address as wallet_address
            FROM payments p
            JOIN crypto_wallets w ON w.id = p.wallet_id
            WHERE p.id = $1
        """
        payment = await db.fetchrow(payment_query, uuid.UUID(request.payment_id))
        
        if not payment:
            raise HTTPException(status_code=404, detail="Payment not found")
        
        # Verify based on currency
        if payment['currency'] == 'BTC':
            result = payment_service.verify_bitcoin_transaction(
                tx_hash=request.tx_hash,
                expected_address=payment['wallet_address'],
                expected_amount_btc=float(payment['amount'])
            )
        elif payment['currency'] == 'ETH':
            result = payment_service.verify_ethereum_transaction(
                tx_hash=request.tx_hash,
                expected_address=payment['wallet_address'],
                expected_amount_eth=float(payment['amount'])
            )
        else:
            raise HTTPException(status_code=400, detail="Unsupported currency")
        
        # Update payment record
        update_query = """
            UPDATE payments 
            SET transaction_hash = $1,
                status = $2,
                confirmed_at = $3
            WHERE id = $4
        """
        
        confirmed_at = datetime.utcnow() if result.get('verified') else None
        status = 'confirmed' if result.get('verified') else 'pending'
        
        await db.execute(
            update_query,
            request.tx_hash,
            status,
            confirmed_at,
            uuid.UUID(request.payment_id)
        )
        
        # If confirmed, upgrade user plan in background
        if result.get('verified'):
            background_tasks.add_task(
                upgrade_user_plan,
                db,
                str(payment['user_id']),
                payment['plan_id']
            )
        
        return {
            "payment_id": request.payment_id,
            "verified": result.get('verified', False),
            "status": result.get('status'),
            "confirmations": result.get('confirmations', 0),
            "required_confirmations": result.get('required_confirmations', 0),
            "message": payment_service.get_payment_status_message(result),
            "estimated_time": payment_service.estimate_confirmation_time(
                payment['currency'],
                result.get('confirmations', 0)
            ) if not result.get('verified') else 0
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{payment_id}", response_model=PaymentResponse)
async def get_payment_status(payment_id: str, db=Depends(get_db)):
    """Get payment status by ID"""
    try:
        query = """
            SELECT p.*, w.address as wallet_address
            FROM payments p
            JOIN crypto_wallets w ON w.id = p.wallet_id
            WHERE p.id = $1
        """
        payment = await db.fetchrow(query, uuid.UUID(payment_id))
        
        if not payment:
            raise HTTPException(status_code=404, detail="Payment not found")
        
        return PaymentResponse(
            id=str(payment['id']),
            user_id=str(payment['user_id']),
            plan_id=payment['plan_id'],
            amount=float(payment['amount']),
            currency=payment['currency'],
            wallet_address=payment['wallet_address'],
            status=payment['status'],
            tx_hash=payment.get('transaction_hash'),
            created_at=payment['created_at'],
            confirmed_at=payment.get('confirmed_at')
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/webhook/payment")
async def payment_webhook(data: dict, background_tasks: BackgroundTasks, db=Depends(get_db)):
    """
    Webhook endpoint for payment confirmations
    
    Can be called by blockchain monitoring services or internal cron jobs.
    """
    try:
        tx_hash = data.get('tx_hash')
        
        if not tx_hash:
            raise HTTPException(status_code=400, detail="Missing tx_hash")
        
        # Find payment by transaction hash
        query = """
            SELECT p.*, w.address as wallet_address
            FROM payments p
            JOIN crypto_wallets w ON w.id = p.wallet_id
            WHERE p.transaction_hash = $1 AND p.status = 'pending'
        """
        payment = await db.fetchrow(query, tx_hash)
        
        if not payment:
            return {"message": "No pending payment found for this transaction"}
        
        # Verify transaction
        if payment['currency'] == 'BTC':
            result = payment_service.verify_bitcoin_transaction(
                tx_hash=tx_hash,
                expected_address=payment['wallet_address'],
                expected_amount_btc=float(payment['amount'])
            )
        elif payment['currency'] == 'ETH':
            result = payment_service.verify_ethereum_transaction(
                tx_hash=tx_hash,
                expected_address=payment['wallet_address'],
                expected_amount_eth=float(payment['amount'])
            )
        else:
            return {"message": "Unsupported currency"}
        
        # Update if confirmed
        if result.get('verified'):
            update_query = """
                UPDATE payments 
                SET status = 'confirmed', confirmed_at = $1
                WHERE id = $2
            """
            await db.execute(update_query, datetime.utcnow(), payment['id'])
            
            # Upgrade user plan
            background_tasks.add_task(
                upgrade_user_plan,
                db,
                str(payment['user_id']),
                payment['plan_id']
            )
            
            return {"message": "Payment confirmed and user upgraded"}
        
        return {"message": "Payment still pending", "confirmations": result.get('confirmations', 0)}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


async def upgrade_user_plan(db, user_id: str, plan_id: str):
    """Background task to upgrade user plan"""
    try:
        update_query = """
            UPDATE profiles 
            SET plan = $1
            WHERE id = $2
        """
        await db.execute(update_query, plan_id, uuid.UUID(user_id))
        
        # TODO: Send confirmation email
        # TODO: Create notification
        
    except Exception as e:
        print(f"Error upgrading user plan: {e}")
