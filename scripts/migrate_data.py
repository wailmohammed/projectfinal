"""
Data Migration Script
Migrates localStorage data to Supabase database
Run this once to move existing user data
"""

import asyncio
import json
from app.database import get_db
from app.api.enhancements import (
    GoalCreate, AchievementUnlock, DividendPayment,
    TaxHarvestExecute, AlertCreate
)

async def migrate_user_data(user_id: str, local_storage_data: dict):
    """
    Migrate all localStorage data to database for a user
    """
    db = get_db()
    results = {
        "goals": {"migrated": 0, "failed": 0},
        "achievements": {"migrated": 0, "failed": 0},
        "alerts": {"migrated": 0, "failed": 0},
        "total_migrated": 0,
        "total_failed": 0
    }
    
    # Migrate Goals
    if "goals" in local_storage_data:
        print(f"Migrating {len(local_storage_data['goals'])} goals...")
        for goal in local_storage_data['goals']:
            try:
                query = """
                    INSERT INTO financial_goals 
                    (user_id, name, type, target_amount, current_amount, target_date, monthly_contribution)
                    VALUES ($1, $2, $3, $4, $5, $6, $7)
                    RETURNING id
                """
                await db.fetchrow(
                    query,
                    user_id,
                    goal.get('name'),
                    goal.get('type'),
                    goal.get('targetAmount'),
                    goal.get('currentAmount', 0),
                    goal.get('targetDate'),
                    goal.get('monthlyContribution')
                )
                results["goals"]["migrated"] += 1
                results["total_migrated"] += 1
            except Exception as e:
                print(f"Failed to migrate goal '{goal.get('name')}': {e}")
                results["goals"]["failed"] += 1
                results["total_failed"] += 1
    
    # Migrate Achievements
    if "unlockedAchievements" in local_storage_data:
        print(f"Migrating {len(local_storage_data['unlockedAchievements'])} achievements...")
        for achievement_id in local_storage_data['unlockedAchievements']:
            try:
                query = """
                    INSERT INTO user_achievements 
                    (user_id, achievement_id, progress)
                    VALUES ($1, $2, $3)
                    ON CONFLICT (user_id, achievement_id) DO NOTHING
                    RETURNING id
                """
                await db.fetchrow(query, user_id, achievement_id, 100)
                results["achievements"]["migrated"] += 1
                results["total_migrated"] += 1
            except Exception as e:
                print(f"Failed to migrate achievement '{achievement_id}': {e}")
                results["achievements"]["failed"] += 1
                results["total_failed"] += 1
    
    # Migrate Alerts
    if "alerts" in local_storage_data:
        print(f"Migrating {len(local_storage_data['alerts'])} alerts...")
        for alert in local_storage_data['alerts']:
            try:
                query = """
                    INSERT INTO alerts 
                    (user_id, type, symbol, name, condition, threshold, enabled)
                    VALUES ($1, $2, $3, $4, $5, $6, $7)
                    RETURNING id
                """
                await db.fetchrow(
                    query,
                    user_id,
                    alert.get('type'),
                    alert.get('symbol'),
                    alert.get('name'),
                    alert.get('condition'),
                    alert.get('threshold'),
                    alert.get('enabled', True)
                )
                results["alerts"]["migrated"] += 1
                results["total_migrated"] += 1
            except Exception as e:
                print(f"Failed to migrate alert '{alert.get('name')}': {e}")
                results["alerts"]["failed"] += 1
                results["total_failed"] += 1
    
    # Print summary
    print("\n" + "="*50)
    print("MIGRATION SUMMARY")
    print("="*50)
    print(f"Goals: {results['goals']['migrated']} migrated, {results['goals']['failed']} failed")
    print(f"Achievements: {results['achievements']['migrated']} migrated, {results['achievements']['failed']} failed")
    print(f"Alerts: {results['alerts']['migrated']} migrated, {results['alerts']['failed']} failed")
    print(f"\nTotal: {results['total_migrated']} items migrated successfully")
    if results['total_failed'] > 0:
        print(f"⚠️  {results['total_failed']} items failed")
    print("="*50)
    
    return results

async def run_migration():
    """
    Main migration function
    Replace with actual localStorage data
    """
    # Example localStorage data structure
    local_storage_data = {
        "goals": [
            {
                "name": "Emergency Fund",
                "type": "emergency",
                "targetAmount": 10000,
                "currentAmount": 5000,
                "targetDate": "2025-12-31",
                "monthlyContribution": 500
            }
        ],
        "unlockedAchievements": [
            "first_goal",
            "portfolio_started",
            "first_dividend"
        ],
        "alerts": [
            {
                "type": "price",
                "symbol": "AAPL",
                "name": "AAPL Price Alert",
                "condition": "above",
                "threshold": 200,
                "enabled": True
            }
        ]
    }
    
    # Replace with actual user ID
    user_id = "user-uuid-here"
    
    print("Starting data migration...")
    print(f"User ID: {user_id}\n")
    
    results = await migrate_user_data(user_id, local_storage_data)
    
    return results

if __name__ == "__main__":
    asyncio.run(run_migration())
