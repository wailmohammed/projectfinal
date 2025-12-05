import redis
import json
import os
from typing import Any, Optional, Callable
from datetime import timedelta
import functools

class CacheService:
    def __init__(self):
        self.redis_url = os.getenv("REDIS_URL", "redis://localhost:6379")
        self.use_redis = False
        self.client = None
        self._memory_cache = {}
        
        try:
            self.client = redis.from_url(self.redis_url, decode_responses=True)
            self.client.ping()
            self.use_redis = True
            print("✅ Redis connected")
        except Exception as e:
            print(f"⚠️ Redis unavailable ({e}), using in-memory fallback")
            self.use_redis = False

    def get(self, key: str) -> Optional[Any]:
        try:
            if self.use_redis:
                data = self.client.get(key)
                return json.loads(data) if data else None
            else:
                return self._memory_cache.get(key)
        except Exception:
            return None

    def set(self, key: str, value: Any, ttl_seconds: int = 300):
        try:
            json_val = json.dumps(value)
            if self.use_redis:
                self.client.setex(key, timedelta(seconds=ttl_seconds), json_val)
            else:
                self._memory_cache[key] = json_val  # Simple dict, no TTL enforcement for fallback
        except Exception as e:
            print(f"Cache set error: {e}")

    def health(self) -> dict:
        return {
            "status": "healthy",
            "mode": "redis" if self.use_redis else "memory_fallback",
            "redis_url": self.redis_url if self.use_redis else None
        }

    def __call__(self, ttl: int = 300):
        def decorator(func: Callable):
            @functools.wraps(func)
            def wrapper(*args, **kwargs):
                # Generate key based on function name and arguments
                # Assumes args[0] is not 'self' or 'cls' for static methods, or handles it if it is string
                # For static methods in DataProvider, args[0] might be the ticker if called directly, 
                # but since they are static methods on a class, we need to be careful.
                # The user usage is @staticmethod then @cache.
                
                # Simple key generation: func_name:arg1:arg2...
                key_parts = [func.__name__]
                key_parts.extend([str(a) for a in args])
                key_parts.extend([f"{k}={v}" for k, v in kwargs.items()])
                cache_key = ":".join(key_parts)
                
                cached_val = self.get(cache_key)
                if cached_val:
                    return cached_val
                
                result = func(*args, **kwargs)
                
                # Only cache if result is valid (not error)
                if result and isinstance(result, dict) and "error" not in result:
                    self.set(cache_key, result, ttl_seconds=ttl)
                
                return result
            return wrapper
        return decorator

cache = CacheService()
