"""
Push Notification Service
Handles Firebase Cloud Messaging for mobile notifications
"""

import firebase_admin
from firebase_admin import credentials, messaging
from typing import List, Dict
import os

class PushNotificationService:
    def __init__(self):
        # Initialize Firebase Admin SDK
        cred_path = os.getenv('FIREBASE_CREDENTIALS_PATH', 'firebase-credentials.json')
        
        if not firebase_admin._apps:
            try:
                cred = credentials.Certificate(cred_path)
                firebase_admin.initialize_app(cred)
                self.initialized = True
            except Exception as e:
                print(f"Failed to initialize Firebase: {e}")
                self.initialized = False
        else:
            self.initialized = True
    
    async def send_notification(
        self,
        token: str,
        title: str,
        body: str,
        data: Dict = None,
        priority: str = "high"
    ) -> bool:
        """
        Send push notification to a single device
        """
        if not self.initialized:
            print("Firebase not initialized")
            return False
        
        try:
            message = messaging.Message(
                notification=messaging.Notification(
                    title=title,
                    body=body
                ),
                data=data or {},
                token=token,
                android=messaging.AndroidConfig(
                    priority=priority,
                    notification=messaging.AndroidNotification(
                        sound='default',
                        color='#6366f1'  # Brand color
                    )
                ),
                apns=messaging.APNSConfig(
                    payload=messaging.APNSPayload(
                        aps=messaging.Aps(
                            sound='default',
                            badge=1
                        )
                    )
                )
            )
            
            response = messaging.send(message)
            print(f"Successfully sent notification: {response}")
            return True
            
        except Exception as e:
            print(f"Failed to send notification: {e}")
            return False
    
    async def send_multicast(
        self,
        tokens: List[str],
        title: str,
        body: str,
        data: Dict = None
    ) -> Dict:
        """
        Send notification to multiple devices
        """
        if not self.initialized:
            return {"success": 0, "failure": len(tokens)}
        
        try:
            message = messaging.MulticastMessage(
                notification=messaging.Notification(
                    title=title,
                    body=body
                ),
                data=data or {},
                tokens=tokens
            )
            
            response = messaging.send_multicast(message)
            print(f"Successfully sent {response.success_count} notifications")
            print(f"Failed to send {response.failure_count} notifications")
            
            return {
                "success": response.success_count,
                "failure": response.failure_count
            }
            
        except Exception as e:
            print(f"Failed to send multicast: {e}")
            return {"success": 0, "failure": len(tokens)}
    
    async def send_alert_notification(self, token: str, alert_data: Dict):
        """Send alert trigger notification"""
        return await self.send_notification(
            token=token,
            title="🚨 Alert Triggered",
            body=alert_data.get('message', 'An alert has been triggered'),
            data={
                "type": "alert",
                "alertId": str(alert_data.get('id')),
                "priority": alert_data.get('priority', 'high')
            }
        )
    
    async def send_goal_milestone_notification(self, token: str, goal_data: Dict):
        """Send goal milestone notification"""
        return await self.send_notification(
            token=token,
            title="🎯 Goal Milestone Reached!",
            body=f"{goal_data['name']} reached {goal_data['percentage']}%",
            data={
                "type": "goal_milestone",
                "goalId": str(goal_data.get('id'))
            }
        )
    
    async def send_achievement_notification(self, token: str, achievement_data: Dict):
        """Send achievement unlock notification"""
        return await self.send_notification(
            token=token,
            title="🏆 Achievement Unlocked!",
            body=f"You've unlocked: {achievement_data['name']}",
            data={
                "type": "achievement",
                "achievementId": achievement_data.get('id')
            }
        )
    
    async def send_dividend_notification(self, token: str, dividend_data: Dict):
        """Send dividend announcement notification"""
        return await self.send_notification(
            token=token,
            title="💰 Dividend Announced",
            body=f"{dividend_data['symbol']}: ${dividend_data['amount']} per share",
            data={
                "type": "dividend",
                "symbol": dividend_data['symbol']
            }
        )
    
    async def send_rebalance_notification(self, token: str, rebalance_data: Dict):
        """Send rebalancing needed notification"""
        return await self.send_notification(
            token=token,
            title="⚖️ Rebalancing Needed",
            body=f"Portfolio drift: {rebalance_data['drift']}%",
            data={
                "type": "rebalance",
                "drift": str(rebalance_data['drift'])
            }
        )

# Singleton instance
push_service = PushNotificationService()

# Helper functions for easy access
async def notify_alert(token: str, alert_data: Dict):
    return await push_service.send_alert_notification(token, alert_data)

async def notify_goal_milestone(token: str, goal_data: Dict):
    return await push_service.send_goal_milestone_notification(token, goal_data)

async def notify_achievement(token: str, achievement_data: Dict):
    return await push_service.send_achievement_notification(token, achievement_data)

async def notify_dividend(token: str, dividend_data: Dict):
    return await push_service.send_dividend_notification(token, dividend_data)

async def notify_rebalance(token: str, rebalance_data: Dict):
    return await push_service.send_rebalance_notification(token, rebalance_data)
