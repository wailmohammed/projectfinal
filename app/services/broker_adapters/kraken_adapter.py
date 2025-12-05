"""
Kraken API Adapter
Documentation: https://docs.kraken.com/rest/
"""
import aiohttp
import hmac
import hashlib
import base64
import time
import urllib.parse
from typing import List, Dict, Any, Optional
from .base_adapter import BrokerAdapter
from .rate_limiter import rate_limited, cached


class KrakenAdapter(BrokerAdapter):
    """Adapter for Kraken cryptocurrency exchange API"""
    
    BASE_URL = "https://api.kraken.com"
    provider_id = "kraken"
    
    def __init__(self, credentials: Dict[str, Any]):
        super().__init__(credentials)
        self.api_key = credentials.get('apiKey', '')
        self.api_secret = credentials.get('apiSecret', '')
    
    def _generate_signature(self, url_path: str, data: dict, nonce: str) -> str:
        """Generate API-Sign header for Kraken"""
        postdata = urllib.parse.urlencode(data)
        encoded = (nonce + postdata).encode()
        message = url_path.encode() + hashlib.sha256(encoded).digest()
        
        signature = hmac.new(
            base64.b64decode(self.api_secret),
            message,
            hashlib.sha512
        )
        
        return base64.b64encode(signature.digest()).decode()
    
    @rate_limited()
    async def test_connection(self) -> bool:
        """Test if API credentials are valid"""
        try:
            nonce = str(int(time.time() * 1000))
            url_path = '/0/private/Balance'
            data = {'nonce': nonce}
            
            headers = {
                'API-Key': self.api_key,
                'API-Sign': self._generate_signature(url_path, data, nonce)
            }
            
            async with aiohttp.ClientSession() as session:
                async with session.post(
                    f"{self.BASE_URL}{url_path}",
                    headers=headers,
                    data=data
                ) as resp:
                    if resp.status == 200:
                        result = await resp.json()
                        return len(result.get('error', [])) == 0
                    return False
        except Exception as e:
            print(f"Kraken connection test failed: {e}")
            return False
    
    @rate_limited()
    @cached('get_holdings', ttl=60)
    async def get_holdings(self) -> List[Dict[str, Any]]:
        """Fetch current cryptocurrency holdings from Kraken"""
        try:
            nonce = str(int(time.time() * 1000))
            url_path = '/0/private/Balance'
            data = {'nonce': nonce}
            
            headers = {
                'API-Key': self.api_key,
                'API-Sign': self._generate_signature(url_path, data, nonce)
            }
            
            async with aiohttp.ClientSession() as session:
                # Get balances
                async with session.post(
                    f"{self.BASE_URL}{url_path}",
                    headers=headers,
                    data=data
                ) as resp:
                    if resp.status != 200:
                        return []
                    
                    balance_data = await resp.json()
                    
                    if balance_data.get('error'):
                        print(f"Kraken error: {balance_data['error']}")
                        return []
                    
                    balances = balance_data.get('result', {})
                    
                    # Get current prices
                    async with session.get(f"{self.BASE_URL}/0/public/Ticker") as price_resp:
                        if price_resp.status != 200:
                            return []
                        
                        price_data = await price_resp.json()
                        prices = price_data.get('result', {})
                    
                    holdings = []
                    
                    for asset, balance in balances.items():
                        balance_float = float(balance)
                        
                        if balance_float <= 0:
                            continue
                        
                        # Clean asset name (remove X prefix for crypto)
                        clean_asset = asset[1:] if asset.startswith('X') else asset
                        
                        # Try to find price
                        price_pair = f"{asset}ZUSD"  # Try with USD
                        current_price = 0
                        
                        if price_pair in prices:
                            current_price = float(prices[price_pair]['c'][0])
                        
                        holding = self.format_holding(
                            symbol=clean_asset,
                            name=clean_asset,
                            shares=balance_float,
                            avg_price=0,
                            current_price=current_price,
                            asset_type='CRYPTO'
                        )
                        
                        holdings.append(holding)
                    
                    return holdings
        
        except Exception as e:
            print(f"Error fetching Kraken holdings: {e}")
            return []
    
    async def get_transactions(self, start_date: Optional[str] = None, end_date: Optional[str] = None) -> List[Dict[str, Any]]:
        """Fetch transaction history - not implemented yet"""
        return []
    
    @rate_limited()
    async def get_account_info(self) -> Dict[str, Any]:
        """Get Kraken account information"""
        try:
            nonce = str(int(time.time() * 1000))
            url_path = '/0/private/TradeBalance'
            data = {'nonce': nonce, 'asset': 'ZUSD'}
            
            headers = {
                'API-Key': self.api_key,
                'API-Sign': self._generate_signature(url_path, data, nonce)
            }
            
            async with aiohttp.ClientSession() as session:
                async with session.post(
                    f"{self.BASE_URL}{url_path}",
                    headers=headers,
                    data=data
                ) as resp:
                    if resp.status != 200:
                        return {}
                    
                    result = await resp.json()
                    
                    if result.get('error'):
                        return {}
                    
                    trade_balance = result.get('result', {})
                    
                    return {
                        'cash': float(trade_balance.get('eb', 0)),  # Equivalent balance
                        'totalValue': float(trade_balance.get('tb', 0)),  # Trade balance
                        'currency': 'USD',
                        'accountType': 'SPOT'
                    }
        
        except Exception as e:
            print(f"Error fetching Kraken account info: {e}")
            return {}
