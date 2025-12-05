# Supabase Database Setup Guide

## Quick Start

### 1. Apply the Schema

1. Go to your [Supabase Dashboard](https://app.supabase.com)
2. Select your project
3. Navigate to **SQL Editor** (left sidebar)
4. Click **New Query**
5. Open `supabase_schema.sql` and copy all contents
6. Paste into the SQL Editor
7. Click **Run** (or press Ctrl+Enter)

### 2. Verify Tables Created

After running the schema, verify in the **Table Editor**:

- ✅ profiles
- ✅ portfolios
- ✅ holdings
- ✅ transactions
- ✅ manual_assets
- ✅ liabilities
- ✅ broker_integrations
- ✅ crypto_wallets
- ✅ subscription_plans
- ✅ payments
- ✅ notifications
- ✅ watchlists

### 3. Update Environment Variables

Update your `.env` or `.env.local` file:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

You can find these in: **Project Settings > API**

---

## Database Schema Overview

### Core Tables

#### 1. **profiles**
- Extends `auth.users` with role and plan information
- Automatically created on user signup via trigger
- Fields: `id`, `email`, `full_name`, `avatar_url`, `role`, `plan`

#### 2. **portfolios**
- User's investment portfolios
- Supports multiple types: Growth, Income, Speculative, etc.
- Fields: `id`, `user_id`, `name`, `type`, `cash_balance`

#### 3. **holdings**
- Individual assets within portfolios
- Supports stocks, ETFs, crypto, cash
- Fields: `symbol`, `shares`, `avg_price`, `current_price`, etc.

#### 4. **transactions**
- Buy/sell/adjust transaction history
- Immutable record of all trades
- Fields: `symbol`, `type`, `shares`, `price`, `date`

### Extended Features

#### 5. **manual_assets**
- Real estate, vehicles, collectibles
- Manual valuation tracking

#### 6. **liabilities**
- Mortgages, loans, credit cards
- Interest rate and payment tracking

#### 7. **broker_integrations**
- Connected brokerage accounts
- API credentials stored securely
- Auto-sync status tracking

### Admin Tables

#### 8. **crypto_wallets**
- Payment wallet addresses (SUPER_ADMIN only)
- Multi-currency support (BTC, ETH, etc.)

#### 9. **subscription_plans**
- Plan configurations (Free, Pro, Ultimate)
- Pricing and feature limits

#### 10. **payments**
- Payment transaction tracking
- Crypto payment verification

### User Features

#### 11. **notifications**
- In-app notification system
- Read/unread status

#### 12. **watchlists**
- Stock/crypto watchlists
- Array of symbols

---

## Row Level Security (RLS)

All tables have RLS enabled with the following policies:

### User Access
- Users can only view/edit their own data
- Enforced via `auth.uid() = user_id` checks

### Admin Access
- `ADMIN` and `SUPER_ADMIN` can view all user profiles
- `SUPER_ADMIN` can manage payment wallets and plans

### Public Access
- Enabled wallets visible to all (for payment)
- Subscription plans visible to all (for billing page)

---

## Testing the Schema

### 1. Create a Test User

```sql
-- This happens automatically via Supabase Auth
-- When a user signs up, the trigger creates a profile
```

### 2. Manually Promote to Admin

```sql
UPDATE profiles 
SET role = 'SUPER_ADMIN', plan = 'Ultimate'
WHERE email = 'your-email@example.com';
```

### 3. Test RLS Policies

```sql
-- Login as different users and verify:
-- 1. Users can only see their own portfolios
-- 2. Admins can see all profiles
-- 3. Only super admins can modify crypto_wallets
```

---

## Common Operations

### Add a Crypto Wallet (Super Admin)

```sql
INSERT INTO crypto_wallets (coin, network, address, is_enabled)
VALUES ('Bitcoin', 'Bitcoin', 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh', true);
```

### Update Plan Pricing

```sql
UPDATE subscription_plans
SET price = 19.99
WHERE id = 'Pro';
```

### View User's Portfolios

```sql
SELECT p.*, 
       COUNT(h.id) as holdings_count,
       SUM(h.shares * h.current_price) as total_value
FROM portfolios p
LEFT JOIN holdings h ON h.portfolio_id = p.id
WHERE p.user_id = 'user-uuid-here'
GROUP BY p.id;
```

---

## Troubleshooting

### Issue: Profile not created on signup

**Solution:** Check if the trigger exists:

```sql
SELECT * FROM pg_trigger WHERE tgname = 'on_auth_user_created';
```

If missing, re-run the trigger creation section from `supabase_schema.sql`.

### Issue: RLS blocking legitimate access

**Solution:** Temporarily disable RLS for debugging:

```sql
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;
-- Test your queries
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
```

### Issue: Foreign key constraint errors

**Solution:** Ensure parent records exist before inserting child records. For example, create a portfolio before adding holdings.

---

## Migration Strategy

If you have existing data:

1. **Backup existing data** via Supabase Dashboard > Database > Backups
2. **Export current data** to CSV
3. **Run the schema** (it uses `IF NOT EXISTS` so won't overwrite)
4. **Import data** using Supabase's CSV import or custom SQL

---

## Next Steps

After setting up the database:

1. ✅ Test user signup flow
2. ✅ Verify profile creation
3. ✅ Test portfolio creation
4. ✅ Add sample holdings
5. ✅ Test broker integration sync
6. ✅ Verify admin access controls
7. ✅ Test payment flow (mock)

---

## Security Checklist

- ✅ RLS enabled on all tables
- ✅ Admin-only tables protected
- ✅ User data isolated by `user_id`
- ✅ API credentials stored in JSONB (encrypted at rest by Supabase)
- ✅ Automatic profile creation on signup
- ✅ Foreign key constraints prevent orphaned records

---

## Support

For issues or questions:
- Supabase Docs: https://supabase.com/docs
- WealthOS Issues: (your GitHub repo)
