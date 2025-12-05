from enum import Enum
import yfinance as yf
import requests
import pandas as pd
from dotenv import load_dotenv
import os
from typing import Dict, List, Any
from app.cache import cache

# Configure yfinance
# session = requests.Session()
# session.headers.update({
#     "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
# })

load_dotenv()

class Provider(str, Enum):
    YFINANCE = "yfinance"
    FMP = "fmp"
    EODHD = "eodhd"

CURRENT_PROVIDER = Provider(os.getenv("CURRENT_PROVIDER", "yfinance"))
FMP_KEY = os.getenv("FMP_KEY")
EODHD_KEY = os.getenv("EODHD_KEY")

class DataProvider:
    @staticmethod
    @cache(ttl=300) # 5 minutes for prices
    def get_price(ticker: str) -> Dict[str, Any]:
        ticker = ticker.upper()
        try:
            if CURRENT_PROVIDER == Provider.YFINANCE:
                stock = yf.Ticker(ticker)
                price = None
                
                # Try fetching from history first as it's more reliable than info
                try:
                    hist = stock.history(period="1d")
                    if not hist.empty:
                        price = hist["Close"].iloc[-1]
                except Exception as e:
                    print(f"yfinance history failed: {e}")

                # Fallback to info if history failed or didn't return data
                if price is None:
                    try:
                        info = stock.info
                        price = info.get("currentPrice")
                    except Exception as e:
                        print(f"yfinance info failed: {e}")
                
                if price is not None:
                    return {
                        "ticker": ticker, 
                        "price": round(float(price), 2), 
                        "source": "yfinance",
                        "timestamp": pd.Timestamp.now().isoformat()
                    }

            elif CURRENT_PROVIDER == Provider.FMP and FMP_KEY:
                url = f"https://financialmodelingprep.com/api/v3/quote/{ticker}?apikey={FMP_KEY}"
                resp = requests.get(url).json()
                if resp and len(resp) > 0:
                    return {
                        "ticker": ticker, 
                        "price": resp[0]["price"], 
                        "source": "fmp",
                        "timestamp": pd.Timestamp.now().isoformat()
                    }

            elif CURRENT_PROVIDER == Provider.EODHD and EODHD_KEY:
                url = f"https://eodhd.com/api/real-time/{ticker}.US?api_token={EODHD_KEY}&fmt=json"
                resp = requests.get(url).json()
                return {
                    "ticker": ticker, 
                    "price": resp.get("close"), 
                    "source": "eodhd",
                    "timestamp": pd.Timestamp.now().isoformat()
                }

            return {"ticker": ticker, "error": "Provider not configured or no data", "source": CURRENT_PROVIDER.value}

        except Exception as e:
            return {"ticker": ticker, "error": str(e), "source": CURRENT_PROVIDER.value}

    @staticmethod
    @cache(ttl=86400)  # 24 hours for historical
    def get_historical(ticker: str, days: int = 365) -> Dict[str, Any]:
        ticker = ticker.upper()
        try:
            if CURRENT_PROVIDER == Provider.YFINANCE:
                df = yf.Ticker(ticker).history(period=f"{days}d")
                df = df[["Open", "High", "Low", "Close", "Volume", "Dividends"]].round(2)
                return {"ticker": ticker, "data": df.reset_index().to_dict("records"), "source": "yfinance"}
            
            elif CURRENT_PROVIDER == Provider.FMP and FMP_KEY:
                url = f"https://financialmodelingprep.com/api/v3/historical-price-full/{ticker}?apikey={FMP_KEY}&limit={days}"
                resp = requests.get(url).json()
                if "historical" in resp:
                    df = pd.DataFrame(resp["historical"])
                    df["date"] = pd.to_datetime(df["date"])
                    df.set_index("date", inplace=True)
                    df = df[["open", "high", "low", "close", "volume"]].rename(columns=lambda x: x.capitalize())
                    df["Dividends"] = 0.0
                    return {"ticker": ticker, "data": df.reset_index().to_dict("records"), "source": "fmp"}

            elif CURRENT_PROVIDER == Provider.EODHD and EODHD_KEY:
                from_date = (pd.Timestamp.now() - pd.Timedelta(days=days)).strftime("%Y-%m-%d")
                url = f"https://eodhd.com/api/eod/{ticker}.US?from={from_date}&period=d&api_token={EODHD_KEY}&fmt=json"
                resp = requests.get(url).json()
                df = pd.DataFrame(resp)
                df["date"] = pd.to_datetime(df["date"])
                df.set_index("date", inplace=True)
                df = df[["open", "high", "low", "close", "adjusted_close", "volume"]].round(2)
                df.rename(columns={"adjusted_close": "Close"}, inplace=True)
                df["Dividends"] = 0.0
                return {"ticker": ticker, "data": df.reset_index().to_dict("records"), "source": "eodhd"}

            return {"ticker": ticker, "error": "Provider not configured or no data", "source": CURRENT_PROVIDER.value}

        except Exception as e:
            return {"ticker": ticker, "error": str(e), "source": CURRENT_PROVIDER.value}

    @staticmethod
    @cache(ttl=604800)  # 7 days for dividends
    def get_dividends(ticker: str, limit: int = 10) -> Dict[str, Any]:
        ticker = ticker.upper()
        try:
            if CURRENT_PROVIDER == Provider.YFINANCE:
                divs = yf.Ticker(ticker).dividends.tail(limit).reset_index()
                records = [{"date": str(row.Date), "amount": round(row.Dividends, 4)} for _, row in divs.iterrows()]
                return {"ticker": ticker, "dividends": records, "source": "yfinance"}
            
            elif CURRENT_PROVIDER == Provider.FMP and FMP_KEY:
                url = f"https://financialmodelingprep.com/api/v3/historical-price-full/stock_dividend/{ticker}?apikey={FMP_KEY}&limit={limit}"
                resp = requests.get(url).json()
                if "historicalDividend" in resp:
                    records = [{"date": d["exDivDate"], "amount": float(d["dividend"])} for d in resp["historicalDividend"][:limit] if d["dividend"]]
                    return {"ticker": ticker, "dividends": records, "source": "fmp"}

            elif CURRENT_PROVIDER == Provider.EODHD and EODHD_KEY:
                url = f"https://eodhd.com/api/div/{ticker}.US?api_token={EODHD_KEY}&fmt=json&limit={limit}"
                resp = requests.get(url).json()
                records = [{"date": d["date"], "amount": float(d["value"])} for d in resp[:limit]]
                return {"ticker": ticker, "dividends": records, "source": "eodhd"}

            return {"ticker": ticker, "error": "Provider not configured or no data", "source": CURRENT_PROVIDER.value}

        except Exception as e:
            return {"ticker": ticker, "error": str(e), "source": CURRENT_PROVIDER.value}
