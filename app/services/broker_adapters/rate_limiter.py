"""
Rate limiting and caching utilities for broker API calls
"""
import time
from typing import Dict, Any, Optional, Callable
from functools import wraps
import hashlib
import json


class RateLimiter:
    """
    Simple rate limiter to prevent API abuse
    Tracks requests per broker and enforces limits
    """
    
    def __init__(self):
        self._requests: Dict[str, list] = {}
        self._limits = {
            'trading212': {'requests': 60, 'window': 60},  # 60 req/min
            'binance': {'requests': 1200, 'window': 60},   # 1200 req/min
            'coinbase': {'requests': 10, 'window': 1},     # 10 req/sec
            'kraken': {'requests': 15, 'window': 1},       # 15 req/sec (tier 2)
            'ibkr': {'requests': 50, 'window': 1},         # 50 req/sec (estimated)
            'robinhood': {'requests': 100, 'window': 60},  # 100 req/min (estimated)
        }
    
    def check_rate_limit(self, provider_id: str) -> bool:
        """
        Check if request is within rate limit
        
        Args:
            provider_id: Broker provider ID
        
        Returns:
            True if request allowed, False if rate limited
        """
        provider_id = provider_id.lower()
        
        if provider_id not in self._limits:
            return True  # No limit defined, allow
        
        limit_config = self._limits[provider_id]
        max_requests = limit_config['requests']
        window = limit_config['window']
        
        current_time = time.time()
        
        # Initialize if first request
        if provider_id not in self._requests:
            self._requests[provider_id] = []
        
        # Remove old requests outside the window
        self._requests[provider_id] = [
            req_time for req_time in self._requests[provider_id]
            if current_time - req_time < window
        ]
        
        # Check if limit exceeded
        if len(self._requests[provider_id]) >= max_requests:
            return False
        
        # Add current request
        self._requests[provider_id].append(current_time)
        return True
    
    def wait_if_needed(self, provider_id: str) -> None:
        """
        Wait if rate limit would be exceeded
        
        Args:
            provider_id: Broker provider ID
        """
        while not self.check_rate_limit(provider_id):
            time.sleep(0.1)  # Wait 100ms and check again


class SimpleCache:
    """
    Simple in-memory cache for API responses
    Reduces API calls and improves performance
    """
    
    def __init__(self, default_ttl: int = 300):
        """
        Initialize cache
        
        Args:
            default_ttl: Default time-to-live in seconds (5 minutes)
        """
        self._cache: Dict[str, Dict[str, Any]] = {}
        self._default_ttl = default_ttl
    
    def _generate_key(self, provider_id: str, method: str, params: Dict[str, Any]) -> str:
        """
        Generate cache key from provider, method, and params
        
        Args:
            provider_id: Broker provider ID
            method: API method name
            params: Request parameters
        
        Returns:
            Cache key string
        """
        # Create deterministic key from inputs
        key_data = f"{provider_id}:{method}:{json.dumps(params, sort_keys=True)}"
        return hashlib.md5(key_data.encode()).hexdigest()
    
    def get(self, provider_id: str, method: str, params: Dict[str, Any] = None) -> Optional[Any]:
        """
        Get cached value if exists and not expired
        
        Args:
            provider_id: Broker provider ID
            method: API method name
            params: Request parameters
        
        Returns:
            Cached value or None if not found/expired
        """
        if params is None:
            params = {}
        
        key = self._generate_key(provider_id, method, params)
        
        if key not in self._cache:
            return None
        
        cached_item = self._cache[key]
        
        # Check if expired
        if time.time() > cached_item['expires_at']:
            del self._cache[key]
            return None
        
        return cached_item['value']
    
    def set(self, provider_id: str, method: str, value: Any, params: Dict[str, Any] = None, ttl: int = None) -> None:
        """
        Store value in cache
        
        Args:
            provider_id: Broker provider ID
            method: API method name
            value: Value to cache
            params: Request parameters
            ttl: Time-to-live in seconds (uses default if None)
        """
        if params is None:
            params = {}
        
        if ttl is None:
            ttl = self._default_ttl
        
        key = self._generate_key(provider_id, method, params)
        
        self._cache[key] = {
            'value': value,
            'expires_at': time.time() + ttl
        }
    
    def clear(self, provider_id: str = None) -> None:
        """
        Clear cache for specific provider or all
        
        Args:
            provider_id: Optional provider ID to clear (clears all if None)
        """
        if provider_id is None:
            self._cache.clear()
        else:
            # Remove all keys for this provider
            keys_to_remove = [
                key for key in self._cache.keys()
                if key.startswith(provider_id)
            ]
            for key in keys_to_remove:
                del self._cache[key]


# Global instances
rate_limiter = RateLimiter()
cache = SimpleCache(default_ttl=300)  # 5 minute default


def rate_limited(provider_id_param: str = 'provider_id'):
    """
    Decorator to enforce rate limiting on adapter methods
    
    Args:
        provider_id_param: Name of the parameter containing provider_id
    
    Usage:
        @rate_limited()
        async def get_holdings(self):
            ...
    """
    def decorator(func: Callable) -> Callable:
        @wraps(func)
        async def wrapper(self, *args, **kwargs):
            # Get provider_id from self
            provider_id = getattr(self, 'provider_id', None)
            
            if provider_id:
                rate_limiter.wait_if_needed(provider_id)
            
            return await func(self, *args, **kwargs)
        
        return wrapper
    return decorator


def cached(method_name: str, ttl: int = 300):
    """
    Decorator to cache adapter method results
    
    Args:
        method_name: Name of the method (for cache key)
        ttl: Time-to-live in seconds
    
    Usage:
        @cached('get_holdings', ttl=60)
        async def get_holdings(self):
            ...
    """
    def decorator(func: Callable) -> Callable:
        @wraps(func)
        async def wrapper(self, *args, **kwargs):
            provider_id = getattr(self, 'provider_id', 'unknown')
            
            # Try to get from cache
            cached_value = cache.get(provider_id, method_name, kwargs)
            if cached_value is not None:
                return cached_value
            
            # Call actual method
            result = await func(self, *args, **kwargs)
            
            # Store in cache
            cache.set(provider_id, method_name, result, kwargs, ttl)
            
            return result
        
        return wrapper
    return decorator
