"""
WealthOS ML Training Script - Price Prediction Model
Train LSTM model for stock price predictions
"""

import torch
import torch.nn as nn
from torch.utils.data import Dataset, DataLoader
import pandas as pd
import numpy as np
import mlflow
import mlflow.pytorch
from sklearn.preprocessing import MinMaxScaler
from datetime import datetime
import yfinance as yf

# Configuration
SEQUENCE_LENGTH = 60  # Use 60 days of history
BATCH_SIZE = 32
EPOCHS = 100
LEARNING_RATE = 0.001
HIDDEN_SIZE = 128
NUM_LAYERS = 2
DROPOUT = 0.2

class StockDataset(Dataset):
    """Dataset for stock price sequences"""
    
    def __init__(self, data, sequence_length=60):
        self.data = data
        self.sequence_length = sequence_length
        
    def __len__(self):
        return len(self.data) - self.sequence_length
    
    def __getitem__(self, idx):
        x = self.data[idx:idx + self.sequence_length]
        y = self.data[idx + self.sequence_length, 3]  # Close price
        return torch.FloatTensor(x), torch.FloatTensor([y])

class StockPriceLSTM(nn.Module):
    """LSTM model for price prediction"""
    
    def __init__(self, input_size, hidden_size=128, num_layers=2, dropout=0.2):
        super().__init__()
        self.hidden_size = hidden_size
        self.num_layers = num_layers
        
        self.lstm = nn.LSTM(
            input_size=input_size,
            hidden_size=hidden_size,
            num_layers=num_layers,
            dropout=dropout,
            batch_first=True
        )
        
        self.fc = nn.Sequential(
            nn.Linear(hidden_size, 64),
            nn.ReLU(),
            nn.Dropout(dropout),
            nn.Linear(64, 1)
        )
    
    def forward(self, x):
        lstm_out, _ = self.lstm(x)
        predictions = self.fc(lstm_out[:, -1, :])
        return predictions

def collect_training_data(symbols, years=5):
    """Collect historical stock data"""
    print(f"Collecting data for {len(symbols)} symbols...")
    
    all_data = []
    for symbol in symbols:
        try:
            stock = yf.Ticker(symbol)
            hist = stock.history(period=f"{years}y")
            
            if len(hist) > 0:
                # Add features
                hist['returns'] = hist['Close'].pct_change()
                hist['volatility'] = hist['returns'].rolling(window=20).std()
                hist['sma_20'] = hist['Close'].rolling(window=20).mean()
                hist['sma_50'] = hist['Close'].rolling(window=50).mean()
                
                # Drop NaN
                hist = hist.dropna()
                
                # Select features: Open, High, Low, Close, Volume, Returns, Volatility, SMA20, SMA50
                features = hist[['Open', 'High', 'Low', 'Close', 'Volume', 
                               'returns', 'volatility', 'sma_20', 'sma_50']].values
                
                all_data.append(features)
                print(f"✓ {symbol}: {len(features)} days")
        except Exception as e:
            print(f"✗ {symbol}: {str(e)}")
    
    return np.vstack(all_data)

def train_model():
    """Train the price prediction model"""
    
    # Start MLflow run
    with mlflow.start_run(run_name=f"price_prediction_{datetime.now().strftime('%Y%m%d_%H%M%S')}"):
        
        # Log parameters
        mlflow.log_params({
            "model_type": "LSTM",
            "sequence_length": SEQUENCE_LENGTH,
            "batch_size": BATCH_SIZE,
            "epochs": EPOCHS,
            "learning_rate": LEARNING_RATE,
            "hidden_size": HIDDEN_SIZE,
            "num_layers": NUM_LAYERS,
            "dropout": DROPOUT
        })
        
        # Collect data
        print("\n📊 Collecting training data...")
        sp500_symbols = ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'META', 'TSLA', 'NVDA', 'JPM', 'V', 'WMT']
        data = collect_training_data(sp500_symbols, years=5)
        
        print(f"\n✓ Collected {len(data)} data points")
        
        # Normalize data
        print("\n🔄 Normalizing data...")
        scaler = MinMaxScaler()
        data_normalized = scaler.fit_transform(data)
        
        # Split data
        train_size = int(len(data_normalized) * 0.8)
        train_data = data_normalized[:train_size]
        val_data = data_normalized[train_size:]
        
        # Create datasets
        train_dataset = StockDataset(train_data, SEQUENCE_LENGTH)
        val_dataset = StockDataset(val_data, SEQUENCE_LENGTH)
        
        train_loader = DataLoader(train_dataset, batch_size=BATCH_SIZE, shuffle=True)
        val_loader = DataLoader(val_dataset, batch_size=BATCH_SIZE)
        
        print(f"✓ Train samples: {len(train_dataset)}, Val samples: {len(val_dataset)}")
        
        # Initialize model
        print("\n🧠 Initializing model...")
        device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
        print(f"Using device: {device}")
        
        model = StockPriceLSTM(
            input_size=data.shape[1],
            hidden_size=HIDDEN_SIZE,
            num_layers=NUM_LAYERS,
            dropout=DROPOUT
        ).to(device)
        
        optimizer = torch.optim.Adam(model.parameters(), lr=LEARNING_RATE)
        criterion = nn.MSELoss()
        
        # Training loop
        print(f"\n🚀 Training for {EPOCHS} epochs...")
        best_val_loss = float('inf')
        
        for epoch in range(EPOCHS):
            # Training
            model.train()
            train_loss = 0
            for batch_x, batch_y in train_loader:
                batch_x, batch_y = batch_x.to(device), batch_y.to(device)
                
                optimizer.zero_grad()
                predictions = model(batch_x)
                loss = criterion(predictions, batch_y)
                loss.backward()
                optimizer.step()
                
                train_loss += loss.item()
            
            train_loss /= len(train_loader)
            
            # Validation
            model.eval()
            val_loss = 0
            with torch.no_grad():
                for batch_x, batch_y in val_loader:
                    batch_x, batch_y = batch_x.to(device), batch_y.to(device)
                    predictions = model(batch_x)
                    val_loss += criterion(predictions, batch_y).item()
            
            val_loss /= len(val_loader)
            
            # Log metrics
            mlflow.log_metrics({
                "train_loss": train_loss,
                "val_loss": val_loss
            }, step=epoch)
            
            # Save best model
            if val_loss < best_val_loss:
                best_val_loss = val_loss
                torch.save(model.state_dict(), 'best_model.pth')
                mlflow.log_metric("best_val_loss", best_val_loss)
            
            # Print progress
            if (epoch + 1) % 10 == 0:
                print(f"Epoch {epoch+1}/{EPOCHS} - Train Loss: {train_loss:.6f}, Val Loss: {val_loss:.6f}")
        
        # Log final model
        print("\n💾 Saving model...")
        mlflow.pytorch.log_model(model, "price_prediction_model")
        
        # Save scaler
        import joblib
        joblib.dump(scaler, 'scaler.pkl')
        mlflow.log_artifact('scaler.pkl')
        
        print("\n✅ Training complete!")
        print(f"Best validation loss: {best_val_loss:.6f}")
        
        return model, scaler

if __name__ == "__main__":
    print("=" * 60)
    print("WealthOS ML Training - Price Prediction")
    print("=" * 60)
    
    model, scaler = train_model()
    
    print("\n🎉 Model training successful!")
    print("Check MLflow UI for detailed metrics and artifacts")
