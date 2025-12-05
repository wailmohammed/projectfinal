"""
OAuth Routes

Handles OAuth 2.0 authorization flow for broker integrations.
"""

from fastapi import APIRouter, HTTPException, Depends, Query
from fastapi.responses import RedirectResponse
from pydantic import BaseModel
from typing import Optional
import requests
import uuid
from datetime import datetime, timedelta

from app.services.oauth_providers import oauth_registry, state_manager, token_encryption
from app.database import get_db

router = APIRouter(prefix="/api/oauth", tags=["oauth"])


class OAuthCallbackRequest(BaseModel):
    code: str
    state: str


@router.get("/providers")
async def list_oauth_providers():
    """List all configured OAuth providers"""
    return {
        "providers": oauth_registry.list_providers()
    }


@router.get("/{provider}/authorize")
async def oauth_authorize(
    provider: str,
    user_id: str = Query(...),
    redirect_uri: str = Query(...)
):
    """
    Initiate OAuth authorization flow
    
    Redirects user to provider's authorization page.
    """
    try:
        # Get provider configuration
        oauth_provider = oauth_registry.get_provider(provider)
        
        if not oauth_provider:
            raise HTTPException(
                status_code=404, 
                detail=f"OAuth provider '{provider}' not configured"
            )
        
        # Generate state token for CSRF protection
        state = state_manager.generate_state(user_id, provider)
        
        # Generate authorization URL
        auth_url = oauth_provider.generate_auth_url(redirect_uri, state)
        
        # Redirect to provider
        return RedirectResponse(url=auth_url)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{provider}/callback")
async def oauth_callback(
    provider: str,
    code: str = Query(...),
    state: str = Query(...),
    db=Depends(get_db)
):
    """
    Handle OAuth callback from provider
    
    Exchanges authorization code for access token.
    """
    try:
        # Validate state token
        state_data = state_manager.validate_state(state)
        
        if not state_data:
            raise HTTPException(
                status_code=400,
                detail="Invalid or expired state token"
            )
        
        # Verify provider matches
        if state_data['provider_id'] != provider:
            raise HTTPException(
                status_code=400,
                detail="Provider mismatch"
            )
        
        # Get provider configuration
        oauth_provider = oauth_registry.get_provider(provider)
        
        if not oauth_provider:
            raise HTTPException(
                status_code=404,
                detail=f"OAuth provider '{provider}' not configured"
            )
        
        # Exchange code for token
        token_data = oauth_provider.get_token_request_data(
            code=code,
            redirect_uri=f"{os.getenv('FRONTEND_URL', 'http://localhost:3000')}/oauth/callback"
        )
        
        response = requests.post(
            oauth_provider.token_url,
            data=token_data,
            headers={'Accept': 'application/json'}
        )
        
        if response.status_code != 200:
            raise HTTPException(
                status_code=400,
                detail=f"Token exchange failed: {response.text}"
            )
        
        token_response = response.json()
        
        # Extract tokens
        access_token = token_response.get('access_token')
        refresh_token = token_response.get('refresh_token')
        expires_in = token_response.get('expires_in', 3600)
        
        if not access_token:
            raise HTTPException(
                status_code=400,
                detail="No access token received"
            )
        
        # Encrypt tokens
        encrypted_access = token_encryption.encrypt(access_token)
        encrypted_refresh = token_encryption.encrypt(refresh_token) if refresh_token else None
        
        # Store in database
        user_id = uuid.UUID(state_data['user_id'])
        expires_at = datetime.utcnow() + timedelta(seconds=expires_in)
        
        # Check if token already exists
        check_query = """
            SELECT id FROM oauth_tokens
            WHERE user_id = $1 AND provider_id = $2
        """
        existing = await db.fetchrow(check_query, user_id, provider)
        
        if existing:
            # Update existing token
            update_query = """
                UPDATE oauth_tokens
                SET access_token = $1,
                    refresh_token = $2,
                    expires_at = $3,
                    updated_at = $4
                WHERE user_id = $5 AND provider_id = $6
            """
            await db.execute(
                update_query,
                encrypted_access,
                encrypted_refresh,
                expires_at,
                datetime.utcnow(),
                user_id,
                provider
            )
        else:
            # Insert new token
            insert_query = """
                INSERT INTO oauth_tokens (
                    user_id, provider_id, access_token, 
                    refresh_token, expires_at
                )
                VALUES ($1, $2, $3, $4, $5)
            """
            await db.execute(
                insert_query,
                user_id,
                provider,
                encrypted_access,
                encrypted_refresh,
                expires_at
            )
        
        # Redirect back to frontend with success
        frontend_url = os.getenv('FRONTEND_URL', 'http://localhost:3000')
        return RedirectResponse(
            url=f"{frontend_url}/settings?oauth_success={provider}"
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{provider}/refresh")
async def refresh_oauth_token(
    provider: str,
    user_id: str,
    db=Depends(get_db)
):
    """
    Refresh OAuth access token
    
    Uses refresh token to get new access token.
    """
    try:
        # Get provider configuration
        oauth_provider = oauth_registry.get_provider(provider)
        
        if not oauth_provider:
            raise HTTPException(
                status_code=404,
                detail=f"OAuth provider '{provider}' not configured"
            )
        
        # Get stored refresh token
        query = """
            SELECT refresh_token FROM oauth_tokens
            WHERE user_id = $1 AND provider_id = $2
        """
        result = await db.fetchrow(query, uuid.UUID(user_id), provider)
        
        if not result or not result['refresh_token']:
            raise HTTPException(
                status_code=404,
                detail="No refresh token found"
            )
        
        # Decrypt refresh token
        refresh_token = token_encryption.decrypt(result['refresh_token'])
        
        # Request new access token
        refresh_data = oauth_provider.get_refresh_request_data(refresh_token)
        
        response = requests.post(
            oauth_provider.token_url,
            data=refresh_data,
            headers={'Accept': 'application/json'}
        )
        
        if response.status_code != 200:
            raise HTTPException(
                status_code=400,
                detail=f"Token refresh failed: {response.text}"
            )
        
        token_response = response.json()
        
        # Extract new tokens
        access_token = token_response.get('access_token')
        new_refresh_token = token_response.get('refresh_token', refresh_token)
        expires_in = token_response.get('expires_in', 3600)
        
        # Encrypt tokens
        encrypted_access = token_encryption.encrypt(access_token)
        encrypted_refresh = token_encryption.encrypt(new_refresh_token)
        
        # Update in database
        expires_at = datetime.utcnow() + timedelta(seconds=expires_in)
        
        update_query = """
            UPDATE oauth_tokens
            SET access_token = $1,
                refresh_token = $2,
                expires_at = $3,
                updated_at = $4
            WHERE user_id = $5 AND provider_id = $6
        """
        await db.execute(
            update_query,
            encrypted_access,
            encrypted_refresh,
            expires_at,
            datetime.utcnow(),
            uuid.UUID(user_id),
            provider
        )
        
        return {
            "success": True,
            "expires_at": expires_at.isoformat()
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{provider}/disconnect")
async def disconnect_oauth(
    provider: str,
    user_id: str,
    db=Depends(get_db)
):
    """Disconnect OAuth provider"""
    try:
        query = """
            DELETE FROM oauth_tokens
            WHERE user_id = $1 AND provider_id = $2
        """
        await db.execute(query, uuid.UUID(user_id), provider)
        
        return {"success": True, "message": f"Disconnected from {provider}"}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Import os for environment variables
import os
