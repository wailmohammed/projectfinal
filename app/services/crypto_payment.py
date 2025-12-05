"""
Cryptocurrency Payment Verification Service

Handles blockchain transaction verification for multiple cryptocurrencies:
- Bitcoin (BTC)
- Ethereum (ETH)
- USDT (TRC20 on Tron)
- BNB (Binance Smart Chain)
- Dogecoin (DOGE)
"""

import os
import requests
from typing import Optional, Dict, Any
from datetime import datetime, timedelta

class CryptoPaymentService:
    """Service for verifying cryptocurrency payments"""
    
    def __init__(self):
        # API Keys
        self.blockchain_api_key = os.getenv('BLOCKCHAIN_COM_API_KEY', '')
        self.etherscan_api_key = os.getenv('ETHERSCAN_API_KEY', '')
        self.trongrid_api_key = os.getenv('TRONGRID_API_KEY', '')
        self.bscscan_api_key = os.getenv('BSCSCAN_API_KEY', '')
        self.blockcypher_api_key = os.getenv('BLOCKCYPHER_API_KEY', '')
        
        # API endpoints
        self.blockchain_api = "https://blockchain.info"
        self.etherscan_api = "https://api.etherscan.io/api"
        self.trongrid_api = "https://api.trongrid.io"
        self.bscscan_api = "https://api.bscscan.com/api"
        self.blockcypher_api = "https://api.blockcypher.com/v1"
        
        # Confirmation requirements
        self.btc_confirmations_required = 3
        self.eth_confirmations_required = 12
        self.usdt_confirmations_required = 19  # Tron network
        self.bnb_confirmations_required = 15   # BSC network
        self.doge_confirmations_required = 6   # Dogecoin
    
    def verify_bitcoin_transaction(
        self, 
        tx_hash: str, 
        expected_address: str, 
        expected_amount_btc: float
    ) -> Dict[str, Any]:
        """
        Verify a Bitcoin transaction
        
        Args:
            tx_hash: Transaction hash to verify
            expected_address: Expected receiving address
            expected_amount_btc: Expected amount in BTC
            
        Returns:
            Dict with verification status and details
        """
        try:
            # Get transaction details from Blockchain.com
            url = f"{self.blockchain_api}/rawtx/{tx_hash}"
            response = requests.get(url, timeout=10)
            
            if response.status_code != 200:
                return {
                    "verified": False,
                    "error": "Transaction not found",
                    "status": "not_found"
                }
            
            tx_data = response.json()
            
            # Check if transaction is confirmed
            confirmations = tx_data.get('block_height', 0)
            current_height = self._get_btc_block_height()
            actual_confirmations = current_height - confirmations + 1 if confirmations > 0 else 0
            
            # Find output to our address
            outputs = tx_data.get('out', [])
            amount_received = 0
            address_found = False
            
            for output in outputs:
                if output.get('addr') == expected_address:
                    address_found = True
                    # Amount is in satoshis, convert to BTC
                    amount_received = output.get('value', 0) / 100000000
                    break
            
            if not address_found:
                return {
                    "verified": False,
                    "error": "Address not found in transaction outputs",
                    "status": "invalid_address"
                }
            
            # Check amount (allow 1% tolerance for fees)
            amount_match = abs(amount_received - expected_amount_btc) <= (expected_amount_btc * 0.01)
            
            if not amount_match:
                return {
                    "verified": False,
                    "error": f"Amount mismatch. Expected: {expected_amount_btc} BTC, Received: {amount_received} BTC",
                    "status": "invalid_amount",
                    "expected": expected_amount_btc,
                    "received": amount_received
                }
            
            # Check confirmations
            is_confirmed = actual_confirmations >= self.btc_confirmations_required
            
            return {
                "verified": is_confirmed,
                "confirmations": actual_confirmations,
                "required_confirmations": self.btc_confirmations_required,
                "amount": amount_received,
                "status": "confirmed" if is_confirmed else "pending",
                "tx_hash": tx_hash,
                "timestamp": tx_data.get('time', 0)
            }
            
        except Exception as e:
            return {
                "verified": False,
                "error": str(e),
                "status": "error"
            }
    
    def verify_ethereum_transaction(
        self, 
        tx_hash: str, 
        expected_address: str, 
        expected_amount_eth: float
    ) -> Dict[str, Any]:
        """
        Verify an Ethereum transaction
        
        Args:
            tx_hash: Transaction hash to verify
            expected_address: Expected receiving address
            expected_amount_eth: Expected amount in ETH
            
        Returns:
            Dict with verification status and details
        """
        try:
            # Get transaction details from Etherscan
            params = {
                'module': 'proxy',
                'action': 'eth_getTransactionByHash',
                'txhash': tx_hash,
                'apikey': self.etherscan_api_key
            }
            
            response = requests.get(self.etherscan_api, params=params, timeout=10)
            
            if response.status_code != 200:
                return {
                    "verified": False,
                    "error": "Failed to fetch transaction",
                    "status": "error"
                }
            
            data = response.json()
            
            if data.get('error'):
                return {
                    "verified": False,
                    "error": data['error']['message'],
                    "status": "not_found"
                }
            
            tx_data = data.get('result')
            
            if not tx_data:
                return {
                    "verified": False,
                    "error": "Transaction not found",
                    "status": "not_found"
                }
            
            # Check recipient address
            to_address = tx_data.get('to', '').lower()
            if to_address != expected_address.lower():
                return {
                    "verified": False,
                    "error": f"Address mismatch. Expected: {expected_address}, Got: {to_address}",
                    "status": "invalid_address"
                }
            
            # Convert value from Wei to ETH
            value_wei = int(tx_data.get('value', '0x0'), 16)
            amount_received = value_wei / 1e18
            
            # Check amount (allow 1% tolerance)
            amount_match = abs(amount_received - expected_amount_eth) <= (expected_amount_eth * 0.01)
            
            if not amount_match:
                return {
                    "verified": False,
                    "error": f"Amount mismatch. Expected: {expected_amount_eth} ETH, Received: {amount_received} ETH",
                    "status": "invalid_amount",
                    "expected": expected_amount_eth,
                    "received": amount_received
                }
            
            # Get transaction receipt for confirmation status
            receipt_params = {
                'module': 'proxy',
                'action': 'eth_getTransactionReceipt',
                'txhash': tx_hash,
                'apikey': self.etherscan_api_key
            }
            
            receipt_response = requests.get(self.etherscan_api, params=receipt_params, timeout=10)
            receipt_data = receipt_response.json().get('result', {})
            
            # Check if transaction is successful
            status = receipt_data.get('status', '0x0')
            if status != '0x1':
                return {
                    "verified": False,
                    "error": "Transaction failed on blockchain",
                    "status": "failed"
                }
            
            # Get current block number
            block_params = {
                'module': 'proxy',
                'action': 'eth_blockNumber',
                'apikey': self.etherscan_api_key
            }
            
            block_response = requests.get(self.etherscan_api, params=block_params, timeout=10)
            current_block = int(block_response.json().get('result', '0x0'), 16)
            
            tx_block = int(receipt_data.get('blockNumber', '0x0'), 16)
            confirmations = current_block - tx_block + 1 if tx_block > 0 else 0
            
            is_confirmed = confirmations >= self.eth_confirmations_required
            
            return {
                "verified": is_confirmed,
                "confirmations": confirmations,
                "required_confirmations": self.eth_confirmations_required,
                "amount": amount_received,
                "status": "confirmed" if is_confirmed else "pending",
                "tx_hash": tx_hash,
                "gas_used": int(receipt_data.get('gasUsed', '0x0'), 16)
            }
            
        except Exception as e:
            return {
                "verified": False,
                "error": str(e),
                "status": "error"
            }
    
    def verify_usdt_trc20_transaction(
        self,
        tx_hash: str,
        expected_address: str,
        expected_amount_usdt: float
    ) -> Dict[str, Any]:
        """
        Verify a USDT TRC20 transaction on Tron network
        
        Args:
            tx_hash: Transaction hash to verify
            expected_address: Expected receiving address
            expected_amount_usdt: Expected amount in USDT
            
        Returns:
            Dict with verification status and details
        """
        try:
            # Get transaction info from TronGrid
            url = f"{self.trongrid_api}/wallet/gettransactionbyid"
            headers = {"TRON-PRO-API-KEY": self.trongrid_api_key} if self.trongrid_api_key else {}
            payload = {"value": tx_hash}
            
            response = requests.post(url, json=payload, headers=headers, timeout=10)
            
            if response.status_code != 200:
                return {
                    "verified": False,
                    "error": "Transaction not found",
                    "status": "not_found"
                }
            
            tx_data = response.json()
            
            # Check if transaction exists
            if not tx_data or 'txID' not in tx_data:
                return {
                    "verified": False,
                    "error": "Transaction not found",
                    "status": "not_found"
                }
            
            # Get transaction info for confirmations
            info_url = f"{self.trongrid_api}/wallet/gettransactioninfobyid"
            info_response = requests.post(info_url, json=payload, headers=headers, timeout=10)
            info_data = info_response.json()
            
            # Check confirmations
            block_number = info_data.get('blockNumber', 0)
            if block_number == 0:
                confirmations = 0
            else:
                # Get current block
                current_block_url = f"{self.trongrid_api}/wallet/getnowblock"
                current_response = requests.post(current_block_url, headers=headers, timeout=10)
                current_block = current_response.json().get('block_header', {}).get('raw_data', {}).get('number', 0)
                confirmations = current_block - block_number + 1 if current_block > 0 else 0
            
            # Parse contract data for USDT transfer
            contract_data = tx_data.get('raw_data', {}).get('contract', [{}])[0]
            parameter = contract_data.get('parameter', {}).get('value', {})
            
            # Check if it's a TRC20 transfer
            if contract_data.get('type') != 'TriggerSmartContract':
                return {
                    "verified": False,
                    "error": "Not a TRC20 transaction",
                    "status": "invalid_type"
                }
            
            # Decode transfer data
            data = parameter.get('data', '')
            if not data.startswith('a9059cbb'):  # transfer method signature
                return {
                    "verified": False,
                    "error": "Not a transfer transaction",
                    "status": "invalid_type"
                }
            
            # Extract amount from data (last 64 chars)
            if len(data) < 136:
                return {
                    "verified": False,
                    "error": "Invalid transaction data",
                    "status": "invalid_data"
                }
            
            amount_hex = data[72:136]
            
            # Convert hex amount to USDT (6 decimals)
            amount_received = int(amount_hex, 16) / 1e6
            
            # Check amount (allow 1% tolerance)
            amount_match = abs(amount_received - expected_amount_usdt) <= (expected_amount_usdt * 0.01)
            
            if not amount_match:
                return {
                    "verified": False,
                    "error": f"Amount mismatch. Expected: {expected_amount_usdt} USDT, Received: {amount_received} USDT",
                    "status": "invalid_amount",
                    "expected": expected_amount_usdt,
                    "received": amount_received
                }
            
            is_confirmed = confirmations >= self.usdt_confirmations_required
            
            return {
                "verified": is_confirmed,
                "confirmations": confirmations,
                "required_confirmations": self.usdt_confirmations_required,
                "amount": amount_received,
                "status": "confirmed" if is_confirmed else "pending",
                "tx_hash": tx_hash,
                "network": "TRC20"
            }
            
        except Exception as e:
            return {
                "verified": False,
                "error": str(e),
                "status": "error"
            }
    
    def verify_bnb_transaction(
        self,
        tx_hash: str,
        expected_address: str,
        expected_amount_bnb: float
    ) -> Dict[str, Any]:
        """
        Verify a BNB transaction on Binance Smart Chain
        
        Args:
            tx_hash: Transaction hash to verify
            expected_address: Expected receiving address
            expected_amount_bnb: Expected amount in BNB
            
        Returns:
            Dict with verification status and details
        """
        try:
            # Get transaction details from BscScan
            params = {
                'module': 'proxy',
                'action': 'eth_getTransactionByHash',
                'txhash': tx_hash,
                'apikey': self.bscscan_api_key
            }
            
            response = requests.get(self.bscscan_api, params=params, timeout=10)
            
            if response.status_code != 200:
                return {
                    "verified": False,
                    "error": "Failed to fetch transaction",
                    "status": "error"
                }
            
            data = response.json()
            
            if data.get('error'):
                return {
                    "verified": False,
                    "error": data['error']['message'],
                    "status": "not_found"
                }
            
            tx_data = data.get('result')
            
            if not tx_data:
                return {
                    "verified": False,
                    "error": "Transaction not found",
                    "status": "not_found"
                }
            
            # Check recipient address
            to_address = tx_data.get('to', '').lower()
            if to_address != expected_address.lower():
                return {
                    "verified": False,
                    "error": f"Address mismatch. Expected: {expected_address}, Got: {to_address}",
                    "status": "invalid_address"
                }
            
            # Convert value from Wei to BNB
            value_wei = int(tx_data.get('value', '0x0'), 16)
            amount_received = value_wei / 1e18
            
            # Check amount (allow 1% tolerance)
            amount_match = abs(amount_received - expected_amount_bnb) <= (expected_amount_bnb * 0.01)
            
            if not amount_match:
                return {
                    "verified": False,
                    "error": f"Amount mismatch. Expected: {expected_amount_bnb} BNB, Received: {amount_received} BNB",
                    "status": "invalid_amount",
                    "expected": expected_amount_bnb,
                    "received": amount_received
                }
            
            # Get transaction receipt
            receipt_params = {
                'module': 'proxy',
                'action': 'eth_getTransactionReceipt',
                'txhash': tx_hash,
                'apikey': self.bscscan_api_key
            }
            
            receipt_response = requests.get(self.bscscan_api, params=receipt_params, timeout=10)
            receipt_data = receipt_response.json().get('result', {})
            
            # Check transaction status
            status = receipt_data.get('status', '0x0')
            if status != '0x1':
                return {
                    "verified": False,
                    "error": "Transaction failed on blockchain",
                    "status": "failed"
                }
            
            # Get confirmations
            block_params = {
                'module': 'proxy',
                'action': 'eth_blockNumber',
                'apikey': self.bscscan_api_key
            }
            
            block_response = requests.get(self.bscscan_api, params=block_params, timeout=10)
            current_block = int(block_response.json().get('result', '0x0'), 16)
            
            tx_block = int(receipt_data.get('blockNumber', '0x0'), 16)
            confirmations = current_block - tx_block + 1 if tx_block > 0 else 0
            
            is_confirmed = confirmations >= self.bnb_confirmations_required
            
            return {
                "verified": is_confirmed,
                "confirmations": confirmations,
                "required_confirmations": self.bnb_confirmations_required,
                "amount": amount_received,
                "status": "confirmed" if is_confirmed else "pending",
                "tx_hash": tx_hash,
                "network": "BSC"
            }
            
        except Exception as e:
            return {
                "verified": False,
                "error": str(e),
                "status": "error"
            }
    
    def verify_dogecoin_transaction(
        self,
        tx_hash: str,
        expected_address: str,
        expected_amount_doge: float
    ) -> Dict[str, Any]:
        """
        Verify a Dogecoin transaction
        
        Args:
            tx_hash: Transaction hash to verify
            expected_address: Expected receiving address
            expected_amount_doge: Expected amount in DOGE
            
        Returns:
            Dict with verification status and details
        """
        try:
            # Get transaction details from BlockCypher
            url = f"{self.blockcypher_api}/doge/main/txs/{tx_hash}"
            params = {'token': self.blockcypher_api_key} if self.blockcypher_api_key else {}
            
            response = requests.get(url, params=params, timeout=10)
            
            if response.status_code != 200:
                return {
                    "verified": False,
                    "error": "Transaction not found",
                    "status": "not_found"
                }
            
            tx_data = response.json()
            
            # Find output to our address
            outputs = tx_data.get('outputs', [])
            amount_received = 0
            address_found = False
            
            for output in outputs:
                addresses = output.get('addresses', [])
                if expected_address in addresses:
                    address_found = True
                    # Amount is in satoshis, convert to DOGE
                    amount_received = output.get('value', 0) / 100000000
                    break
            
            if not address_found:
                return {
                    "verified": False,
                    "error": "Address not found in transaction outputs",
                    "status": "invalid_address"
                }
            
            # Check amount (allow 1% tolerance)
            amount_match = abs(amount_received - expected_amount_doge) <= (expected_amount_doge * 0.01)
            
            if not amount_match:
                return {
                    "verified": False,
                    "error": f"Amount mismatch. Expected: {expected_amount_doge} DOGE, Received: {amount_received} DOGE",
                    "status": "invalid_amount",
                    "expected": expected_amount_doge,
                    "received": amount_received
                }
            
            # Get confirmations
            confirmations = tx_data.get('confirmations', 0)
            is_confirmed = confirmations >= self.doge_confirmations_required
            
            return {
                "verified": is_confirmed,
                "confirmations": confirmations,
                "required_confirmations": self.doge_confirmations_required,
                "amount": amount_received,
                "status": "confirmed" if is_confirmed else "pending",
                "tx_hash": tx_hash,
                "block_height": tx_data.get('block_height', 0)
            }
            
        except Exception as e:
            return {
                "verified": False,
                "error": str(e),
                "status": "error"
            }
    
    def _get_btc_block_height(self) -> int:
        """Get current Bitcoin block height"""
        try:
            url = f"{self.blockchain_api}/latestblock"
            response = requests.get(url, timeout=10)
            return response.json().get('height', 0)
        except:
            return 0
    
    def estimate_confirmation_time(self, currency: str, confirmations: int) -> int:
        """
        Estimate time until confirmation in seconds
        
        Args:
            currency: 'BTC', 'ETH', 'USDT', 'BNB', or 'DOGE'
            confirmations: Current number of confirmations
            
        Returns:
            Estimated seconds until fully confirmed
        """
        confirmation_times = {
            'BTC': (self.btc_confirmations_required, 600),  # 10 minutes
            'ETH': (self.eth_confirmations_required, 12),   # 12 seconds
            'USDT': (self.usdt_confirmations_required, 3),  # 3 seconds (Tron)
            'BNB': (self.bnb_confirmations_required, 3),    # 3 seconds (BSC)
            'DOGE': (self.doge_confirmations_required, 60)  # 1 minute
        }
        
        if currency not in confirmation_times:
            return 0
        
        required, avg_block_time = confirmation_times[currency]
        remaining = max(0, required - confirmations)
        return remaining * avg_block_time
    
    def get_payment_status_message(self, verification_result: Dict[str, Any]) -> str:
        """Get user-friendly status message"""
        status = verification_result.get('status')
        
        if status == 'confirmed':
            return "Payment confirmed! Your plan will be upgraded shortly."
        elif status == 'pending':
            confirmations = verification_result.get('confirmations', 0)
            required = verification_result.get('required_confirmations', 0)
            return f"Payment detected! Waiting for confirmations ({confirmations}/{required})..."
        elif status == 'not_found':
            return "Transaction not found. Please check the transaction hash."
        elif status == 'invalid_address':
            return "Payment sent to wrong address. Please contact support."
        elif status == 'invalid_amount':
            return "Payment amount incorrect. Please contact support."
        elif status == 'failed':
            return "Transaction failed on blockchain. Please try again."
        else:
            return "Error verifying payment. Please contact support."


# Singleton instance
payment_service = CryptoPaymentService()
