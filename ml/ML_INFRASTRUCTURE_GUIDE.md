# WealthOS Phase 4: ML Infrastructure Setup Guide

## Overview
This guide covers setting up the machine learning infrastructure for Phase 4 premium features.

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   ML Infrastructure                      │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  ┌──────────────┐    ┌──────────────┐   ┌───────────┐ │
│  │  Data Lake   │───▶│ Feature Store│──▶│  Training │ │
│  │  (S3/GCS)    │    │  (Feast)     │   │  Pipeline │ │
│  └──────────────┘    └──────────────┘   └─────┬─────┘ │
│                                                 │        │
│                                                 ▼        │
│  ┌──────────────┐    ┌──────────────┐   ┌───────────┐ │
│  │  Inference   │◀───│Model Registry│◀──│  MLflow   │ │
│  │     API      │    │  (MLflow)    │   │  Tracking │ │
│  └──────────────┘    └──────────────┘   └───────────┘ │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

## Phase 3-4: ML Infrastructure (Months 3-4)

### Month 3: Infrastructure Setup

#### Week 1-2: Cloud Infrastructure

**1. Provision GPU Instances**
```bash
# AWS EC2 GPU instance (p3.2xlarge recommended)
aws ec2 run-instances \
  --image-id ami-xxxxxxxxx \
  --instance-type p3.2xlarge \
  --key-name your-key \
  --security-groups ml-training \
  --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=WealthOS-ML-Training}]'

# Or Google Cloud Platform
gcloud compute instances create wealthos-ml-training \
  --zone=us-central1-a \
  --machine-type=n1-standard-8 \
  --accelerator=type=nvidia-tesla-v100,count=1 \
  --image-family=pytorch-latest-gpu \
  --image-project=deeplearning-platform-release
```

**2. Install ML Stack**
```bash
# SSH into GPU instance
ssh -i your-key.pem ubuntu@your-gpu-instance

# Install CUDA and cuDNN
sudo apt-get update
sudo apt-get install -y cuda-11-8 libcudnn8

# Install Python ML libraries
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118
pip install tensorflow transformers scikit-learn pandas numpy

# Install MLflow
pip install mlflow
mlflow server --host 0.0.0.0 --port 5000

# Install Kubeflow (optional, for production)
kubectl apply -k "github.com/kubeflow/manifests/example?ref=v1.7.0"
```

**3. Set Up Feature Store (Feast)**
```bash
# Install Feast
pip install feast

# Initialize Feast project
feast init wealthos_features
cd wealthos_features

# Configure feature store
cat > feature_store.yaml <<EOF
project: wealthos
registry: s3://wealthos-ml/registry.db
provider: aws
online_store:
  type: redis
  connection_string: "redis://your-redis-host:6379"
offline_store:
  type: file
EOF
```

#### Week 3-4: Data Pipeline

**1. Historical Data Collection**
```python
# scripts/collect_training_data.py
import yfinance as yf
import pandas as pd
from datetime import datetime, timedelta

def collect_stock_data(symbols, years=10):
    """Collect historical stock data for training"""
    end_date = datetime.now()
    start_date = end_date - timedelta(days=years*365)
    
    all_data = []
    for symbol in symbols:
        print(f"Collecting data for {symbol}...")
        stock = yf.Ticker(symbol)
        
        # Price data
        hist = stock.history(start=start_date, end=end_date)
        
        # Fundamentals
        info = stock.info
        
        # Combine
        data = {
            'symbol': symbol,
            'date': hist.index,
            'open': hist['Open'],
            'high': hist['High'],
            'low': hist['Low'],
            'close': hist['Close'],
            'volume': hist['Volume'],
            'market_cap': info.get('marketCap'),
            'pe_ratio': info.get('trailingPE'),
            'dividend_yield': info.get('dividendYield'),
            # Add more features...
        }
        
        df = pd.DataFrame(data)
        all_data.append(df)
    
    return pd.concat(all_data, ignore_index=True)

# Collect data for S&P 500
sp500_symbols = pd.read_html('https://en.wikipedia.org/wiki/List_of_S%26P_500_companies')[0]['Symbol'].tolist()
training_data = collect_stock_data(sp500_symbols[:100])  # Start with 100 stocks
training_data.to_parquet('s3://wealthos-ml/training_data/stocks.parquet')
```

**2. Feature Engineering**
```python
# ml/features.py
import pandas as pd
import numpy as np

def engineer_features(df):
    """Create features for ML models"""
    
    # Technical indicators
    df['sma_20'] = df['close'].rolling(window=20).mean()
    df['sma_50'] = df['close'].rolling(window=50).mean()
    df['rsi'] = calculate_rsi(df['close'])
    df['macd'] = calculate_macd(df['close'])
    
    # Price momentum
    df['return_1d'] = df['close'].pct_change(1)
    df['return_5d'] = df['close'].pct_change(5)
    df['return_20d'] = df['close'].pct_change(20)
    
    # Volatility
    df['volatility_20d'] = df['return_1d'].rolling(window=20).std()
    
    # Volume indicators
    df['volume_sma_20'] = df['volume'].rolling(window=20).mean()
    df['volume_ratio'] = df['volume'] / df['volume_sma_20']
    
    # Fundamental ratios
    df['pe_normalized'] = (df['pe_ratio'] - df['pe_ratio'].mean()) / df['pe_ratio'].std()
    
    return df

def calculate_rsi(prices, period=14):
    """Calculate Relative Strength Index"""
    delta = prices.diff()
    gain = (delta.where(delta > 0, 0)).rolling(window=period).mean()
    loss = (-delta.where(delta < 0, 0)).rolling(window=period).mean()
    rs = gain / loss
    return 100 - (100 / (1 + rs))

def calculate_macd(prices, fast=12, slow=26, signal=9):
    """Calculate MACD"""
    ema_fast = prices.ewm(span=fast).mean()
    ema_slow = prices.ewm(span=slow).mean()
    macd = ema_fast - ema_slow
    signal_line = macd.ewm(span=signal).mean()
    return macd - signal_line
```

### Month 4: Model Training

#### Week 1-2: Price Prediction Model

**1. LSTM Model**
```python
# ml/models/price_prediction.py
import torch
import torch.nn as nn
import mlflow

class StockPriceLSTM(nn.Module):
    def __init__(self, input_size, hidden_size=128, num_layers=2, dropout=0.2):
        super().__init__()
        self.lstm = nn.LSTM(
            input_size=input_size,
            hidden_size=hidden_size,
            num_layers=num_layers,
            dropout=dropout,
            batch_first=True
        )
        self.fc = nn.Linear(hidden_size, 1)
    
    def forward(self, x):
        lstm_out, _ = self.lstm(x)
        predictions = self.fc(lstm_out[:, -1, :])
        return predictions

def train_price_model(train_loader, val_loader, epochs=100):
    """Train price prediction model"""
    
    # Initialize model
    model = StockPriceLSTM(input_size=20)  # 20 features
    optimizer = torch.optim.Adam(model.parameters(), lr=0.001)
    criterion = nn.MSELoss()
    
    # MLflow tracking
    with mlflow.start_run():
        mlflow.log_params({
            "model_type": "LSTM",
            "hidden_size": 128,
            "num_layers": 2,
            "epochs": epochs
        })
        
        for epoch in range(epochs):
            model.train()
            train_loss = 0
            
            for batch_x, batch_y in train_loader:
                optimizer.zero_grad()
                predictions = model(batch_x)
                loss = criterion(predictions, batch_y)
                loss.backward()
                optimizer.step()
                train_loss += loss.item()
            
            # Validation
            model.eval()
            val_loss = 0
            with torch.no_grad():
                for batch_x, batch_y in val_loader:
                    predictions = model(batch_x)
                    val_loss += criterion(predictions, batch_y).item()
            
            # Log metrics
            mlflow.log_metrics({
                "train_loss": train_loss / len(train_loader),
                "val_loss": val_loss / len(val_loader)
            }, step=epoch)
        
        # Save model
        mlflow.pytorch.log_model(model, "price_prediction_model")
    
    return model
```

**2. Dividend Cut Prediction**
```python
# ml/models/dividend_prediction.py
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, precision_score, recall_score
import mlflow

def train_dividend_model(X_train, y_train, X_val, y_val):
    """Train dividend cut prediction model"""
    
    with mlflow.start_run():
        # Train Random Forest
        model = RandomForestClassifier(
            n_estimators=200,
            max_depth=10,
            min_samples_split=5,
            random_state=42
        )
        
        model.fit(X_train, y_train)
        
        # Evaluate
        y_pred = model.predict(X_val)
        accuracy = accuracy_score(y_val, y_pred)
        precision = precision_score(y_val, y_pred)
        recall = recall_score(y_val, y_pred)
        
        # Log metrics
        mlflow.log_metrics({
            "accuracy": accuracy,
            "precision": precision,
            "recall": recall
        })
        
        # Log model
        mlflow.sklearn.log_model(model, "dividend_cut_model")
        
        print(f"Model Accuracy: {accuracy:.2%}")
        print(f"Precision: {precision:.2%}")
        print(f"Recall: {recall:.2%}")
    
    return model
```

#### Week 3-4: Model Deployment

**1. Inference API**
```python
# ml/inference_api.py
from fastapi import FastAPI, HTTPException
import mlflow.pyfunc
import torch
import numpy as np

app = FastAPI()

# Load models
price_model = mlflow.pyfunc.load_model("models:/price_prediction/production")
dividend_model = mlflow.pyfunc.load_model("models:/dividend_cut/production")

@app.post("/predict/price")
async def predict_price(symbol: str, features: list):
    """Predict stock price"""
    try:
        # Prepare input
        input_data = np.array(features).reshape(1, -1, len(features[0]))
        
        # Make prediction
        prediction = price_model.predict(input_data)
        
        return {
            "symbol": symbol,
            "predicted_price": float(prediction[0]),
            "confidence": 0.85,  # Calculate from model uncertainty
            "model_version": "v1.0"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/predict/dividend-cut")
async def predict_dividend_cut(symbol: str, features: dict):
    """Predict dividend cut probability"""
    try:
        # Prepare features
        feature_vector = [
            features['payout_ratio'],
            features['debt_to_equity'],
            features['free_cash_flow'],
            features['dividend_growth_rate'],
            # ... more features
        ]
        
        # Make prediction
        probability = dividend_model.predict_proba([feature_vector])[0][1]
        
        return {
            "symbol": symbol,
            "cut_probability": float(probability),
            "confidence": 0.90,
            "model_version": "v1.0"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
```

**2. Deployment Script**
```bash
#!/bin/bash
# deploy_ml_models.sh

# Build Docker image
docker build -t wealthos-ml-inference:latest -f ml/Dockerfile .

# Push to registry
docker tag wealthos-ml-inference:latest your-registry/wealthos-ml-inference:latest
docker push your-registry/wealthos-ml-inference:latest

# Deploy to Kubernetes
kubectl apply -f ml/k8s/deployment.yaml

# Verify deployment
kubectl get pods -l app=ml-inference
kubectl logs -l app=ml-inference
```

## Monitoring & Maintenance

### Model Monitoring
```python
# ml/monitoring.py
import mlflow
from datetime import datetime

def log_prediction(symbol, prediction_type, predicted_value, actual_value=None):
    """Log prediction for monitoring"""
    
    with mlflow.start_run():
        mlflow.log_params({
            "symbol": symbol,
            "prediction_type": prediction_type,
            "timestamp": datetime.now().isoformat()
        })
        
        mlflow.log_metrics({
            "predicted_value": predicted_value,
            "actual_value": actual_value if actual_value else 0
        })
        
        if actual_value:
            error = abs(predicted_value - actual_value) / actual_value
            mlflow.log_metric("prediction_error", error)
```

### Retraining Pipeline
```python
# ml/retrain.py
import schedule
import time

def retrain_models():
    """Retrain models with latest data"""
    print("Starting model retraining...")
    
    # Collect latest data
    latest_data = collect_stock_data(symbols, years=1)
    
    # Engineer features
    features = engineer_features(latest_data)
    
    # Retrain models
    train_price_model(features)
    train_dividend_model(features)
    
    print("Retraining complete!")

# Schedule weekly retraining
schedule.every().sunday.at("02:00").do(retrain_models)

while True:
    schedule.run_pending()
    time.sleep(3600)  # Check every hour
```

## Next Steps

1. ✅ Set up GPU instances
2. ✅ Install ML stack
3. ✅ Collect training data
4. ✅ Engineer features
5. ⏭️ Train price prediction model
6. ⏭️ Train dividend model
7. ⏭️ Deploy inference API
8. ⏭️ Set up monitoring

## Estimated Costs

- **GPU Instance**: $3-5/hour (training only)
- **Inference API**: $100-200/month
- **Data Storage**: $50/month
- **MLflow Server**: $50/month

**Total**: ~$500-1000/month during training, $200-300/month in production
