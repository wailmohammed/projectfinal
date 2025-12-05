"""
Base adapter interface for broker integrations.
All broker adapters must inherit from this class.
"""
from abc import ABC, abstractmethod
from typing import List, Dict, Any, Optional
from datetime import datetime


class BrokerAdapter(ABC):
    """Abstract base class for all broker adapters"""
    
    def __init__(self, credentials: Dict[str, Any]):
        """
        Initialize adapter with API credentials
        
        Args:
            credentials: Dictionary containing API keys/secrets
                        Format varies by broker (apiKey, apiSecret, etc.)
        """
        self.credentials = credentials
    
    @abstractmethod
    async def test_connection(self) -> bool:
        """
        Test if the provided credentials are valid
        
        Returns:
            bool: True if connection successful, False otherwise
        """
        pass
    
    @abstractmethod
    async def get_holdings(self) -> List[Dict[str, Any]]:
        """
        Fetch current portfolio holdings from the broker
        
        Returns:
            List of holdings, each containing:
            - symbol: str (ticker/asset symbol)
            - name: str (asset name)
            - shares: float (quantity owned)
            - avgPrice: float (average purchase price)
            - currentPrice: float (current market price)
            - value: float (total value)
            - assetType: str ('STOCK', 'ETF', 'CRYPTO', etc.)
        """
        pass
    
    @abstractmethod
    async def get_transactions(self, start_date: Optional[str] = None, end_date: Optional[str] = None) -> List[Dict[str, Any]]:
        """
        Fetch transaction history from the broker
        
        Args:
            start_date: Optional start date (ISO format: YYYY-MM-DD)
            end_date: Optional end date (ISO format: YYYY-MM-DD)
        
        Returns:
            List of transactions, each containing:
            - date: str (ISO format)
            - symbol: str
            - type: str ('BUY', 'SELL', 'DIVIDEND', etc.)
            - shares: float
            - price: float
            - total: float
            - fees: float
        """
        pass
    
    @abstractmethod
    async def get_account_info(self) -> Dict[str, Any]:
        """
        Get account balance and general information
        
        Returns:
            Dictionary containing:
            - cash: float (available cash balance)
            - totalValue: float (total account value)
            - currency: str (account currency)
            - accountType: str (e.g., 'INVEST', 'ISA', 'MARGIN')
        """
        pass
    
    def format_holding(self, symbol: str, name: str, shares: float, avg_price: float, 
                      current_price: float, asset_type: str = 'STOCK') -> Dict[str, Any]:
        """
        Helper method to format holding data consistently
        
        Args:
            symbol: Asset symbol/ticker
            name: Asset name
            shares: Quantity owned
            avg_price: Average purchase price
            current_price: Current market price
            asset_type: Type of asset (STOCK, ETF, CRYPTO, etc.)
        
        Returns:
            Formatted holding dictionary
        """
        return {
            'symbol': symbol.upper(),
            'name': name,
            'shares': float(shares),
            'avgPrice': float(avg_price),
            'currentPrice': float(current_price),
            'value': float(shares) * float(current_price),
            'assetType': asset_type,
            'gainLoss': (float(current_price) - float(avg_price)) * float(shares),
            'gainLossPercent': ((float(current_price) - float(avg_price)) / float(avg_price) * 100) if avg_price > 0 else 0
        }
    
    def format_transaction(self, date: str, symbol: str, tx_type: str, shares: float,
                          price: float, fees: float = 0.0) -> Dict[str, Any]:
        """
        Helper method to format transaction data consistently
        
        Args:
            date: Transaction date (ISO format)
            symbol: Asset symbol
            tx_type: Transaction type (BUY, SELL, DIVIDEND, etc.)
            shares: Quantity
            price: Price per share
            fees: Transaction fees
        
        Returns:
            Formatted transaction dictionary
        """
        total = float(shares) * float(price)
        return {
            'date': date,
            'symbol': symbol.upper(),
            'type': tx_type.upper(),
            'shares': float(shares),
            'price': float(price),
            'total': total,
            'fees': float(fees),
            'netTotal': total + float(fees) if tx_type.upper() == 'BUY' else total - float(fees)
        }
