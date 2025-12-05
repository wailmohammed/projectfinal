"""
OAuth Provider Service

Handles OAuth 2.0 authentication flow for broker integrations.
Supports Trading 212, Binance, and other providers.
"""

import os
import secrets
import hashlib
import base64
from typing import Dict, Optional
from datetime import datetime, timedelta
from urllib.parse import urlencode

class OAuthProvider:
    """Base OAuth provider configuration"""
    
    def __init__(self, provider_id: str, client_id: str, client_secret: str, 
                 authorize_url: str, token_url: str, scopes: list):
        self.provider_id = provider_id
        self.client_id = client_id
        self.client_secret = client_secret
        self.authorize_url = authorize_url
        self.token_url = token_url
        self.scopes = scopes
    
    def generate_auth_url(self, redirect_uri: str, state: str) -> str:
        """Generate OAuth authorization URL"""
        params = {
            'client_id': self.client_id,
            'redirect_uri': redirect_uri,
            'response_type': 'code',
            'scope': ' '.join(self.scopes),
            'state': state
        }
        return f"{self.authorize_url}?{urlencode(params)}"
    
    def get_token_request_data(self, code: str, redirect_uri: str) -> Dict:
        """Get data for token exchange request"""
        return {
            'grant_type': 'authorization_code',
            'code': code,
            'redirect_uri': redirect_uri,
            'client_id': self.client_id,
            'client_secret': self.client_secret
        }
    
    def get_refresh_request_data(self, refresh_token: str) -> Dict:
        """Get data for token refresh request"""
        return {
            'grant_type': 'refresh_token',
            'refresh_token': refresh_token,
            'client_id': self.client_id,
            'client_secret': self.client_secret
        }


class OAuthProviderRegistry:
    """Registry of OAuth providers"""
    
    def __init__(self):
        self.providers: Dict[str, OAuthProvider] = {}
        self._initialize_providers()
    
    def _initialize_providers(self):
        """Initialize OAuth providers from environment variables"""
        
        # Trading 212
        trading212_client_id = os.getenv('TRADING212_CLIENT_ID')
        trading212_client_secret = os.getenv('TRADING212_CLIENT_SECRET')
        
        if trading212_client_id and trading212_client_secret:
            self.providers['trading212'] = OAuthProvider(
                provider_id='trading212',
                client_id=trading212_client_id,
                client_secret=trading212_client_secret,
                authorize_url='https://live.trading212.com/oauth/authorize',
                token_url='https://live.trading212.com/oauth/token',
                scopes=['read', 'trade']
            )
        
        # Binance
        binance_client_id = os.getenv('BINANCE_CLIENT_ID')
        binance_client_secret = os.getenv('BINANCE_CLIENT_SECRET')
        
        if binance_client_id and binance_client_secret:
            self.providers['binance'] = OAuthProvider(
                provider_id='binance',
                client_id=binance_client_id,
                client_secret=binance_client_secret,
                authorize_url='https://accounts.binance.com/oauth/authorize',
                token_url='https://api.binance.com/oauth/token',
                scopes=['read', 'trade']
            )
        
        # Coinbase
        coinbase_client_id = os.getenv('COINBASE_CLIENT_ID')
        coinbase_client_secret = os.getenv('COINBASE_CLIENT_SECRET')
        
        if coinbase_client_id and coinbase_client_secret:
            self.providers['coinbase'] = OAuthProvider(
                provider_id='coinbase',
                client_id=coinbase_client_id,
                client_secret=coinbase_client_secret,
                authorize_url='https://www.coinbase.com/oauth/authorize',
                token_url='https://api.coinbase.com/oauth/token',
                scopes=['wallet:accounts:read', 'wallet:transactions:read']
            )
    
    def get_provider(self, provider_id: str) -> Optional[OAuthProvider]:
        """Get OAuth provider by ID"""
        return self.providers.get(provider_id)
    
    def list_providers(self) -> list:
        """List all configured providers"""
        return [
            {
                'id': provider.provider_id,
                'name': provider.provider_id.title(),
                'configured': True
            }
            for provider in self.providers.values()
        ]


class OAuthStateManager:
    """Manages OAuth state tokens for CSRF protection"""
    
    def __init__(self):
        self._states: Dict[str, Dict] = {}
    
    def generate_state(self, user_id: str, provider_id: str) -> str:
        """Generate a secure state token"""
        state = secrets.token_urlsafe(32)
        
        self._states[state] = {
            'user_id': user_id,
            'provider_id': provider_id,
            'created_at': datetime.utcnow(),
            'expires_at': datetime.utcnow() + timedelta(minutes=10)
        }
        
        return state
    
    def validate_state(self, state: str) -> Optional[Dict]:
        """Validate state token and return associated data"""
        state_data = self._states.get(state)
        
        if not state_data:
            return None
        
        # Check expiration
        if datetime.utcnow() > state_data['expires_at']:
            del self._states[state]
            return None
        
        # Remove used state
        del self._states[state]
        
        return state_data
    
    def cleanup_expired(self):
        """Remove expired state tokens"""
        now = datetime.utcnow()
        expired = [
            state for state, data in self._states.items()
            if now > data['expires_at']
        ]
        for state in expired:
            del self._states[state]


class TokenEncryption:
    """Simple token encryption/decryption"""
    
    def __init__(self):
        self.key = os.getenv('TOKEN_ENCRYPTION_KEY', 'default-key-change-in-production')
    
    def encrypt(self, token: str) -> str:
        """Encrypt token (simplified - use proper encryption in production)"""
        # In production, use cryptography.fernet or similar
        # This is a placeholder implementation
        return base64.b64encode(token.encode()).decode()
    
    def decrypt(self, encrypted_token: str) -> str:
        """Decrypt token"""
        # In production, use cryptography.fernet or similar
        return base64.b64decode(encrypted_token.encode()).decode()


# Singleton instances
oauth_registry = OAuthProviderRegistry()
state_manager = OAuthStateManager()
token_encryption = TokenEncryption()
