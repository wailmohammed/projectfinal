"""
Credential encryption utilities
Encrypts API credentials before storing in database
"""
from cryptography.fernet import Fernet
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.backends import default_backend
import base64
import os
from typing import Dict, Any
import json


class CredentialEncryption:
    """
    Handles encryption/decryption of broker API credentials
    Uses Fernet (symmetric encryption) with a key derived from environment variable
    """
    
    def __init__(self, master_key: str = None):
        """
        Initialize encryption with master key
        
        Args:
            master_key: Master encryption key (from environment variable)
                       If None, will try to get from BROKER_ENCRYPTION_KEY env var
        """
        if master_key is None:
            master_key = os.getenv('BROKER_ENCRYPTION_KEY')
        
        if not master_key:
            # Generate a random key for development
            # WARNING: In production, this MUST be a persistent key from env var
            print("⚠️  WARNING: No BROKER_ENCRYPTION_KEY found. Using temporary key.")
            print("⚠️  Set BROKER_ENCRYPTION_KEY environment variable in production!")
            master_key = Fernet.generate_key().decode()
        
        # Derive encryption key from master key
        self._cipher = self._create_cipher(master_key)
    
    def _create_cipher(self, master_key: str) -> Fernet:
        """
        Create Fernet cipher from master key
        
        Args:
            master_key: Master key string
        
        Returns:
            Fernet cipher instance
        """
        # Use PBKDF2 to derive a proper key from the master key
        kdf = PBKDF2HMAC(
            algorithm=hashes.SHA256(),
            length=32,
            salt=b'wealthos_broker_salt',  # Static salt (OK for this use case)
            iterations=100000,
            backend=default_backend()
        )
        
        key = base64.urlsafe_b64encode(kdf.derive(master_key.encode()))
        return Fernet(key)
    
    def encrypt_credentials(self, credentials: Dict[str, Any]) -> str:
        """
        Encrypt credentials dictionary
        
        Args:
            credentials: Dictionary of API credentials
        
        Returns:
            Encrypted credentials as base64 string
        """
        try:
            # Convert to JSON string
            json_str = json.dumps(credentials)
            
            # Encrypt
            encrypted = self._cipher.encrypt(json_str.encode())
            
            # Return as base64 string
            return base64.b64encode(encrypted).decode()
        
        except Exception as e:
            print(f"Error encrypting credentials: {e}")
            raise
    
    def decrypt_credentials(self, encrypted_credentials: str) -> Dict[str, Any]:
        """
        Decrypt credentials string
        
        Args:
            encrypted_credentials: Base64 encrypted credentials string
        
        Returns:
            Decrypted credentials dictionary
        """
        try:
            # Decode from base64
            encrypted = base64.b64decode(encrypted_credentials.encode())
            
            # Decrypt
            decrypted = self._cipher.decrypt(encrypted)
            
            # Parse JSON
            return json.loads(decrypted.decode())
        
        except Exception as e:
            print(f"Error decrypting credentials: {e}")
            raise
    
    def mask_credentials(self, credentials: Dict[str, Any]) -> Dict[str, Any]:
        """
        Mask sensitive credential values for logging/display
        
        Args:
            credentials: Credentials dictionary
        
        Returns:
            Masked credentials (safe to log)
        """
        masked = {}
        
        for key, value in credentials.items():
            if isinstance(value, str) and len(value) > 8:
                # Show first 4 and last 4 characters
                masked[key] = f"{value[:4]}...{value[-4:]}"
            elif isinstance(value, str):
                masked[key] = "***"
            else:
                masked[key] = "***"
        
        return masked


# Global instance
encryption = CredentialEncryption()


def encrypt_credentials(credentials: Dict[str, Any]) -> str:
    """
    Convenience function to encrypt credentials
    
    Args:
        credentials: Credentials dictionary
    
    Returns:
        Encrypted credentials string
    """
    return encryption.encrypt_credentials(credentials)


def decrypt_credentials(encrypted_credentials: str) -> Dict[str, Any]:
    """
    Convenience function to decrypt credentials
    
    Args:
        encrypted_credentials: Encrypted credentials string
    
    Returns:
        Decrypted credentials dictionary
    """
    return encryption.decrypt_credentials(encrypted_credentials)


def mask_credentials(credentials: Dict[str, Any]) -> Dict[str, Any]:
    """
    Convenience function to mask credentials for logging
    
    Args:
        credentials: Credentials dictionary
    
    Returns:
        Masked credentials (safe to log)
    """
    return encryption.mask_credentials(credentials)
