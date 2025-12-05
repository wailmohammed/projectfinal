"""
WebSocket Server for Real-Time Features
Handles price updates, alerts, notifications, and live data streaming
"""

from fastapi import WebSocket, WebSocketDisconnect, Depends
from typing import Dict, Set, List
import asyncio
import json
from datetime import datetime
from app.auth import get_current_user
from app.database import get_db

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, Set[WebSocket]] = {}
        
    async def connect(self, websocket: WebSocket, user_id: str):
        await websocket.accept()
        if user_id not in self.active_connections:
            self.active_connections[user_id] = set()
        self.active_connections[user_id].add(websocket)
        
    def disconnect(self, websocket: WebSocket, user_id: str):
        if user_id in self.active_connections:
            self.active_connections[user_id].discard(websocket)
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]
    
    async def send_personal_message(self, message: dict, user_id: str):
        if user_id in self.active_connections:
            disconnected = set()
            for connection in self.active_connections[user_id]:
                try:
                    await connection.send_json(message)
                except:
                    disconnected.add(connection)
            
            # Clean up disconnected clients
            for conn in disconnected:
                self.active_connections[user_id].discard(conn)
    
    async def broadcast(self, message: dict):
        disconnected = []
        for user_id, connections in self.active_connections.items():
            for connection in connections:
                try:
                    await connection.send_json(message)
                except:
                    disconnected.append((user_id, connection))
        
        # Clean up disconnected clients
        for user_id, conn in disconnected:
            self.disconnect(conn, user_id)

manager = ConnectionManager()

# WebSocket endpoint
async def websocket_endpoint(websocket: WebSocket, token: str = None):
    """
    WebSocket endpoint for real-time updates
    """
    # Authenticate user
    try:
        # Simple token validation (you should use proper JWT validation)
        user_id = token  # In production, decode JWT token
        
        await manager.connect(websocket, user_id)
        
        # Send connection confirmation
        await websocket.send_json({
            "type": "connected",
            "data": {"message": "Connected to WealthOS real-time server"}
        })
        
        try:
            while True:
                # Receive messages from client
                data = await websocket.receive_text()
                message = json.loads(data)
                
                # Handle different message types
                if message.get("type") == "ping":
                    await websocket.send_json({"type": "pong"})
                elif message.get("type") == "subscribe":
                    # Handle subscription requests
                    await handle_subscription(websocket, user_id, message.get("data"))
                    
        except WebSocketDisconnect:
            manager.disconnect(websocket, user_id)
            
    except Exception as e:
        print(f"WebSocket error: {e}")
        await websocket.close()

async def handle_subscription(websocket: WebSocket, user_id: str, data: dict):
    """Handle subscription requests"""
    subscription_type = data.get("type")
    
    if subscription_type == "prices":
        # Start price streaming for user's portfolio
        asyncio.create_task(stream_prices(user_id))
    elif subscription_type == "alerts":
        # Start alert monitoring
        asyncio.create_task(monitor_alerts(user_id))

# Background tasks for real-time updates

async def stream_prices(user_id: str):
    """Stream real-time price updates"""
    while user_id in manager.active_connections:
        # Simulate price updates (replace with actual price API)
        price_update = {
            "type": "price_update",
            "data": {
                "symbol": "AAPL",
                "price": 175.50,
                "change": 2.30,
                "changePercent": 1.33,
                "timestamp": datetime.now().isoformat()
            }
        }
        await manager.send_personal_message(price_update, user_id)
        await asyncio.sleep(5)  # Update every 5 seconds

async def monitor_alerts(user_id: str):
    """Monitor and trigger alerts"""
    db = get_db()
    
    while user_id in manager.active_connections:
        # Check alerts from database
        query = """
            SELECT id, type, symbol, name, condition, threshold, current_value
            FROM alerts
            WHERE user_id = $1 AND enabled = true AND triggered = false
        """
        alerts = await db.fetch(query, user_id)
        
        for alert in alerts:
            # Check if alert should trigger (simplified logic)
            if should_trigger_alert(alert):
                # Send alert notification
                notification = {
                    "type": "alert_triggered",
                    "data": {
                        "alertId": str(alert['id']),
                        "type": alert['type'],
                        "message": f"{alert['name']}: {alert['symbol']} {alert['condition']} ${alert['threshold']}",
                        "priority": "high"
                    }
                }
                await manager.send_personal_message(notification, user_id)
                
                # Mark alert as triggered
                await db.execute(
                    "UPDATE alerts SET triggered = true, triggered_at = NOW() WHERE id = $1",
                    alert['id']
                )
        
        await asyncio.sleep(10)  # Check every 10 seconds

def should_trigger_alert(alert: dict) -> bool:
    """Determine if alert should trigger"""
    # Simplified logic - replace with actual price checking
    if alert['condition'] == 'above':
        return alert['current_value'] > alert['threshold']
    elif alert['condition'] == 'below':
        return alert['current_value'] < alert['threshold']
    return False

async def send_goal_milestone(user_id: str, goal_data: dict):
    """Send goal milestone notification"""
    notification = {
        "type": "goal_milestone",
        "data": {
            "goalId": goal_data['id'],
            "goalName": goal_data['name'],
            "percentage": goal_data['percentage'],
            "amount": goal_data['amount']
        }
    }
    await manager.send_personal_message(notification, user_id)

async def send_achievement_unlock(user_id: str, achievement_data: dict):
    """Send achievement unlock notification"""
    notification = {
        "type": "achievement_unlocked",
        "data": {
            "achievementId": achievement_data['id'],
            "name": achievement_data['name'],
            "tier": achievement_data['tier']
        }
    }
    await manager.send_personal_message(notification, user_id)

async def send_dividend_announcement(user_id: str, dividend_data: dict):
    """Send dividend announcement"""
    notification = {
        "type": "dividend_announced",
        "data": {
            "symbol": dividend_data['symbol'],
            "amount": dividend_data['amount'],
            "exDate": dividend_data['ex_date'],
            "paymentDate": dividend_data['payment_date']
        }
    }
    await manager.send_personal_message(notification, user_id)

async def send_rebalance_alert(user_id: str, rebalance_data: dict):
    """Send rebalancing needed alert"""
    notification = {
        "type": "rebalance_needed",
        "data": {
            "drift": rebalance_data['drift'],
            "symbols": rebalance_data['symbols']
        }
    }
    await manager.send_personal_message(notification, user_id)

async def update_leaderboard(period: str, entries: List[dict]):
    """Broadcast leaderboard update"""
    notification = {
        "type": "leaderboard_update",
        "data": {
            "period": period,
            "entries": entries
        }
    }
    await manager.broadcast(notification)
