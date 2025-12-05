"""
Broker integration API routes
Handles syncing data from external broker APIs
"""
from fastapi import APIRouter, HTTPException, Depends
from typing import Dict, Any, List, Optional
from datetime import datetime
from pydantic import BaseModel

from app.services.broker_adapters import get_adapter


router = APIRouter(prefix="/api/brokers", tags=["brokers"])


# Request/Response Models
class TestConnectionRequest(BaseModel):
    provider_id: str
    credentials: Dict[str, Any]


class TestConnectionResponse(BaseModel):
    valid: bool
    error: Optional[str] = None


class SyncResponse(BaseModel):
    success: bool
    holdings_count: int
    transactions_count: int
    last_sync: str
    error: Optional[str] = None


@router.post("/test-connection", response_model=TestConnectionResponse)
async def test_broker_connection(request: TestConnectionRequest):
    """
    Test broker API credentials before saving
    
    Args:
        request: Provider ID and credentials
    
    Returns:
        TestConnectionResponse with validation result
    """
    try:
        adapter = get_adapter(request.provider_id, request.credentials)
        is_valid = await adapter.test_connection()
        
        return TestConnectionResponse(valid=is_valid)
    
    except ValueError as e:
        # Unsupported provider
        return TestConnectionResponse(valid=False, error=str(e))
    
    except Exception as e:
        # Connection or API error
        return TestConnectionResponse(valid=False, error=f"Connection failed: {str(e)}")


@router.post("/sync/{integration_id}", response_model=SyncResponse)
async def sync_broker(integration_id: str):
    """
    Sync holdings and transactions from broker API
    
    This endpoint:
    1. Fetches the integration from storage (localStorage for now)
    2. Creates appropriate adapter
    3. Fetches holdings and transactions
    4. Returns the data (frontend will handle storage)
    
    Args:
        integration_id: ID of the broker integration
    
    Returns:
        SyncResponse with synced data counts
    """
    try:
        # NOTE: In a real implementation, we would:
        # 1. Fetch integration from database using integration_id
        # 2. Verify user has access to this integration
        # 3. Save synced data to database
        #
        # For now, we'll return a mock response since we don't have
        # the integration data server-side. The frontend will need to
        # pass the credentials.
        
        return SyncResponse(
            success=False,
            holdings_count=0,
            transactions_count=0,
            last_sync=datetime.now().isoformat(),
            error="Integration data not available server-side. Use /sync-with-credentials endpoint instead."
        )
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


class SyncWithCredentialsRequest(BaseModel):
    provider_id: str
    credentials: Dict[str, Any]


class SyncWithCredentialsResponse(BaseModel):
    success: bool
    holdings: List[Dict[str, Any]]
    transactions: List[Dict[str, Any]]
    account_info: Dict[str, Any]
    last_sync: str
    error: Optional[str] = None


@router.post("/sync-with-credentials", response_model=SyncWithCredentialsResponse)
async def sync_broker_with_credentials(request: SyncWithCredentialsRequest):
    """
    Sync broker data by providing credentials directly
    
    This is the main sync endpoint that the frontend should use.
    It accepts credentials and returns all synced data.
    
    Args:
        request: Provider ID and API credentials
    
    Returns:
        SyncWithCredentialsResponse with all broker data
    """
    try:
        # Create adapter for the broker
        adapter = get_adapter(request.provider_id, request.credentials)
        
        # Test connection first
        is_connected = await adapter.test_connection()
        if not is_connected:
            return SyncWithCredentialsResponse(
                success=False,
                holdings=[],
                transactions=[],
                account_info={},
                last_sync=datetime.now().isoformat(),
                error="Failed to connect to broker API. Please check your credentials."
            )
        
        # Fetch all data concurrently
        import asyncio
        holdings_task = adapter.get_holdings()
        transactions_task = adapter.get_transactions()
        account_task = adapter.get_account_info()
        
        holdings, transactions, account_info = await asyncio.gather(
            holdings_task,
            transactions_task,
            account_task,
            return_exceptions=True
        )
        
        # Handle any errors from the tasks
        if isinstance(holdings, Exception):
            holdings = []
        if isinstance(transactions, Exception):
            transactions = []
        if isinstance(account_info, Exception):
            account_info = {}
        
        return SyncWithCredentialsResponse(
            success=True,
            holdings=holdings,
            transactions=transactions,
            account_info=account_info,
            last_sync=datetime.now().isoformat()
        )
    
    except ValueError as e:
        # Unsupported provider
        return SyncWithCredentialsResponse(
            success=False,
            holdings=[],
            transactions=[],
            account_info={},
            last_sync=datetime.now().isoformat(),
            error=str(e)
        )
    
    except Exception as e:
        # Other errors
        return SyncWithCredentialsResponse(
            success=False,
            holdings=[],
            transactions=[],
            account_info={},
            last_sync=datetime.now().isoformat(),
            error=f"Sync failed: {str(e)}"
        )


@router.get("/{integration_id}/holdings")
async def get_broker_holdings(integration_id: str):
    """
    Get current holdings from broker API without saving
    
    Args:
        integration_id: ID of the broker integration
    
    Returns:
        List of holdings
    """
    # Similar to sync but only returns holdings
    # Not implemented yet - use sync-with-credentials instead
    raise HTTPException(status_code=501, detail="Use /sync-with-credentials endpoint instead")


@router.post("/connect", response_model=Dict[str, Any])
async def connect_broker(request: TestConnectionRequest):
    """
    Connect a broker: Test credentials, encrypt them, and return secure payload for storage
    
    Args:
        request: Provider ID and credentials
    
    Returns:
        Dictionary with encrypted credentials and status
    """
    try:
        # 1. Test connection
        adapter = get_adapter(request.provider_id, request.credentials)
        is_valid = await adapter.test_connection()
        
        if not is_valid:
            raise HTTPException(status_code=400, detail="Invalid credentials or connection failed")
            
        # 2. Encrypt credentials
        from app.services.broker_adapters import encrypt_credentials
        encrypted_creds = encrypt_credentials(request.credentials)
        
        # 3. Return success with encrypted data
        # In a real app, we might save to DB here directly.
        # For now, we return it so frontend can pass it to the save endpoint or store it.
        return {
            "success": True,
            "provider_id": request.provider_id,
            "encrypted_credentials": encrypted_creds,
            "status": "Connected",
            "last_sync": datetime.now().isoformat()
        }
        
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/sync-secure", response_model=SyncWithCredentialsResponse)
async def sync_broker_secure(
    provider_id: str, 
    encrypted_credentials: str
):
    """
    Sync using encrypted credentials (server-side decryption)
    
    Args:
        provider_id: Broker provider ID
        encrypted_credentials: Encrypted credentials string
    
    Returns:
        SyncWithCredentialsResponse
    """
    try:
        # 1. Decrypt credentials
        from app.services.broker_adapters import decrypt_credentials
        credentials = decrypt_credentials(encrypted_credentials)
        
        # 2. Create adapter
        adapter = get_adapter(provider_id, credentials)
        
        # 3. Sync data
        # Fetch all data concurrently
        import asyncio
        holdings_task = adapter.get_holdings()
        transactions_task = adapter.get_transactions()
        account_task = adapter.get_account_info()
        
        holdings, transactions, account_info = await asyncio.gather(
            holdings_task,
            transactions_task,
            account_task,
            return_exceptions=True
        )
        
        # Handle errors
        if isinstance(holdings, Exception): holdings = []
        if isinstance(transactions, Exception): transactions = []
        if isinstance(account_info, Exception): account_info = {}
        
        return SyncWithCredentialsResponse(
            success=True,
            holdings=holdings,
            transactions=transactions,
            account_info=account_info,
            last_sync=datetime.now().isoformat()
        )
        
    except Exception as e:
        return SyncWithCredentialsResponse(
            success=False,
            holdings=[],
            transactions=[],
            account_info={},
            last_sync=datetime.now().isoformat(),
            error=f"Secure sync failed: {str(e)}"
        )

