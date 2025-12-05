# WealthOS - Personal Finance & Investment Analytics Platform

<div align="center">
  <img width="1200" height="475" alt="WealthOS Banner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
  
  **Track, analyze, and grow your wealth with AI-powered insights**
  
  [![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
  [![Build Status](https://img.shields.io/badge/build-passing-brightgreen.svg)](https://github.com)
</div>

---

## 🚀 Features

### Portfolio Management
- 📊 **Multi-Portfolio Support** - Manage unlimited portfolios (stocks, ETFs, crypto, real estate)
- 📈 **Real-time Tracking** - Live price updates and performance metrics
- 💰 **Net Worth Dashboard** - Comprehensive view of assets and liabilities
- 📉 **Historical Analysis** - Track performance over time with interactive charts

### Advanced Analytics
- 🤖 **AI-Powered Insights** - Gemini AI integration for investment recommendations
- 📊 **Custom Analytics** - Revenue tracking, user growth, conversion metrics
- 🎯 **Performance Metrics** - ROI, dividend yield, asset allocation
- 📈 **Trend Analysis** - Identify patterns and opportunities

### Integrations
- 🔗 **Broker Connections** - OAuth integration with Trading 212, Binance, Coinbase
- 💳 **Crypto Payments** - Bitcoin and Ethereum payment verification
- 📧 **Email Notifications** - Automated alerts for important events
- 🔄 **Auto-Sync** - Automatic portfolio updates from connected brokers

### Admin Features
- 👥 **User Management** - Role-based access control (USER, ADMIN, SUPER_ADMIN)
- 💰 **Payment System** - Crypto wallet management and payment tracking
- 📊 **Analytics Dashboard** - Revenue, users, conversions with charts
- 🎫 **Subscription Plans** - Flexible pricing tiers (Free, Pro, Ultimate)

---

## 🛠️ Tech Stack

### Frontend
- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool with HMR
- **TailwindCSS** - Styling
- **Recharts** - Data visualization
- **Lucide React** - Icons

### Backend
- **FastAPI** - Python web framework
- **Supabase** - Authentication & database
- **Redis** - Caching layer
- **Resend** - Email service

### Blockchain
- **Web3.py** - Ethereum integration
- **Bitcoinlib** - Bitcoin integration

---

## 📦 Quick Start

### Prerequisites
- Node.js 18+ and npm
- Python 3.9+
- Supabase account
- API keys (Gemini, Finnhub, etc.)

### Frontend Setup

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local with your API keys

# Run development server
npm run dev
```

Visit http://localhost:3000

### Backend Setup

```bash
# Install Python dependencies
pip install -r requirements.txt

# Run FastAPI server
python -m uvicorn app.main:app --reload --port 8000
```

Visit http://localhost:8000/docs for API documentation

---

## 🔧 Configuration

### Environment Variables

#### Frontend (.env.local)
```env
# Supabase
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# Gemini AI
GEMINI_API_KEY=your_gemini_api_key
```

#### Backend (.env)
```env
# Blockchain APIs
BLOCKCHAIN_COM_API_KEY=your_key
ETHERSCAN_API_KEY=your_key

# Email Service
RESEND_API_KEY=your_key
FROM_EMAIL=noreply@wealthos.com

# OAuth Providers
TRADING212_CLIENT_ID=your_id
TRADING212_CLIENT_SECRET=your_secret
BINANCE_CLIENT_ID=your_id
BINANCE_CLIENT_SECRET=your_secret

# Database
DATABASE_URL=postgresql://user:password@host:port/database
```

---

## 📊 Database Setup

### 1. Create Supabase Project
1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Create a new project
3. Copy your project URL and anon key

### 2. Apply Database Schema
1. Navigate to SQL Editor in Supabase
2. Run `supabase_schema.sql` to create tables
3. Run `supabase_schema_updates.sql` for OAuth and email tables

### 3. Verify Tables
Check that all 12 tables are created:
- profiles, portfolios, holdings, transactions
- manual_assets, liabilities, broker_integrations
- crypto_wallets, subscription_plans, payments
- notifications, watchlists, oauth_tokens, email_logs

See [SUPABASE_SETUP.md](SUPABASE_SETUP.md) for detailed instructions.

---

## 🎯 API Documentation

### Stock Data Endpoints
```
GET /api/price/{ticker}          # Get current price
GET /api/historical/{ticker}     # Historical data
GET /api/dividends/{ticker}      # Dividend history
```

### Payment Endpoints
```
POST /api/payments/initiate      # Create payment
POST /api/payments/verify        # Verify blockchain transaction
GET  /api/payments/{id}          # Get payment status
POST /api/payments/webhook       # Payment webhook
```

### OAuth Endpoints
```
GET  /api/oauth/providers                  # List providers
GET  /api/oauth/{provider}/authorize       # Start OAuth
GET  /api/oauth/{provider}/callback        # OAuth callback
POST /api/oauth/{provider}/refresh         # Refresh token
DELETE /api/oauth/{provider}/disconnect    # Disconnect
```

### Analytics Endpoints (Admin Only)
```
GET /api/analytics/revenue       # Revenue metrics
GET /api/analytics/users         # User growth
GET /api/analytics/conversions   # Conversion funnel
GET /api/analytics/dashboard     # Combined summary
```

Full API documentation: http://localhost:8000/docs

---

## 🏗️ Project Structure

```
wealthos/
├── app/                      # Backend (Python/FastAPI)
│   ├── routes/              # API endpoints
│   ├── services/            # Business logic
│   ├── templates/           # Email templates
│   └── main.py             # FastAPI app
├── components/              # React components
│   ├── Auth/               # Login/Register
│   ├── AnalyticsDashboard.tsx
│   ├── AdminView.tsx
│   ├── PortfolioView.tsx
│   └── ...
├── context/                 # React context
│   ├── AuthContext.tsx
│   └── PortfolioContext.tsx
├── supabase_schema.sql      # Database schema
└── vite.config.ts          # Build configuration
```

---

## 🚀 Deployment

### Frontend (Vercel)
```bash
npm run build
vercel deploy
```

### Backend (Railway/Render)
```bash
# Set environment variables in platform
# Deploy from GitHub repository
```

### Database
- Supabase handles hosting automatically
- Configure backups in Project Settings

---

## 📈 Performance

### Bundle Sizes
- Main bundle: **252.90 KB** (gzip: 75.34 KB)
- Vendor bundles: **594.07 KB** (split across 4 chunks)
- View chunks: **159.77 KB** (lazy-loaded on demand)

**80% reduction** from original 1.29 MB bundle!

### Optimizations
- ✅ Code splitting with React.lazy()
- ✅ Vendor chunk separation
- ✅ Terser minification
- ✅ Tree shaking
- ✅ Lazy loading for routes

---

## 🧪 Testing

### Run Tests
```bash
# Unit tests
npm test

# E2E tests
npm run test:e2e

# Coverage report
npm run test:coverage
```

### Test Coverage Goals
- Unit tests: > 80%
- Integration tests: Critical flows
- E2E tests: User journeys

---

## 🔐 Security

### Authentication
- Supabase Auth with JWT tokens
- Row Level Security (RLS) policies
- Role-based access control

### Payment Security
- Blockchain verification (trustless)
- Encrypted token storage
- CSRF protection for OAuth

### Data Protection
- HTTPS only
- Environment variable secrets
- Database encryption at rest

---

## 📝 License

MIT License - see [LICENSE](LICENSE) file

---

## 🤝 Contributing

Contributions are welcome! Please:
1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

---

## 📞 Support

- **Documentation**: See [docs/](docs/) folder
- **Issues**: [GitHub Issues](https://github.com/yourusername/wealthos/issues)
- **Email**: support@wealthos.com

---

## 🎉 Acknowledgments

- [Supabase](https://supabase.com) - Backend infrastructure
- [Gemini AI](https://ai.google.dev) - AI insights
- [Recharts](https://recharts.org) - Data visualization
- [Lucide](https://lucide.dev) - Icons

---

<div align="center">
  Made with ❤️ by the WealthOS Team
  
  **[Website](https://wealthos.com)** • **[Documentation](https://docs.wealthos.com)** • **[Demo](https://demo.wealthos.com)**
</div>
