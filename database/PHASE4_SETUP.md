# Phase 4 Database Schema - Setup Guide

## Overview
This schema adds support for 7 premium features:
1. Expert Insights Platform
2. ML Predictions
3. Cryptocurrency Integration
4. Real Estate Tracking
5. Investment Simulator
6. Webinars
7. Public API

## Tables Created: 25

### Expert Insights (5 tables)
- `expert_profiles` - Verified expert accounts
- `expert_insights` - Expert analysis and content
- `insight_likes` - User likes on insights
- `insight_comments` - Comments on insights
- `expert_followers` - Expert follower relationships

### ML Predictions (2 tables)
- `ml_predictions` - Model predictions for stocks
- `ml_model_performance` - Model accuracy tracking

### Cryptocurrency (4 tables)
- `crypto_wallets` - User crypto wallets
- `crypto_holdings` - Token balances
- `defi_positions` - DeFi protocol positions
- `nft_holdings` - NFT collections

### Real Estate (2 tables)
- `real_estate_properties` - Property tracking
- `property_value_history` - Historical valuations

### Simulator (5 tables)
- `simulator_portfolios` - Paper trading portfolios
- `simulator_trades` - Simulated trades
- `simulator_holdings` - Simulated positions
- `simulator_challenges` - Trading competitions
- `challenge_participants` - Challenge leaderboards

### Webinars (3 tables)
- `webinars` - Scheduled webinars
- `webinar_registrations` - User registrations
- `webinar_questions` - Q&A during webinars

### API (3 tables)
- `api_keys` - Developer API keys
- `api_usage` - API call logs
- `api_rate_limits` - Rate limit tracking

## Deployment Instructions

### 1. Supabase Dashboard
```bash
# Navigate to SQL Editor in Supabase Dashboard
# Copy and paste the contents of phase4_schema.sql
# Execute the script
```

### 2. Local Development
```bash
# Using psql
psql -U postgres -d wealthos -f database/phase4_schema.sql

# Or using Supabase CLI
supabase db push
```

### 3. Verify Deployment
```sql
-- Check tables were created
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name LIKE '%expert%' 
   OR table_name LIKE '%crypto%'
   OR table_name LIKE '%simulator%'
   OR table_name LIKE '%webinar%'
   OR table_name LIKE '%api_%';

-- Verify RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('expert_profiles', 'crypto_wallets', 'api_keys');
```

## Security Features

### Row Level Security (RLS)
All tables have RLS enabled with appropriate policies:
- Users can only access their own data
- Public data (expert profiles, webinars) is readable by all
- Experts can manage their own content

### Triggers
- Auto-update follower counts
- Auto-update like/comment counts
- Auto-calculate portfolio values

## Next Steps

1. **Deploy Schema**: Run the SQL script in Supabase
2. **Test Tables**: Insert sample data to verify
3. **Build API**: Create FastAPI endpoints
4. **Frontend Integration**: Update components

## Sample Data (Optional)

```sql
-- Create a sample expert profile
INSERT INTO expert_profiles (user_id, verified, expertise_areas, bio, rating)
VALUES (
    auth.uid(),
    true,
    ARRAY['stocks', 'options', 'technical_analysis'],
    'Professional trader with 10+ years experience',
    4.8
);

-- Create a sample simulator portfolio
INSERT INTO simulator_portfolios (user_id, name, starting_cash, current_cash)
VALUES (
    auth.uid(),
    'My First Simulator',
    100000.00,
    100000.00
);
```

## Rollback (if needed)

```sql
-- Drop all Phase 4 tables
DROP TABLE IF EXISTS api_rate_limits CASCADE;
DROP TABLE IF EXISTS api_usage CASCADE;
DROP TABLE IF EXISTS api_keys CASCADE;
DROP TABLE IF EXISTS webinar_questions CASCADE;
DROP TABLE IF EXISTS webinar_registrations CASCADE;
DROP TABLE IF EXISTS webinars CASCADE;
DROP TABLE IF EXISTS challenge_participants CASCADE;
DROP TABLE IF EXISTS simulator_challenges CASCADE;
DROP TABLE IF EXISTS simulator_holdings CASCADE;
DROP TABLE IF EXISTS simulator_trades CASCADE;
DROP TABLE IF EXISTS simulator_portfolios CASCADE;
DROP TABLE IF EXISTS property_value_history CASCADE;
DROP TABLE IF EXISTS real_estate_properties CASCADE;
DROP TABLE IF EXISTS nft_holdings CASCADE;
DROP TABLE IF EXISTS defi_positions CASCADE;
DROP TABLE IF EXISTS crypto_holdings CASCADE;
DROP TABLE IF EXISTS crypto_wallets CASCADE;
DROP TABLE IF EXISTS ml_model_performance CASCADE;
DROP TABLE IF EXISTS ml_predictions CASCADE;
DROP TABLE IF EXISTS expert_followers CASCADE;
DROP TABLE IF EXISTS insight_comments CASCADE;
DROP TABLE IF EXISTS insight_likes CASCADE;
DROP TABLE IF EXISTS expert_insights CASCADE;
DROP TABLE IF EXISTS expert_profiles CASCADE;
```
