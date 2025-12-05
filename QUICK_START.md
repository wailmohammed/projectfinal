# WealthOS - Quick Reference Guide

## 🚀 Getting Started in 5 Minutes

### 1. Clone & Install
```bash
git clone https://github.com/yourusername/wealthos.git
cd wealthos
npm install
pip install -r requirements.txt
```

### 2. Configure Environment
```bash
cp .env.example .env.local
# Add your API keys to .env.local
```

### 3. Start Development
```bash
# Terminal 1: Frontend
npm run dev

# Terminal 2: Backend
python -m uvicorn app.main:app --reload --port 8000
```

### 4. Access Application
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000/docs

---

## 📋 Common Commands

### Development
```bash
npm run dev              # Start frontend dev server
npm run build            # Build for production
npm run preview          # Preview production build
npm test                 # Run tests
```

### Backend
```bash
python -m uvicorn app.main:app --reload    # Start with hot reload
python -m uvicorn app.main:app --port 8000 # Specify port
```

---

## 🔑 Required API Keys

| Service | Purpose | Get Key |
|---------|---------|---------|
| Supabase | Database & Auth | [supabase.com](https://supabase.com) |
| Gemini AI | AI Insights | [ai.google.dev](https://ai.google.dev) |
| Finnhub | Stock Data | [finnhub.io](https://finnhub.io) |
| Resend | Email | [resend.com](https://resend.com) |
| Blockchain.com | BTC Verification | [blockchain.com/api](https://blockchain.com/api) |
| Etherscan | ETH Verification | [etherscan.io/apis](https://etherscan.io/apis) |

---

## 🎯 Key Features & Routes

### User Routes
- `/` - Dashboard
- `/holdings` - Portfolio view
- `/analytics` - Analytics & charts
- `/research` - AI research assistant
- `/dividends` - Dividend tracker
- `/settings` - User settings

### Admin Routes (Admin/Super Admin only)
- `/admin` - Admin dashboard
  - Overview - Key metrics
  - Analytics - Revenue & user charts
  - Users - User management
  - Brokerage Hub - Broker providers
  - Payment System - Crypto wallets (Super Admin)
  - Plans - Subscription pricing (Super Admin)

---

## 🔐 User Roles

| Role | Permissions |
|------|-------------|
| **USER** | Basic features, limited portfolios |
| **ADMIN** | User management, view analytics |
| **SUPER_ADMIN** | Full access, payment system, plan management |

---

## 💳 Subscription Plans

| Plan | Price | Features |
|------|-------|----------|
| **Free** | $0 | 1 portfolio, 10 holdings, basic analytics |
| **Pro** | $9.99/mo | 5 portfolios, 100 holdings, advanced analytics |
| **Ultimate** | $19.99/mo | Unlimited everything, priority support |

---

## 🛠️ Troubleshooting

### Frontend Issues

**White screen on login**
- Check browser console for errors
- Verify Supabase credentials in `.env.local`
- Clear browser cache and reload

**Build fails**
```bash
rm -rf node_modules package-lock.json
npm install
npm run build
```

### Backend Issues

**Port already in use**
```bash
# Kill process on port 8000
lsof -ti:8000 | xargs kill -9  # Mac/Linux
netstat -ano | findstr :8000   # Windows
```

**Database connection error**
- Verify `DATABASE_URL` in `.env`
- Check Supabase project is active
- Ensure RLS policies are applied

### Common Errors

**"API key not found"**
- Add `GEMINI_API_KEY` to `.env.local`
- Restart dev server

**"Supabase client error"**
- Verify `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
- Check Supabase project status

---

## 📊 Database Quick Reference

### Apply Schema
```sql
-- In Supabase SQL Editor
-- 1. Run supabase_schema.sql
-- 2. Run supabase_schema_updates.sql
```

### Promote User to Admin
```sql
UPDATE profiles 
SET role = 'SUPER_ADMIN', plan = 'Ultimate'
WHERE email = 'your-email@example.com';
```

### Check User Roles
```sql
SELECT email, role, plan FROM profiles;
```

---

## 🔗 Useful Links

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000/docs
- **Supabase Dashboard**: https://app.supabase.com
- **Full Documentation**: See [README.md](README.md)
- **Setup Guide**: See [SUPABASE_SETUP.md](SUPABASE_SETUP.md)

---

## 💡 Pro Tips

1. **Use Admin View** - Access via Settings → Admin (if you have admin role)
2. **Connect Brokers** - Settings → Integrations → Connect Broker
3. **AI Insights** - Click AI assistant icon for investment recommendations
4. **Export Data** - Settings → Export to CSV
5. **Dark Mode** - Automatically enabled based on system preference

---

## 🆘 Need Help?

1. Check [README.md](README.md) for detailed documentation
2. Review [walkthrough.md](walkthrough.md) for implementation details
3. Check API docs at http://localhost:8000/docs
4. Open an issue on GitHub

---

**Last Updated**: December 2024
