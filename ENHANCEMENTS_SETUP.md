# WealthOS Phase 1-3 Enhancements - Setup Guide

## 🚀 Quick Setup

### 1. Database Setup (Supabase)

**Already Complete:**
- ✅ Schema deployed to Supabase
- ✅ 17 tables created
- ✅ RLS policies enabled

### 2. Backend Setup

**Install Dependencies:**
```bash
pip install fastapi uvicorn websockets firebase-admin asyncpg
```

**Environment Variables:**
Create `.env` file:
```bash
# Database
DATABASE_URL=postgresql://user:pass@host:5432/wealthos
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-anon-key

# Firebase (for push notifications)
FIREBASE_CREDENTIALS_PATH=firebase-credentials.json

# WebSocket
WS_URL=ws://localhost:8000/ws
```

**Start Server:**
```bash
uvicorn app.main:app --reload
```

### 3. Frontend Setup

**Environment Variables:**
Create `.env.local`:
```bash
VITE_API_URL=http://localhost:8000/api/v1
VITE_WS_URL=ws://localhost:8000/ws
```

**Start Frontend:**
```bash
npm run dev
```

### 4. Run Data Migration

**One-time migration:**
```bash
# Edit scripts/migrate_data.py with your user_id and localStorage data
python scripts/migrate_data.py
```

---

## 📁 Files Created

### Backend
- `app/api/enhancements.py` - 30+ API endpoints
- `app/websocket.py` - WebSocket server
- `app/notifications.py` - Push notifications
- `scripts/migrate_data.py` - Data migration

### Frontend
- `services/dbAPI.ts` - API client
- `services/websocket.ts` - WebSocket client
- `utils/dataMigration.ts` - Frontend migration

### Database
- `database/enhancements_schema.sql` - Schema

---

## 🔧 Testing

### Test API Endpoints
```bash
# Health check
curl http://localhost:8000/health

# Get goals
curl http://localhost:8000/api/v1/goals \
  -H "Authorization: Bearer YOUR_TOKEN"

# Create goal
curl -X POST http://localhost:8000/api/v1/goals \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"name":"Test Goal","type":"savings","target_amount":10000}'
```

### Test WebSocket
```javascript
const ws = new WebSocket('ws://localhost:8000/ws?token=YOUR_TOKEN');

ws.onopen = () => {
  console.log('Connected');
  ws.send(JSON.stringify({ type: 'ping' }));
};

ws.onmessage = (event) => {
  console.log('Message:', JSON.parse(event.data));
};
```

### Test Push Notifications
```python
from app.notifications import notify_goal_milestone

await notify_goal_milestone(
    token="device_token",
    goal_data={
        "id": "goal-id",
        "name": "Emergency Fund",
        "percentage": 75
    }
)
```

---

## 📊 API Endpoints

### Achievements
- `POST /api/v1/achievements/unlock`
- `GET /api/v1/achievements/history`

### Goals
- `POST /api/v1/goals`
- `GET /api/v1/goals`
- `PUT /api/v1/goals/{id}`
- `DELETE /api/v1/goals/{id}`

### Tax Harvesting
- `POST /api/v1/tax-harvest/execute`
- `GET /api/v1/tax-harvest/history`

### Dividends
- `POST /api/v1/dividends`
- `GET /api/v1/dividends`

### Rebalancing
- `POST /api/v1/rebalance/plan`
- `GET /api/v1/rebalance/history`

### Risk Analysis
- `POST /api/v1/risk/snapshot`
- `GET /api/v1/risk/history`

### AI Insights
- `POST /api/v1/ai/insights`
- `GET /api/v1/ai/insights`

### Alerts
- `POST /api/v1/alerts`
- `GET /api/v1/alerts`
- `PUT /api/v1/alerts/{id}`
- `DELETE /api/v1/alerts/{id}`

### Social
- `POST /api/v1/social/connect`
- `GET /api/v1/social/leaderboard`

### Optimization
- `POST /api/v1/optimize`
- `GET /api/v1/optimize/history`

---

## 🎯 Next Steps

1. **Component Integration** - Apply pattern to 11 remaining components
2. **Test Real-Time Features** - Verify WebSocket connections
3. **Configure Firebase** - Set up push notifications
4. **Deploy to Production** - Deploy backend and frontend

---

## 🐛 Troubleshooting

### Database Connection Issues
- Check `DATABASE_URL` in `.env`
- Verify Supabase credentials
- Check RLS policies

### WebSocket Not Connecting
- Verify `WS_URL` in frontend
- Check CORS settings
- Verify authentication token

### Push Notifications Not Working
- Check Firebase credentials path
- Verify device token
- Check Firebase console

---

**All infrastructure is ready!** 🚀
