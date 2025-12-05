"""
Coinbase API Adapter
Documentation: https://docs.cloud.coinbase.com/
"""
import aiohttp
import hmac
import hashlib
import time
from typing import List, Dict, Any, Optional
from .base_adapter import BrokerAdapter
from .rate_limiter import rate_limited, cached


class CoinbaseAdapter(BrokerAdapter):
    """Adapter for Coinbase cryptocurrency exchange API"""
    
    BASE_URL = "https://api.coinbase.com"
    provider_id = "coinbase"
    
    def __init__(self, credentials: Dict[str, Any]):
        super().__init__(credentials)
        self.api_key = credentials.get('apiKey', '')
        self.api_secret = credentials.get('apiSecret', '')
    
    def _generate_signature(self, timestamp: str, method: str, path: str, body: str = '') -> str:
        """Generate CB-ACCESS-SIGN header"""
        message = timestamp + method + path + body
        signature = hmac.new(
            self.api_secret.encode(),
            message.encode(),
            hashlib.sha256
        ).hexdigest()
        return signature
    
    @rate_limited()
    async def test_connection(self) -> bool:
        """Test if API credentials are valid"""
        try:
            timestamp = str(int(time.time()))
            path = '/v2/accounts'
            signature = self._generate_signature(timestamp, 'GET', path)
            
            headers = {
                'CB-ACCESS-KEY': self.api_key,
                'CB-ACCESS-SIGN': signature,
                'CB-ACCESS-TIMESTAMP': timestamp,
                'CB-VERSION': '2023-12-01'
            }
            
            async with aiohttp.ClientSession() as session:
                async with session.get(
                    f"{self.BASE_URL}{path}",
                    headers=headers
                ) as resp:
                    return resp.status == 200
        except Exception as e:
            print(f"Coinbase connection test failed: {e}")
            return False
    
    @rate_limited()
    @cached('get_holdings', ttl=60)
    async def get_holdings(self) -> List[Dict[str, Any]]:
        """Fetch current cryptocurrency holdings from Coinbase"""
        try:
            timestamp = str(int(time.time()))
            path = '/v2/accounts'
            signature = self._generate_signature(timestamp, 'GET', path)
            
            headers = {
                'CB-ACCESS-KEY': self.api_key,
                'CB-ACCESS-SIGN': signature,
                'CB-ACCESS-TIMESTAMP': timestamp,
                'CB-VERSION': '2023-12-01'
            }
            
            async with aiohttp.ClientSession() as session:
                async with session.get(
                    f"{self.BASE_URL}{path}",
                    headers=headers
                ) as resp:
                    if resp.status != 200:
                        print(f"Coinbase API error: {resp.status}")
                        return []
                    
                    data = await resp.json()
                    holdings = []
                    
                    for account in data.get('data', []):
                        balance = float(account['balance']['amount'])
                        
                        if balance <= 0:
                            continue
                        
                        currency = account['balance']['currency']
                        
                        # Get current price
                        price_path = f"/v2/prices/{currency}-USD/spot"
                        price_sig = self._generate_signature(timestamp, 'GET', price_path)
                        price_headers = {
                            'CB-ACCESS-KEY': self.api_key,
                            'CB-ACCESS-SIGN': price_sig,
                            'CB-ACCESS-TIMESTAMP': timestamp,
                            'CB-VERSION': '2023-12-01'
                        }
                        
                        async with session.get(
                            f"{self.BASE_URL}{price_path}",
                            headers=price_headers
                        ) as price_resp:
                            if price_resp.status == 200:
                                price_data = await price_resp.json()
                                current_price = float(price_data['data']['amount'])
                            else:
                                current_price = 0
                        
                        holding = self.format_holding(
                            symbol=currency,
                            name=account['name'],
                            shares=balance,
                            avg_price=0,  # Coinbase doesn't provide this
                            current_price=current_price,
                            asset_type='CRYPTO'
                        )
                        
                        holdings.append(holding)
                    
                    return holdings
        
        except Exception as e:
            print(f"Error fetching Coinbase holdings: {e}")
            return []
    
    async def get_transactions(self, start_date: Optional[str] = None, end_date: Optional[str] = None) -> List[Dict[str, Any]]:
        """Fetch transaction history - not implemented yet"""
        return []
    
    @rate_limited()
    async def get_account_info(self) -> Dict[str, Any]:
        """Get Coinbase account information"""
        try:
            timestamp = str(int(time.time()))
            path = '/v2/user'
            signature = self._generate_signature(timestamp, 'GET', path)
            
            headers = {
                'CB-ACCESS-KEY': self.api_key,
                'CB-ACCESS-SIGN': signature,
                'CB-ACCESS-TIMESTAMP': timestamp,
                'CB-VERSION': '2023-12-01'
            }
            
            async with aiohttp.ClientSession() as session:
                async with session.get(
                    f"{self.BASE_URL}{path}",
                    headers=headers
                ) as resp:
                    if resp.status != 200:
                        return {}
                    
                    data = await resp.json()
                    
                    return {
                        'cash': 0,
                        'totalValue': 0,  # Calculate from holdings
                        'currency': 'USD',
                        'accountType': 'CRYPTO',
                        'username': data.get('data', {}).get('name', '')
                    }
        
        except Exception as e:
            print(f"Error fetching Coinbase account info: {e}")
            return {}
