"""
Broker adapter factory and utilities
"""
from typing import Dict, Any
from .base_adapter import BrokerAdapter
from .trading212_adapter import Trading212Adapter
from .binance_adapter import BinanceAdapter
from .coinbase_adapter import CoinbaseAdapter
from .kraken_adapter import KrakenAdapter
from .ibkr_adapter import IBKRAdapter
from .robinhood_adapter import RobinhoodAdapter
from .encryption import encrypt_credentials, decrypt_credentials, mask_credentials
from .rate_limiter import rate_limiter

def get_adapter(provider_id: str, credentials: Dict[str, Any]) -> BrokerAdapter:
    """
    Factory function to get the appropriate broker adapter
    
    Args:
        provider_id: Broker provider ID (e.g., 'trading212', 'binance')
        credentials: API credentials dictionary
    
    Returns:
        BrokerAdapter instance for the specified provider
    
    Raises:
        ValueError: If provider_id is not supported
    """
    adapters = {
        'trading212': Trading212Adapter,
        'binance': BinanceAdapter,
        'coinbase': CoinbaseAdapter,
        'kraken': KrakenAdapter,
        'ibkr': IBKRAdapter,
        'robinhood': RobinhoodAdapter,
    }
    
    adapter_class = adapters.get(provider_id.lower())
    
    if not adapter_class:
        raise ValueError(f"Unsupported broker provider: {provider_id}. Supported: {list(adapters.keys())}")
    
    return adapter_class(credentials)


__all__ = [
    'BrokerAdapter',
    'Trading212Adapter',
    'BinanceAdapter',
    'CoinbaseAdapter',
    'KrakenAdapter',
    'IBKRAdapter',
    'RobinhoodAdapter',
    'get_adapter',
    'encrypt_credentials',
    'decrypt_credentials',
    'mask_credentials',
    'rate_limiter'
]
