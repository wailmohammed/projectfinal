from fastapi import FastAPI, Query, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from app.data_provider import DataProvider, CURRENT_PROVIDER
from app.cache import cache
from app.routes.payments import router as payments_router
from app.routes.oauth import router as oauth_router
from app.routes.analytics import router as analytics_router
from app.websocket import websocket_endpoint
from dotenv import load_dotenv
import uvicorn
from typing import Optional

load_dotenv()

app = FastAPI(title="WealthOS API", version="5.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include payment routes
app.include_router(payments_router)

# Include OAuth routes
app.include_router(oauth_router)

# Include analytics routes
app.include_router(analytics_router)

# Include enhancements API
try:
    from app.api.enhancements import router as enhancements_router
    app.include_router(enhancements_router)
except ImportError:
    print("Enhancements API not available")

# Include security routes
from app.routes.security import router as security_router
app.include_router(security_router)

# Include broker integration routes
from app.routes.brokers import router as brokers_router
app.include_router(brokers_router)

# Security Headers Middleware
@app.middleware("http")
async def add_security_headers(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    return response

# WebSocket endpoint for real-time updates
@app.websocket("/ws")
async def websocket_route(websocket: WebSocket, token: str = None):
    """WebSocket endpoint for real-time updates"""
    await websocket_endpoint(websocket, token)

@app.get("/")
async def root():
    return {"message": "WealthOS API Live!", "provider": CURRENT_PROVIDER.value, "docs": "/docs"}

@app.get("/health")
async def health():
    return cache.health()

@app.get("/api/price/{ticker}")
async def api_price(ticker: str):
    return DataProvider.get_price(ticker)

@app.get("/api/historical/{ticker}")
async def api_historical(ticker: str, days: Optional[int] = Query(365, ge=1, le=7300)):
    return DataProvider.get_historical(ticker, days)

@app.get("/api/dividends/{ticker}")
async def api_dividends(ticker: str, limit: Optional[int] = Query(10, ge=1, le=50)):
    return DataProvider.get_dividends(ticker, limit)

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
