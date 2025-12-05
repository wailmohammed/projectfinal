"""
Binance API Adapter
Documentation: https://binance-docs.github.io/apidocs/spot/en/
"""
import aiohttp
import hmac
import hashlib
import time
from typing import List, Dict, Any, Optional
from .base_adapter import BrokerAdapter


class BinanceAdapter(BrokerAdapter):
    """Adapter for Binance cryptocurrency exchange API"""
    
    BASE_URL = "https://api.binance.com"
    
    def __init__(self, credentials: Dict[str, Any]):
        super().__init__(credentials)
        self.api_key = credentials.get('apiKey', '')
        self.api_secret = credentials.get('apiSecret', '')
    
    def _sign_request(self, params: dict) -> str:
        """
        Generate HMAC SHA256 signature for Binance API requests
        
        Args:
            params: Request parameters dictionary
        
        Returns:
            Hexadecimal signature string
        """
        query_string = '&'.join([f"{k}={v}" for k, v in sorted(params.items())])
        signature = hmac.new(
            self.api_secret.encode('utf-8'),
            query_string.encode('utf-8'),
            hashlib.sha256
        ).hexdigest()
        return signature
    
    async def test_connection(self) -> bool:
        """Test if API credentials are valid"""
        try:
            params = {'timestamp': int(time.time() * 1000)}
            params['signature'] = self._sign_request(params)
            
            timeout = aiohttp.ClientTimeout(total=10)
            async with aiohttp.ClientSession(timeout=timeout) as session:
                headers = {"X-MBX-APIKEY": self.api_key}
                async with session.get(
                    f"{self.BASE_URL}/api/v3/account",
                    headers=headers,
                    params=params
                ) as resp:
                    return resp.status == 200
        except Exception as e:
            print(f"Binance connection test failed: {e}")
            return False
    
    async def get_holdings(self) -> List[Dict[str, Any]]:
        """
        Fetch current cryptocurrency holdings from Binance
        
        Returns list of crypto balances with current prices
        """
        try:
            # 1. Get account balances
            params = {'timestamp': int(time.time() * 1000)}
            params['signature'] = self._sign_request(params)
            
            timeout = aiohttp.ClientTimeout(total=10)
            async with aiohttp.ClientSession(timeout=timeout) as session:
                headers = {"X-MBX-APIKEY": self.api_key}
                
                # Fetch account info
                async with session.get(
                    f"{self.BASE_URL}/api/v3/account",
                    headers=headers,
                    params=params
                ) as resp:
                    if resp.status != 200:
                        print(f"Binance API error: {resp.status}")
                        return []
                    
                    account_data = await resp.json()
                    balances = account_data.get('balances', [])
                    
                    # 2. Fetch current prices for all symbols
                    async with session.get(f"{self.BASE_URL}/api/v3/ticker/price") as price_resp:
                        if price_resp.status != 200:
                            return []
                        
                        prices_data = await price_resp.json()
                        # Create price lookup dict
                        prices = {item['symbol']: float(item['price']) for item in prices_data}
                    
                    # 3. Process holdings
                    holdings = []
                    
                    for balance in balances:
                        asset = balance['asset']
                        free = float(balance['free'])
                        locked = float(balance['locked'])
                        total = free + locked
                        
                        # Skip zero balances
                        if total <= 0:
                            continue
                        
                        # Get current price in USDT
                        symbol_usdt = f"{asset}USDT"
                        current_price = prices.get(symbol_usdt, 0)
                        
                        # For stablecoins, price is 1
                        if asset in ['USDT', 'BUSD', 'USDC']:
                            current_price = 1.0
                        
                        # Skip if we can't get price
                        if current_price == 0:
                            continue
                        
                        holding = self.format_holding(
                            symbol=asset,
                            name=asset,  # Binance doesn't provide full names
                            shares=total,
                            avg_price=0,  # Need to calculate from trade history
                            current_price=current_price,
                            asset_type='CRYPTO'
                        )
                        
                        # Add Binance-specific fields
                        holding['free'] = free
                        holding['locked'] = locked
                        
                        holdings.append(holding)
                    
                    return holdings
                    
        except Exception as e:
            print(f"Error fetching Binance holdings: {e}")
            return []
    
    async def get_transactions(self, start_date: Optional[str] = None, end_date: Optional[str] = None) -> List[Dict[str, Any]]:
        """
        Fetch trade history from Binance
        
        Note: This is complex as Binance requires fetching trades per symbol.
        For now, returns empty list. Full implementation would need to:
        1. Get all trading pairs user has traded
        2. Fetch trades for each pair
        3. Aggregate and format
        
        Args:
            start_date: Start date in YYYY-MM-DD format
            end_date: End date in YYYY-MM-DD format
        
        Returns list of transactions
        """
        # TODO: Implement full transaction history
        # This requires iterating through all symbols and fetching myTrades endpoint
        # For now, return empty to avoid rate limiting
        return []
    
    async def get_account_info(self) -> Dict[str, Any]:
        """
        Get Binance account information
        
        Returns account balances and metadata
        """
        try:
            params = {'timestamp': int(time.time() * 1000)}
            params['signature'] = self._sign_request(params)
            
            timeout = aiohttp.ClientTimeout(total=10)
            async with aiohttp.ClientSession(timeout=timeout) as session:
                headers = {"X-MBX-APIKEY": self.api_key}
                
                async with session.get(
                    f"{self.BASE_URL}/api/v3/account",
                    headers=headers,
                    params=params
                ) as resp:
                    if resp.status != 200:
                        return {}
                    
                    data = await resp.json()
                    
                    # Calculate total value in USDT
                    # Fetch current prices
                    async with session.get(f"{self.BASE_URL}/api/v3/ticker/price") as price_resp:
                        if price_resp.status != 200:
                            return {}
                        
                        prices_data = await price_resp.json()
                        prices = {item['symbol']: float(item['price']) for item in prices_data}
                    
                    total_value_usdt = 0
                    for balance in data.get('balances', []):
                        asset = balance['asset']
                        total = float(balance['free']) + float(balance['locked'])
                        
                        if total <= 0:
                            continue
                        
                        # Get price in USDT
                        if asset in ['USDT', 'BUSD', 'USDC']:
                            price = 1.0
                        else:
                            price = prices.get(f"{asset}USDT", 0)
                        
                        total_value_usdt += total * price
                    
                    return {
                        'cash': 0,  # Crypto doesn't have "cash"
                        'totalValue': total_value_usdt,
                        'currency': 'USDT',
                        'accountType': 'SPOT',
                        'canTrade': data.get('canTrade', False),
                        'canWithdraw': data.get('canWithdraw', False),
                        'canDeposit': data.get('canDeposit', False)
                    }
                    
        except Exception as e:
            print(f"Error fetching Binance account info: {e}")
            return {}
