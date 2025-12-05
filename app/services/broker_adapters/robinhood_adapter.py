"""
Robinhood API Adapter (Unofficial)
Note: Uses unofficial/reverse-engineered API
Documentation: https://github.com/sanko/Robinhood (community docs)
"""
import aiohttp
from typing import List, Dict, Any, Optional
from .base_adapter import BrokerAdapter
from .rate_limiter import rate_limited, cached


class RobinhoodAdapter(BrokerAdapter):
    """
    Adapter for Robinhood (unofficial API)
    
    WARNING: This uses an unofficial API that may break at any time.
    Robinhood does not provide an official API for third-party apps.
    """
    
    BASE_URL = "https://api.robinhood.com"
    provider_id = "robinhood"
    
    def __init__(self, credentials: Dict[str, Any]):
        super().__init__(credentials)
        self.auth_token = credentials.get('authToken', '')
        # Robinhood requires OAuth token, not API key
    
    @rate_limited()
    async def test_connection(self) -> bool:
        """Test if auth token is valid"""
        try:
            headers = {'Authorization': f'Bearer {self.auth_token}'}
            
            async with aiohttp.ClientSession() as session:
                async with session.get(
                    f"{self.BASE_URL}/accounts/",
                    headers=headers
                ) as resp:
                    return resp.status == 200
        except Exception as e:
            print(f"Robinhood connection test failed: {e}")
            return False
    
    @rate_limited()
    @cached('get_holdings', ttl=60)
    async def get_holdings(self) -> List[Dict[str, Any]]:
        """Fetch current holdings from Robinhood"""
        try:
            headers = {'Authorization': f'Bearer {self.auth_token}'}
            
            async with aiohttp.ClientSession() as session:
                # Get positions
                async with session.get(
                    f"{self.BASE_URL}/positions/",
                    headers=headers,
                    params={'nonzero': 'true'}
                ) as resp:
                    if resp.status != 200:
                        print(f"Robinhood API error: {resp.status}")
                        return []
                    
                    data = await resp.json()
                    positions = data.get('results', [])
                    holdings = []
                    
                    for position in positions:
                        quantity = float(position.get('quantity', 0))
                        
                        if quantity <= 0:
                            continue
                        
                        # Get instrument details
                        instrument_url = position.get('instrument')
                        async with session.get(instrument_url, headers=headers) as inst_resp:
                            if inst_resp.status == 200:
                                instrument = await inst_resp.json()
                                symbol = instrument.get('symbol', 'UNKNOWN')
                                name = instrument.get('simple_name', symbol)
                            else:
                                symbol = 'UNKNOWN'
                                name = 'Unknown'
                        
                        # Get current quote
                        async with session.get(
                            f"{self.BASE_URL}/quotes/{symbol}/",
                            headers=headers
                        ) as quote_resp:
                            if quote_resp.status == 200:
                                quote = await quote_resp.json()
                                current_price = float(quote.get('last_trade_price', 0))
                            else:
                                current_price = 0
                        
                        avg_price = float(position.get('average_buy_price', 0))
                        
                        holding = self.format_holding(
                            symbol=symbol,
                            name=name,
                            shares=quantity,
                            avg_price=avg_price,
                            current_price=current_price,
                            asset_type='STOCK'
                        )
                        
                        holdings.append(holding)
                    
                    return holdings
        
        except Exception as e:
            print(f"Error fetching Robinhood holdings: {e}")
            return []
    
    async def get_transactions(self, start_date: Optional[str] = None, end_date: Optional[str] = None) -> List[Dict[str, Any]]:
        """Fetch transaction history - not implemented yet"""
        return []
    
    @rate_limited()
    async def get_account_info(self) -> Dict[str, Any]:
        """Get Robinhood account information"""
        try:
            headers = {'Authorization': f'Bearer {self.auth_token}'}
            
            async with aiohttp.ClientSession() as session:
                async with session.get(
                    f"{self.BASE_URL}/accounts/",
                    headers=headers
                ) as resp:
                    if resp.status != 200:
                        return {}
                    
                    data = await resp.json()
                    accounts = data.get('results', [])
                    
                    if not accounts:
                        return {}
                    
                    account = accounts[0]
                    
                    # Get portfolio value
                    portfolio_url = account.get('portfolio')
                    async with session.get(portfolio_url, headers=headers) as port_resp:
                        if port_resp.status == 200:
                            portfolio = await port_resp.json()
                            total_value = float(portfolio.get('equity', 0))
                        else:
                            total_value = 0
                    
                    return {
                        'cash': float(account.get('cash', 0)),
                        'totalValue': total_value,
                        'currency': 'USD',
                        'accountType': account.get('type', 'CASH')
                    }
        
        except Exception as e:
            print(f"Error fetching Robinhood account info: {e}")
            return {}
