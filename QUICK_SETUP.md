# Quick Setup Instructions

## 🚀 Quick Start (5 minutes)

### 1. Create Supabase Account
- Go to [supabase.com](https://supabase.com)
- Sign up (free)
- Create a new project

### 2. Get Your Credentials
- In Supabase dashboard → Settings → API
- Copy **Project URL** and **Anon Key**

### 3. Configure Environment
```powershell
# Copy template
cp .env.example .env

# Edit .env and add your Supabase credentials
notepad .env
```

### 4. Generate Encryption Key
```powershell
# Run in PowerShell
$bytes = New-Object byte[] 32
[Security.Cryptography.RNGCryptoServiceProvider]::Create().GetBytes($bytes)
[Convert]::ToBase64String($bytes)
```
Copy the output to `BROKER_ENCRYPTION_KEY` in `.env`

### 5. Set Up Database
- In Supabase dashboard → SQL Editor
- Copy contents of `database/phase4_schema.sql`
- Paste and run

### 6. Restart Dev Server
```powershell
# Stop current server (Ctrl+C)
npm run dev
```

### 7. Test
- Create a portfolio
- Connect a broker
- Check Supabase dashboard → Table Editor

## ✅ Verification

Open browser console and check:
- No warning about "Demo/Mock mode"
- Portfolio creation saves to database
- Broker data syncs successfully

## 📚 Full Guide

See `SUPABASE_SETUP_GUIDE.md` for detailed instructions.

## 🆘 Troubleshooting

**Issue**: "Supabase URL or Key is missing"
- Ensure `.env` exists in project root
- Verify variable names: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
- Restart dev server

**Issue**: Data not saving
- Check Supabase dashboard → Logs
- Verify database schema is applied
- Check browser console for errors

**Issue**: CORS errors
- In Supabase → Settings → API
- Add `http://localhost:5173` to allowed origins
