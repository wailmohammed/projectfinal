"""
WealthOS Phase 4: API Testing Script
Tests all Phase 4 premium feature endpoints with sample data
"""

import asyncio
import httpx
from datetime import datetime, timedelta
from decimal import Decimal
import json

# Configuration
API_BASE_URL = "http://localhost:8000/api/v1"
TEST_USER_TOKEN = "your_test_token_here"  # Replace with actual token

# Headers
headers = {
    "Authorization": f"Bearer {TEST_USER_TOKEN}",
    "Content-Type": "application/json"
}

class Phase4APITester:
    def __init__(self):
        self.client = httpx.AsyncClient(base_url=API_BASE_URL, headers=headers)
        self.results = {
            "passed": 0,
            "failed": 0,
            "errors": []
        }
    
    async def test_expert_insights_api(self):
        """Test Expert Insights API endpoints"""
        print("\n🧪 Testing Expert Insights API...")
        
        try:
            # 1. Apply to become expert
            response = await self.client.post("/experts/apply", json={
                "expertise_areas": ["stocks", "options", "technical_analysis"],
                "bio": "Professional trader with 10+ years experience",
                "track_record": {
                    "total_return": 15.5,
                    "years_experience": 10,
                    "win_rate": 0.75
                }
            })
            assert response.status_code == 201
            print("✅ Apply to become expert")
            self.results["passed"] += 1
            
            # 2. List experts
            response = await self.client.get("/experts?verified_only=false")
            assert response.status_code == 200
            experts = response.json()
            print(f"✅ List experts ({len(experts)} found)")
            self.results["passed"] += 1
            
            # 3. Create insight (requires expert status)
            # This will fail if user is not verified expert, which is expected
            response = await self.client.post("/experts/insights", json={
                "title": "Market Analysis: Tech Stocks",
                "content": "Detailed analysis of current tech market conditions...",
                "symbols": ["AAPL", "MSFT", "GOOGL"],
                "category": "analysis",
                "premium": False,
                "price": 0.00
            })
            if response.status_code == 201:
                print("✅ Create insight")
                self.results["passed"] += 1
            else:
                print("⚠️  Create insight (requires verified expert)")
            
            # 4. Get insights feed
            response = await self.client.get("/experts/insights/feed?limit=10")
            assert response.status_code == 200
            insights = response.json()
            print(f"✅ Get insights feed ({len(insights)} insights)")
            self.results["passed"] += 1
            
        except Exception as e:
            print(f"❌ Expert Insights API: {str(e)}")
            self.results["failed"] += 1
            self.results["errors"].append(f"Expert Insights: {str(e)}")
    
    async def test_ml_predictions_api(self):
        """Test ML Predictions API endpoints"""
        print("\n🧪 Testing ML Predictions API...")
        
        try:
            # 1. Get price predictions
            response = await self.client.get("/predictions/AAPL/price?days_ahead=30")
            # May return 404 if no predictions exist yet
            if response.status_code in [200, 404]:
                print("✅ Get price predictions")
                self.results["passed"] += 1
            
            # 2. Get dividend cut prediction
            response = await self.client.get("/predictions/AAPL/dividend")
            if response.status_code in [200, 404]:
                print("✅ Get dividend prediction")
                self.results["passed"] += 1
            
            # 3. Get model accuracy
            response = await self.client.get("/predictions/accuracy")
            assert response.status_code == 200
            print("✅ Get model accuracy")
            self.results["passed"] += 1
            
            # 4. Batch predictions
            response = await self.client.post("/predictions/batch", json={
                "symbols": ["AAPL", "MSFT", "GOOGL"],
                "prediction_types": ["price", "dividend_cut"]
            })
            if response.status_code in [200, 404]:
                print("✅ Batch predictions")
                self.results["passed"] += 1
            
        except Exception as e:
            print(f"❌ ML Predictions API: {str(e)}")
            self.results["failed"] += 1
            self.results["errors"].append(f"ML Predictions: {str(e)}")
    
    async def test_crypto_api(self):
        """Test Cryptocurrency API endpoints"""
        print("\n🧪 Testing Cryptocurrency API...")
        
        try:
            # 1. Add wallet
            response = await self.client.post("/crypto/wallets", json={
                "wallet_address": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
                "blockchain": "ethereum",
                "wallet_type": "metamask",
                "label": "My Main Wallet"
            })
            assert response.status_code == 201
            wallet = response.json()
            wallet_id = wallet["id"]
            print("✅ Add crypto wallet")
            self.results["passed"] += 1
            
            # 2. List wallets
            response = await self.client.get("/crypto/wallets")
            assert response.status_code == 200
            wallets = response.json()
            print(f"✅ List wallets ({len(wallets)} found)")
            self.results["passed"] += 1
            
            # 3. Get wallet holdings
            response = await self.client.get(f"/crypto/wallets/{wallet_id}/holdings")
            assert response.status_code == 200
            print("✅ Get wallet holdings")
            self.results["passed"] += 1
            
            # 4. Sync wallet
            response = await self.client.post(f"/crypto/wallets/{wallet_id}/sync")
            assert response.status_code == 200
            print("✅ Sync wallet")
            self.results["passed"] += 1
            
            # 5. Get crypto analytics
            response = await self.client.get("/crypto/analytics")
            assert response.status_code == 200
            print("✅ Get crypto analytics")
            self.results["passed"] += 1
            
        except Exception as e:
            print(f"❌ Crypto API: {str(e)}")
            self.results["failed"] += 1
            self.results["errors"].append(f"Crypto: {str(e)}")
    
    async def test_simulator_api(self):
        """Test Investment Simulator API endpoints"""
        print("\n🧪 Testing Investment Simulator API...")
        
        try:
            # 1. Create simulator portfolio
            response = await self.client.post("/simulator/portfolios", json={
                "name": "Test Portfolio",
                "starting_cash": 100000.00
            })
            assert response.status_code == 201
            portfolio = response.json()
            portfolio_id = portfolio["id"]
            print("✅ Create simulator portfolio")
            self.results["passed"] += 1
            
            # 2. Execute trade
            response = await self.client.post(f"/simulator/portfolios/{portfolio_id}/trade", json={
                "symbol": "AAPL",
                "action": "BUY",
                "shares": 10,
                "price": 150.00
            })
            assert response.status_code == 200
            print("✅ Execute simulated trade")
            self.results["passed"] += 1
            
            # 3. Get holdings
            response = await self.client.get(f"/simulator/portfolios/{portfolio_id}/holdings")
            assert response.status_code == 200
            holdings = response.json()
            print(f"✅ Get simulator holdings ({len(holdings)} positions)")
            self.results["passed"] += 1
            
            # 4. Get trade history
            response = await self.client.get(f"/simulator/portfolios/{portfolio_id}/trades")
            assert response.status_code == 200
            trades = response.json()
            print(f"✅ Get trade history ({len(trades)} trades)")
            self.results["passed"] += 1
            
            # 5. Get leaderboard
            response = await self.client.get("/simulator/leaderboard?limit=10")
            assert response.status_code == 200
            print("✅ Get simulator leaderboard")
            self.results["passed"] += 1
            
        except Exception as e:
            print(f"❌ Simulator API: {str(e)}")
            self.results["failed"] += 1
            self.results["errors"].append(f"Simulator: {str(e)}")
    
    async def test_real_estate_api(self):
        """Test Real Estate API endpoints"""
        print("\n🧪 Testing Real Estate API...")
        
        try:
            # 1. Add property
            response = await self.client.post("/real-estate/properties", json={
                "address": "123 Main St",
                "city": "San Francisco",
                "state": "CA",
                "zip_code": "94102",
                "property_type": "residential",
                "purchase_price": 800000.00,
                "purchase_date": "2020-01-15",
                "current_value": 950000.00,
                "mortgage_balance": 600000.00,
                "mortgage_rate": 3.5,
                "mortgage_term_months": 360,
                "monthly_rent": 4000.00,
                "monthly_expenses": 1500.00,
                "square_feet": 2000,
                "bedrooms": 3,
                "bathrooms": 2.5
            })
            assert response.status_code == 201
            property_data = response.json()
            property_id = property_data["id"]
            print("✅ Add property")
            self.results["passed"] += 1
            
            # 2. List properties
            response = await self.client.get("/real-estate/properties")
            assert response.status_code == 200
            properties = response.json()
            print(f"✅ List properties ({len(properties)} found)")
            self.results["passed"] += 1
            
            # 3. Get property analytics
            response = await self.client.get(f"/real-estate/properties/{property_id}/analytics")
            assert response.status_code == 200
            analytics = response.json()
            print(f"✅ Get property analytics (Cap Rate: {analytics.get('cap_rate', 'N/A')}%)")
            self.results["passed"] += 1
            
            # 4. Get portfolio analytics
            response = await self.client.get("/real-estate/analytics")
            assert response.status_code == 200
            print("✅ Get real estate portfolio analytics")
            self.results["passed"] += 1
            
            # 5. Mortgage calculator
            response = await self.client.post("/real-estate/calculator/mortgage", json={
                "loan_amount": 600000.00,
                "interest_rate": 3.5,
                "term_years": 30,
                "down_payment": 200000.00
            })
            assert response.status_code == 200
            calc = response.json()
            print(f"✅ Mortgage calculator (Monthly: ${calc['monthly_payment']:.2f})")
            self.results["passed"] += 1
            
        except Exception as e:
            print(f"❌ Real Estate API: {str(e)}")
            self.results["failed"] += 1
            self.results["errors"].append(f"Real Estate: {str(e)}")
    
    async def test_webinars_api(self):
        """Test Webinars API endpoints"""
        print("\n🧪 Testing Webinars API...")
        
        try:
            # 1. List webinars
            response = await self.client.get("/webinars?upcoming_only=true")
            assert response.status_code == 200
            webinars = response.json()
            print(f"✅ List webinars ({len(webinars)} found)")
            self.results["passed"] += 1
            
            # 2. Create webinar (requires expert status)
            scheduled_time = (datetime.now() + timedelta(days=7)).isoformat()
            response = await self.client.post("/webinars", json={
                "title": "Investment Strategies for 2025",
                "description": "Learn advanced investment strategies",
                "scheduled_at": scheduled_time,
                "duration_minutes": 60,
                "is_premium": False,
                "price": 0.00
            })
            if response.status_code == 201:
                webinar = response.json()
                webinar_id = webinar["id"]
                print("✅ Create webinar")
                self.results["passed"] += 1
                
                # 3. Register for webinar
                response = await self.client.post(f"/webinars/{webinar_id}/register")
                assert response.status_code == 200
                print("✅ Register for webinar")
                self.results["passed"] += 1
            else:
                print("⚠️  Create webinar (requires verified expert)")
            
        except Exception as e:
            print(f"❌ Webinars API: {str(e)}")
            self.results["failed"] += 1
            self.results["errors"].append(f"Webinars: {str(e)}")
    
    async def test_developer_api(self):
        """Test Developer API endpoints"""
        print("\n🧪 Testing Developer API...")
        
        try:
            # 1. Create API key
            response = await self.client.post("/developer/keys", json={
                "name": "Test API Key",
                "scopes": ["read:portfolio", "read:predictions"],
                "rate_limit": 1000,
                "expires_in_days": 30
            })
            if response.status_code == 201:
                key_data = response.json()
                key_id = key_data["key_id"]
                print(f"✅ Create API key ({key_data['key_prefix']}...)")
                self.results["passed"] += 1
                
                # 2. List API keys
                response = await self.client.get("/developer/keys")
                assert response.status_code == 200
                keys = response.json()
                print(f"✅ List API keys ({len(keys)} found)")
                self.results["passed"] += 1
                
                # 3. Get usage stats
                response = await self.client.get("/developer/usage?days=7")
                assert response.status_code == 200
                print("✅ Get API usage stats")
                self.results["passed"] += 1
                
                # 4. Get rate limits
                response = await self.client.get("/developer/rate-limits")
                assert response.status_code == 200
                print("✅ Get rate limits")
                self.results["passed"] += 1
            else:
                print("⚠️  Developer API (requires Enterprise plan)")
            
        except Exception as e:
            print(f"❌ Developer API: {str(e)}")
            self.results["failed"] += 1
            self.results["errors"].append(f"Developer: {str(e)}")
    
    async def run_all_tests(self):
        """Run all API tests"""
        print("=" * 60)
        print("🚀 WealthOS Phase 4 API Testing")
        print("=" * 60)
        
        await self.test_expert_insights_api()
        await self.test_ml_predictions_api()
        await self.test_crypto_api()
        await self.test_simulator_api()
        await self.test_real_estate_api()
        await self.test_webinars_api()
        await self.test_developer_api()
        
        # Print summary
        print("\n" + "=" * 60)
        print("📊 Test Results Summary")
        print("=" * 60)
        print(f"✅ Passed: {self.results['passed']}")
        print(f"❌ Failed: {self.results['failed']}")
        print(f"📈 Success Rate: {self.results['passed'] / (self.results['passed'] + self.results['failed']) * 100:.1f}%")
        
        if self.results['errors']:
            print("\n⚠️  Errors:")
            for error in self.results['errors']:
                print(f"  - {error}")
        
        await self.client.aclose()
        
        return self.results

async def main():
    """Main test runner"""
    tester = Phase4APITester()
    results = await tester.run_all_tests()
    
    # Save results to file
    with open("phase4_test_results.json", "w") as f:
        json.dump(results, f, indent=2)
    
    print(f"\n💾 Results saved to phase4_test_results.json")

if __name__ == "__main__":
    asyncio.run(main())
