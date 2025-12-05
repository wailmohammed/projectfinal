"""
Trading 212 API Adapter
Documentation: https://t212public-api-docs.redoc.ly/
"""
import aiohttp
from typing import List, Dict, Any, Optional
from .base_adapter import BrokerAdapter


class Trading212Adapter(BrokerAdapter):
    """Adapter for Trading 212 broker API"""
    
    BASE_URL = "https://live.trading212.com/api/v0"
    
    def __init__(self, credentials: Dict[str, Any]):
        super().__init__(credentials)
        self.api_key = credentials.get('apiKey', '')
        self.headers = {"Authorization": self.api_key}
    
    async def test_connection(self) -> bool:
        """Test if API key is valid by fetching account cash"""
        try:
            timeout = aiohttp.ClientTimeout(total=10)
            async with aiohttp.ClientSession(timeout=timeout) as session:
                async with session.get(
                    f"{self.BASE_URL}/equity/account/cash",
                    headers=self.headers
                ) as resp:
                    return resp.status == 200
        except Exception as e:
            print(f"Trading212 connection test failed: {e}")
            return False
    
    async def get_holdings(self) -> List[Dict[str, Any]]:
        """
        Fetch current portfolio holdings from Trading 212
        
        Returns list of holdings with symbol, shares, prices, etc.
        """
        try:
            timeout = aiohttp.ClientTimeout(total=30)
            async with aiohttp.ClientSession(timeout=timeout) as session:
                async with session.get(
                    f"{self.BASE_URL}/equity/portfolio",
                    headers=self.headers
                ) as resp:
                    if resp.status != 200:
                        print(f"Trading212 API error: {resp.status}")
                        return []
                    
                    data = await resp.json()
                    holdings = []
                    
                    for item in data:
                        # Clean ticker (remove _US_EQ suffix)
                        ticker = item['ticker']
                        if '_' in ticker:
                            ticker = ticker.split('_')[0]
                        
                        holding = self.format_holding(
                            symbol=ticker,
                            name=ticker,  # T212 doesn't provide company names
                            shares=item['quantity'],
                            avg_price=item['averagePrice'],
                            current_price=item['currentPrice'],
                            asset_type='STOCK'
                        )
                        
                        # Add T212-specific fields
                        holding['initialFillDate'] = item.get('initialFillDate')
                        holding['profitLoss'] = item.get('ppl', 0)
                        
                        holdings.append(holding)
                    
                    return holdings
                    
        except Exception as e:
            print(f"Error fetching Trading212 holdings: {e}")
            return []
    
    async def get_transactions(self, start_date: Optional[str] = None, end_date: Optional[str] = None) -> List[Dict[str, Any]]:
        """
        Fetch transaction history from Trading 212
        
        Args:
            start_date: Start date in YYYY-MM-DD format
            end_date: End date in YYYY-MM-DD format
        
        Returns list of transactions
        """
        try:
            # Build query parameters
            params = {}
            if start_date:
                params['from'] = start_date
            if end_date:
                params['to'] = end_date
            
            # Set default limit
            params['limit'] = 50
            
            timeout = aiohttp.ClientTimeout(total=30)
            async with aiohttp.ClientSession(timeout=timeout) as session:
                async with session.get(
                    f"{self.BASE_URL}/equity/history/orders",
                    headers=self.headers,
                    params=params
                ) as resp:
                    if resp.status != 200:
                        print(f"Trading212 transactions API error: {resp.status}")
                        return []
                    
                    data = await resp.json()
                    transactions = []
                    
                    for order in data.get('items', []):
                        if order.get('fillResult') != 'FILLED':
                            continue  # Skip unfilled orders
                        
                        ticker = order['ticker']
                        if '_' in ticker:
                            ticker = ticker.split('_')[0]
                        
                        # Determine transaction type (BUY or SELL)
                        tx_type = 'BUY' if order['filledQuantity'] > 0 else 'SELL'
                        
                        transaction = self.format_transaction(
                            date=order['dateExecuted'].split('T')[0],
                            symbol=ticker,
                            tx_type=tx_type,
                            shares=abs(order['filledQuantity']),
                            price=order['fillPrice'],
                            fees=0.0  # T212 doesn't charge commission
                        )
                        
                        transactions.append(transaction)
                    
                    return transactions
                    
        except Exception as e:
            print(f"Error fetching Trading212 transactions: {e}")
            return []
    
    async def get_account_info(self) -> Dict[str, Any]:
        """
        Get Trading 212 account information
        
        Returns account balance and metadata
        """
        try:
            timeout = aiohttp.ClientTimeout(total=10)
            async with aiohttp.ClientSession(timeout=timeout) as session:
                # Fetch cash balance
                async with session.get(
                    f"{self.BASE_URL}/equity/account/cash",
                    headers=self.headers
                ) as resp:
                    if resp.status != 200:
                        return {}
                    
                    cash_data = await resp.json()
                    
                    return {
                        'cash': cash_data.get('free', 0),
                        'totalValue': cash_data.get('result', 0),
                        'invested': cash_data.get('invested', 0),
                        'profitLoss': cash_data.get('ppl', 0),
                        'currency': 'USD',
                        'accountType': 'INVEST'
                    }
                    
        except Exception as e:
            print(f"Error fetching Trading212 account info: {e}")
            return {}
