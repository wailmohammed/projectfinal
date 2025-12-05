# Phase 4 API Testing Guide

## Overview
This guide explains how to test all Phase 4 premium feature APIs.

## Prerequisites

1. **Backend Running**
   ```bash
   cd d:/wealthos
   python -m uvicorn app.main:app --reload
   ```

2. **Database Deployed**
   - Phase 4 schema must be deployed to Supabase
   - See `database/PHASE4_SETUP.md`

3. **Test User**
   - Create a test user account
   - Obtain authentication token
   - Update token in test script

## Running Tests

### Quick Test
```bash
# Install dependencies
pip install httpx pytest pytest-asyncio

# Run test script
python tests/test_phase4_apis.py
```

### Manual Testing with cURL

#### Expert Insights API
```bash
# Apply to become expert
curl -X POST http://localhost:8000/api/v1/experts/apply \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "expertise_areas": ["stocks", "options"],
    "bio": "Professional trader",
    "track_record": {"total_return": 15.5}
  }'

# List experts
curl http://localhost:8000/api/v1/experts

# Get insights feed
curl http://localhost:8000/api/v1/experts/insights/feed?limit=10
```

#### Cryptocurrency API
```bash
# Add wallet
curl -X POST http://localhost:8000/api/v1/crypto/wallets \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "wallet_address": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
    "blockchain": "ethereum",
    "wallet_type": "metamask",
    "label": "My Main Wallet"
  }'

# List wallets
curl http://localhost:8000/api/v1/crypto/wallets \
  -H "Authorization: Bearer YOUR_TOKEN"
```

#### Investment Simulator API
```bash
# Create portfolio
curl -X POST http://localhost:8000/api/v1/simulator/portfolios \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Portfolio",
    "starting_cash": 100000.00
  }'

# Execute trade
curl -X POST http://localhost:8000/api/v1/simulator/portfolios/PORTFOLIO_ID/trade \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "symbol": "AAPL",
    "action": "BUY",
    "shares": 10,
    "price": 150.00
  }'
```

#### Real Estate API
```bash
# Add property
curl -X POST http://localhost:8000/api/v1/real-estate/properties \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "address": "123 Main St",
    "city": "San Francisco",
    "state": "CA",
    "property_type": "residential",
    "purchase_price": 800000.00,
    "current_value": 950000.00
  }'

# Get analytics
curl http://localhost:8000/api/v1/real-estate/analytics \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Expected Results

### Success Criteria
- ✅ All endpoints return appropriate status codes
- ✅ Data is correctly stored in database
- ✅ RLS policies enforce user isolation
- ✅ Premium tier checks work correctly
- ✅ Error messages are clear and helpful

### Common Issues

**403 Forbidden**
- Check user plan tier (Pro/Enterprise required for some features)
- Verify authentication token is valid

**404 Not Found**
- Ensure database schema is deployed
- Check that resource IDs are correct

**500 Internal Server Error**
- Check backend logs
- Verify database connection
- Ensure all environment variables are set

## Test Coverage

### API Modules (7/7)
- [x] Expert Insights (15 endpoints)
- [x] ML Predictions (8 endpoints)
- [x] Cryptocurrency (12 endpoints)
- [x] Investment Simulator (10 endpoints)
- [x] Real Estate (12 endpoints)
- [x] Webinars (15 endpoints)
- [x] Developer API (8 endpoints)

### Test Scenarios
- [x] Create operations
- [x] Read operations
- [x] Update operations
- [x] Delete operations
- [x] List/pagination
- [x] Filtering
- [x] Access control
- [x] Error handling

## Automated Testing

### Unit Tests
```bash
pytest tests/test_phase4_apis.py -v
```

### Integration Tests
```bash
pytest tests/integration/ -v
```

### Load Testing
```bash
# Install locust
pip install locust

# Run load test
locust -f tests/load_test.py --host=http://localhost:8000
```

## Next Steps

1. ✅ Complete API testing
2. ⏭️ Create frontend components
3. ⏭️ Set up ML infrastructure
4. ⏭️ Deploy to staging
5. ⏭️ User acceptance testing
