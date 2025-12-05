"""
Database Connection Test

Tests the database connection using the DATABASE_URL from .env
"""

import os
import asyncio
import asyncpg
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

async def test_database_connection():
    """Test database connection"""
    
    database_url = os.getenv('DATABASE_URL')
    
    if not database_url:
        print("❌ ERROR: DATABASE_URL not found in .env file")
        print("\nPlease add DATABASE_URL to your .env file:")
        print("DATABASE_URL=postgresql://user:password@host:port/database")
        return False
    
    print("🔍 Testing database connection...")
    print(f"Database URL: {database_url[:30]}...")
    
    try:
        # Try to connect
        conn = await asyncpg.connect(database_url)
        print("✅ Database connection successful!")
        
        # Test a simple query
        version = await conn.fetchval('SELECT version()')
        print(f"✅ PostgreSQL version: {version.split(',')[0]}")
        
        # Check if profiles table exists
        table_check = await conn.fetchval("""
            SELECT EXISTS (
                SELECT FROM information_schema.tables 
                WHERE table_name = 'profiles'
            )
        """)
        
        if table_check:
            print("✅ 'profiles' table found")
            
            # Count users
            user_count = await conn.fetchval("SELECT COUNT(*) FROM profiles")
            print(f"✅ Total users in database: {user_count}")
        else:
            print("⚠️  'profiles' table not found - run supabase_schema.sql first")
        
        await conn.close()
        return True
        
    except asyncpg.InvalidPasswordError:
        print("❌ ERROR: Invalid database password")
        return False
    except asyncpg.InvalidCatalogNameError:
        print("❌ ERROR: Database does not exist")
        return False
    except asyncpg.CannotConnectNowError:
        print("❌ ERROR: Cannot connect to database server")
        return False
    except Exception as e:
        print(f"❌ ERROR: {type(e).__name__}: {e}")
        return False


async def test_supabase_config():
    """Test Supabase configuration from .env.local"""
    
    # Try to load from .env.local
    load_dotenv('.env.local')
    
    supabase_url = os.getenv('VITE_SUPABASE_URL')
    supabase_key = os.getenv('VITE_SUPABASE_ANON_KEY')
    
    print("\n🔍 Checking Supabase configuration...")
    
    if supabase_url:
        print(f"✅ VITE_SUPABASE_URL: {supabase_url[:30]}...")
    else:
        print("❌ VITE_SUPABASE_URL not found in .env.local")
    
    if supabase_key:
        print(f"✅ VITE_SUPABASE_ANON_KEY: {supabase_key[:20]}...")
    else:
        print("❌ VITE_SUPABASE_ANON_KEY not found in .env.local")
    
    return bool(supabase_url and supabase_key)


async def main():
    """Main test function"""
    print("=" * 60)
    print("WealthOS Database Connection Test")
    print("=" * 60)
    
    # Test backend database connection
    db_ok = await test_database_connection()
    
    # Test frontend Supabase config
    supabase_ok = await test_supabase_config()
    
    print("\n" + "=" * 60)
    print("Test Summary")
    print("=" * 60)
    print(f"Backend Database (DATABASE_URL): {'✅ OK' if db_ok else '❌ FAILED'}")
    print(f"Frontend Supabase Config: {'✅ OK' if supabase_ok else '❌ FAILED'}")
    print("=" * 60)
    
    if db_ok and supabase_ok:
        print("\n🎉 All connections configured correctly!")
    else:
        print("\n⚠️  Some configurations need attention")


if __name__ == "__main__":
    asyncio.run(main())
