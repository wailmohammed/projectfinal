"""
Database connection utilities for FastAPI

Provides async database connection using asyncpg.
"""

import os
import asyncpg
from contextlib import asynccontextmanager

# Database connection pool
_pool = None


async def init_db():
    """Initialize database connection pool"""
    global _pool
    
    database_url = os.getenv('DATABASE_URL')
    
    if not database_url:
        print("Warning: DATABASE_URL not set. Database features will be disabled.")
        return
    
    try:
        _pool = await asyncpg.create_pool(
            database_url,
            min_size=2,
            max_size=10,
            command_timeout=60
        )
        print("Database connection pool created")
    except Exception as e:
        print(f"Failed to create database pool: {e}")


async def close_db():
    """Close database connection pool"""
    global _pool
    if _pool:
        await _pool.close()
        print("Database connection pool closed")


async def get_db():
    """
    Dependency for getting database connection
    
    Usage in FastAPI:
        @app.get("/example")
        async def example(db=Depends(get_db)):
            result = await db.fetchrow("SELECT * FROM table")
    """
    if not _pool:
        raise Exception("Database pool not initialized")
    
    async with _pool.acquire() as connection:
        yield connection
