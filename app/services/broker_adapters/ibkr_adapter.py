"""
Interactive Brokers (IBKR) API Adapter
Note: IBKR requires Client Portal Gateway to be running locally
Documentation: https://interactivebrokers.github.io/cpwebapi/
"""
import aiohttp
from typing import List, Dict, Any, Optional
from .base_adapter import BrokerAdapter
from .rate_limiter import rate_limited, cached


class IBKRAdapter(BrokerAdapter):
    """
    Adapter for Interactive Brokers Client Portal API
    
    IMPORTANT: Requires IBKR Client Portal Gateway to be running locally
    Download from: https://www.interactivebrokers.com/en/trading/ibkr-api.php
    """
    
    BASE_URL = "https://localhost:5000/v1/api"  # Default gateway URL
    provider_id = "ibkr"
    
    def __init__(self, credentials: Dict[str, Any]):
        super().__init__(credentials)
        # IBKR uses session-based auth, no API keys needed
        # User must be logged in via Client Portal Gateway
        self.account_id = credentials.get('accountId', '')
    
    @rate_limited()
    async def test_connection(self) -> bool:
        """Test if Client Portal Gateway is accessible"""
        try:
            async with aiohttp.ClientSession() as session:
                # Disable SSL verification for localhost
                async with session.get(
                    f"{self.BASE_URL}/iserver/auth/status",
                    ssl=False
                ) as resp:
                    if resp.status == 200:
                        data = await resp.json()
                        return data.get('authenticated', False)
                    return False
        except Exception as e:
            print(f"IBKR connection test failed: {e}")
            print("Make sure Client Portal Gateway is running!")
            return False
    
    @rate_limited()
    @cached('get_holdings', ttl=60)
    async def get_holdings(self) -> List[Dict[str, Any]]:
        """Fetch current holdings from IBKR"""
        try:
            async with aiohttp.ClientSession() as session:
                # Get portfolio positions
                async with session.get(
                    f"{self.BASE_URL}/portfolio/{self.account_id}/positions/0",
                    ssl=False
                ) as resp:
                    if resp.status != 200:
                        print(f"IBKR API error: {resp.status}")
                        return []
                    
                    positions = await resp.json()
                    holdings = []
                    
                    for position in positions:
                        if position.get('position', 0) == 0:
                            continue
                        
                        holding = self.format_holding(
                            symbol=position.get('ticker', position.get('contractDesc', 'UNKNOWN')),
                            name=position.get('contractDesc', ''),
                            shares=abs(float(position.get('position', 0))),
                            avg_price=float(position.get('avgCost', 0)),
                            current_price=float(position.get('mktPrice', 0)),
                            asset_type='STOCK'  # Could be STOCK, OPTION, FUTURE, etc.
                        )
                        
                        # Add IBKR-specific fields
                        holding['unrealizedPnL'] = float(position.get('unrealizedPnL', 0))
                        holding['realizedPnL'] = float(position.get('realizedPnL', 0))
                        
                        holdings.append(holding)
                    
                    return holdings
        
        except Exception as e:
            print(f"Error fetching IBKR holdings: {e}")
            return []
    
    async def get_transactions(self, start_date: Optional[str] = None, end_date: Optional[str] = None) -> List[Dict[str, Any]]:
        """Fetch transaction history - not implemented yet"""
        return []
    
    @rate_limited()
    async def get_account_info(self) -> Dict[str, Any]:
        """Get IBKR account information"""
        try:
            async with aiohttp.ClientSession() as session:
                async with session.get(
                    f"{self.BASE_URL}/portfolio/{self.account_id}/summary",
                    ssl=False
                ) as resp:
                    if resp.status != 200:
                        return {}
                    
                    summary = await resp.json()
                    
                    # Extract relevant fields
                    cash = 0
                    total_value = 0
                    
                    for item in summary:
                        if item.get('key') == 'totalcashvalue':
                            cash = float(item.get('value', 0))
                        elif item.get('key') == 'netliquidation':
                            total_value = float(item.get('value', 0))
                    
                    return {
                        'cash': cash,
                        'totalValue': total_value,
                        'currency': 'USD',
                        'accountType': 'MARGIN'
                    }
        
        except Exception as e:
            print(f"Error fetching IBKR account info: {e}")
            return {}
