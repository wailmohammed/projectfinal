import requests
import json
import os

BASE_URL = "http://127.0.0.1:8000"

def test_connect():
    print("Testing /api/brokers/connect...")
    try:
        payload = {
            "provider_id": "trading212",
            "credentials": {
                "apiKey": "test_key_123"
            }
        }
        response = requests.post(f"{BASE_URL}/api/brokers/connect", json=payload)
        print(f"Status: {response.status_code}")
        print(f"Response: {response.text}")
    except Exception as e:
        print(f"Error: {e}")

def test_sync():
    print("\nTesting /api/brokers/sync-secure...")
    try:
        # First get encrypted credentials
        payload = {
            "provider_id": "trading212",
            "credentials": {
                "apiKey": "test_key_123"
            }
        }
        connect_res = requests.post(f"{BASE_URL}/api/brokers/connect", json=payload)
        if connect_res.status_code != 200:
            print("Connect failed, skipping sync test")
            return

        encrypted_creds = connect_res.json().get("encrypted_credentials")
        
        sync_payload = {
            "provider_id": "trading212",
            "encrypted_credentials": encrypted_creds,
            "user_id": "test_user_123"
        }
        response = requests.post(f"{BASE_URL}/api/brokers/sync-secure", json=sync_payload)
        print(f"Status: {response.status_code}")
        print(f"Response: {response.text}")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    test_connect()
    test_sync()
