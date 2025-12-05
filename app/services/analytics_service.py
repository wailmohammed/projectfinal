"""
Analytics Service

Provides data aggregation and calculations for admin analytics dashboard.
"""

from datetime import datetime, timedelta
from typing import Dict, List, Optional
import uuid

class AnalyticsService:
    """Service for analytics calculations and data aggregation"""
    
    async def get_revenue_metrics(self, db, days: int = 30) -> Dict:
        """
        Get revenue metrics for the specified period
        
        Args:
            db: Database connection
            days: Number of days to analyze
            
        Returns:
            Dict with revenue data
        """
        try:
            start_date = datetime.utcnow() - timedelta(days=days)
            
            # Get total revenue from confirmed payments
            revenue_query = """
                SELECT 
                    DATE(confirmed_at) as date,
                    SUM(amount) as daily_revenue,
                    COUNT(*) as payment_count
                FROM payments
                WHERE status = 'confirmed' 
                AND confirmed_at >= $1
                GROUP BY DATE(confirmed_at)
                ORDER BY date ASC
            """
            
            daily_data = await db.fetch(revenue_query, start_date)
            
            # Calculate totals
            total_revenue = sum(row['daily_revenue'] for row in daily_data)
            total_payments = sum(row['payment_count'] for row in daily_data)
            
            # Calculate average
            avg_revenue_per_day = total_revenue / days if days > 0 else 0
            
            # Get current month revenue
            current_month_start = datetime.utcnow().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
            
            current_month_query = """
                SELECT SUM(amount) as revenue
                FROM payments
                WHERE status = 'confirmed'
                AND confirmed_at >= $1
            """
            
            current_month_result = await db.fetchrow(current_month_query, current_month_start)
            current_month_revenue = float(current_month_result['revenue'] or 0)
            
            # Get previous month for comparison
            prev_month_start = (current_month_start - timedelta(days=1)).replace(day=1)
            
            prev_month_query = """
                SELECT SUM(amount) as revenue
                FROM payments
                WHERE status = 'confirmed'
                AND confirmed_at >= $1
                AND confirmed_at < $2
            """
            
            prev_month_result = await db.fetchrow(prev_month_query, prev_month_start, current_month_start)
            prev_month_revenue = float(prev_month_result['revenue'] or 0)
            
            # Calculate growth
            revenue_growth = 0
            if prev_month_revenue > 0:
                revenue_growth = ((current_month_revenue - prev_month_revenue) / prev_month_revenue) * 100
            
            return {
                "total_revenue": float(total_revenue),
                "total_payments": total_payments,
                "avg_revenue_per_day": float(avg_revenue_per_day),
                "current_month_revenue": current_month_revenue,
                "prev_month_revenue": prev_month_revenue,
                "revenue_growth_percent": round(revenue_growth, 2),
                "daily_data": [
                    {
                        "date": row['date'].isoformat(),
                        "revenue": float(row['daily_revenue']),
                        "payments": row['payment_count']
                    }
                    for row in daily_data
                ]
            }
            
        except Exception as e:
            print(f"Error getting revenue metrics: {e}")
            return {
                "total_revenue": 0,
                "total_payments": 0,
                "avg_revenue_per_day": 0,
                "current_month_revenue": 0,
                "prev_month_revenue": 0,
                "revenue_growth_percent": 0,
                "daily_data": []
            }
    
    async def get_user_growth_metrics(self, db, days: int = 30) -> Dict:
        """
        Get user growth metrics
        
        Args:
            db: Database connection
            days: Number of days to analyze
            
        Returns:
            Dict with user growth data
        """
        try:
            start_date = datetime.utcnow() - timedelta(days=days)
            
            # Get daily signups
            signup_query = """
                SELECT 
                    DATE(created_at) as date,
                    COUNT(*) as signups
                FROM profiles
                WHERE created_at >= $1
                GROUP BY DATE(created_at)
                ORDER BY date ASC
            """
            
            daily_signups = await db.fetch(signup_query, start_date)
            
            # Get total users
            total_users_query = "SELECT COUNT(*) as total FROM profiles"
            total_result = await db.fetchrow(total_users_query)
            total_users = total_result['total']
            
            # Get active users (logged in last 30 days)
            # Note: This requires a last_login column which we'll add
            active_users_query = """
                SELECT COUNT(*) as active
                FROM profiles
                WHERE updated_at >= $1
            """
            active_result = await db.fetchrow(active_users_query, datetime.utcnow() - timedelta(days=30))
            active_users = active_result['active']
            
            # Get users by plan
            plan_distribution_query = """
                SELECT plan, COUNT(*) as count
                FROM profiles
                GROUP BY plan
            """
            plan_data = await db.fetch(plan_distribution_query)
            
            # Calculate growth
            prev_period_start = start_date - timedelta(days=days)
            
            prev_period_query = """
                SELECT COUNT(*) as count
                FROM profiles
                WHERE created_at >= $1 AND created_at < $2
            """
            prev_result = await db.fetchrow(prev_period_query, prev_period_start, start_date)
            prev_period_signups = prev_result['count']
            
            current_period_signups = sum(row['signups'] for row in daily_signups)
            
            growth_percent = 0
            if prev_period_signups > 0:
                growth_percent = ((current_period_signups - prev_period_signups) / prev_period_signups) * 100
            
            return {
                "total_users": total_users,
                "active_users": active_users,
                "new_users_period": current_period_signups,
                "growth_percent": round(growth_percent, 2),
                "daily_signups": [
                    {
                        "date": row['date'].isoformat(),
                        "signups": row['signups']
                    }
                    for row in daily_signups
                ],
                "plan_distribution": [
                    {
                        "plan": row['plan'],
                        "count": row['count'],
                        "percentage": round((row['count'] / total_users * 100), 2) if total_users > 0 else 0
                    }
                    for row in plan_data
                ]
            }
            
        except Exception as e:
            print(f"Error getting user growth metrics: {e}")
            return {
                "total_users": 0,
                "active_users": 0,
                "new_users_period": 0,
                "growth_percent": 0,
                "daily_signups": [],
                "plan_distribution": []
            }
    
    async def get_conversion_metrics(self, db) -> Dict:
        """
        Get subscription conversion metrics
        
        Args:
            db: Database connection
            
        Returns:
            Dict with conversion data
        """
        try:
            # Get total users
            total_users_query = "SELECT COUNT(*) as total FROM profiles"
            total_result = await db.fetchrow(total_users_query)
            total_users = total_result['total']
            
            # Get paying users (Pro or Ultimate)
            paying_users_query = """
                SELECT COUNT(*) as count
                FROM profiles
                WHERE plan IN ('Pro', 'Ultimate')
            """
            paying_result = await db.fetchrow(paying_users_query)
            paying_users = paying_result['count']
            
            # Calculate conversion rate
            conversion_rate = (paying_users / total_users * 100) if total_users > 0 else 0
            
            # Get conversion funnel
            # Step 1: Total signups
            # Step 2: Users who created a portfolio
            # Step 3: Users who connected a broker
            # Step 4: Users who upgraded
            
            portfolios_query = """
                SELECT COUNT(DISTINCT user_id) as count
                FROM portfolios
            """
            portfolios_result = await db.fetchrow(portfolios_query)
            users_with_portfolios = portfolios_result['count']
            
            brokers_query = """
                SELECT COUNT(DISTINCT user_id) as count
                FROM broker_integrations
            """
            brokers_result = await db.fetchrow(brokers_query)
            users_with_brokers = brokers_result['count']
            
            # Get recent conversions (last 30 days)
            recent_conversions_query = """
                SELECT 
                    DATE(confirmed_at) as date,
                    COUNT(*) as conversions
                FROM payments
                WHERE status = 'confirmed'
                AND confirmed_at >= $1
                GROUP BY DATE(confirmed_at)
                ORDER BY date ASC
            """
            
            recent_data = await db.fetch(
                recent_conversions_query,
                datetime.utcnow() - timedelta(days=30)
            )
            
            # Calculate average revenue per user (ARPU)
            revenue_query = """
                SELECT SUM(amount) as total_revenue
                FROM payments
                WHERE status = 'confirmed'
            """
            revenue_result = await db.fetchrow(revenue_query)
            total_revenue = float(revenue_result['total_revenue'] or 0)
            
            arpu = (total_revenue / paying_users) if paying_users > 0 else 0
            
            return {
                "total_users": total_users,
                "paying_users": paying_users,
                "conversion_rate": round(conversion_rate, 2),
                "arpu": round(arpu, 2),
                "funnel": {
                    "signups": total_users,
                    "created_portfolio": users_with_portfolios,
                    "connected_broker": users_with_brokers,
                    "upgraded": paying_users
                },
                "funnel_percentages": {
                    "signup_to_portfolio": round((users_with_portfolios / total_users * 100), 2) if total_users > 0 else 0,
                    "portfolio_to_broker": round((users_with_brokers / users_with_portfolios * 100), 2) if users_with_portfolios > 0 else 0,
                    "broker_to_upgrade": round((paying_users / users_with_brokers * 100), 2) if users_with_brokers > 0 else 0
                },
                "recent_conversions": [
                    {
                        "date": row['date'].isoformat(),
                        "conversions": row['conversions']
                    }
                    for row in recent_data
                ]
            }
            
        except Exception as e:
            print(f"Error getting conversion metrics: {e}")
            return {
                "total_users": 0,
                "paying_users": 0,
                "conversion_rate": 0,
                "arpu": 0,
                "funnel": {},
                "funnel_percentages": {},
                "recent_conversions": []
            }


# Singleton instance
analytics_service = AnalyticsService()
