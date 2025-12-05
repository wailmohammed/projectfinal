import yfinance as yf
import requests
import pandas as pd

print(f"yfinance version: {yf.__version__}")

try:
    print("Fetching AAPL...")
    ticker = yf.Ticker("AAPL")
    hist = ticker.history(period="1d")
    print(hist)
    print("Fetching info...")
    info = ticker.info
    print(f"Current Price: {info.get('currentPrice')}")
except Exception as e:
    print(f"Error: {e}")
