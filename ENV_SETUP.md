# Environment Configuration Guide

## Quick Setup

### 1. Backend (.env)

Copy `.env.example` to `.env` and update:

```bash
cp .env.example .env
```

**Required Variables:**
- `DATABASE_URL` - Your Supabase PostgreSQL connection string

**How to get DATABASE_URL from Supabase:**
1. Go to https://app.supabase.com
2. Select your project
3. Go to **Settings** → **Database**
4. Scroll to **Connection string** section
5. Select **URI** tab
6. Copy the connection string
7. Replace `[YOUR-PASSWORD]` with your database password

Example:
```
DATABASE_URL=postgresql://postgres:your_password@db.abc123xyz.supabase.co:5432/postgres
```

**Optional Variables (configure later):**
- `BLOCKCHAIN_COM_API_KEY` - For Bitcoin payment verification
- `ETHERSCAN_API_KEY` - For Ethereum payment verification
- `RESEND_API_KEY` - For email notifications
- OAuth credentials - For broker integrations

---

### 2. Frontend (.env.local)

Copy `.env.local.example` to `.env.local` and update:

```bash
cp .env.local.example .env.local
```

**Required Variables:**
- `VITE_SUPABASE_URL` - Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY` - Your Supabase anon/public key
- `GEMINI_API_KEY` - Your Gemini AI API key

**How to get Supabase credentials:**
1. Go to https://app.supabase.com
2. Select your project
3. Go to **Settings** → **API**
4. Copy:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon public** key → `VITE_SUPABASE_ANON_KEY`

**How to get Gemini API key:**
1. Go to https://ai.google.dev/
2. Click "Get API key"
3. Create a new API key
4. Copy to `GEMINI_API_KEY`

---

## Common Issues

### Issue: "DATABASE_URL not found"
**Solution:** Make sure `.env` file exists and has `DATABASE_URL` on a single line without quotes.

**Correct:**
```
DATABASE_URL=postgresql://postgres:password@host:5432/postgres
```

**Incorrect:**
```
DATABASE_URL="postgresql://postgres:password@host:5432/postgres"  # Don't use quotes
DATABASE_URL = postgresql://...  # No spaces around =
```

### Issue: "Python-dotenv could not parse statement"
**Solution:** Check for:
- Empty lines with spaces
- Comments with special characters
- Quotes around values (remove them)
- Spaces before/after `=`

### Issue: "VITE_SUPABASE_URL not found"
**Solution:** 
- Make sure `.env.local` file exists (not just `.env.local.example`)
- Frontend variables must start with `VITE_`
- Restart dev server after changing `.env.local`

---

## Testing Your Configuration

Run the database connection test:

```bash
python test_db_connection.py
```

Expected output:
```
✅ Database connection successful!
✅ PostgreSQL version: PostgreSQL 15.x
✅ 'profiles' table found
✅ Total users in database: X
✅ VITE_SUPABASE_URL: https://...
✅ VITE_SUPABASE_ANON_KEY: eyJ...
```

---

## Environment File Checklist

- [ ] `.env` file created (copy from `.env.example`)
- [ ] `DATABASE_URL` added to `.env`
- [ ] `.env.local` file created (copy from `.env.local.example`)
- [ ] `VITE_SUPABASE_URL` added to `.env.local`
- [ ] `VITE_SUPABASE_ANON_KEY` added to `.env.local`
- [ ] `GEMINI_API_KEY` added to `.env.local`
- [ ] No quotes around values
- [ ] No spaces around `=`
- [ ] Dev servers restarted after changes

---

## Next Steps

After configuring environment variables:

1. **Apply Database Schema:**
   - Go to Supabase SQL Editor
   - Run `supabase_schema.sql`
   - Run `supabase_schema_updates.sql`

2. **Test Connection:**
   ```bash
   python test_db_connection.py
   ```

3. **Restart Servers:**
   ```bash
   # Terminal 1
   npm run dev
   
   # Terminal 2
   python -m uvicorn app.main:app --reload --port 8000
   ```

4. **Verify Application:**
   - Frontend: http://localhost:3000
   - Backend: http://localhost:8000/docs
