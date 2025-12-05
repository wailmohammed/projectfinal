#!/bin/bash
# WealthOS ML Infrastructure Deployment Script

set -e  # Exit on error

echo "🚀 WealthOS ML Infrastructure Deployment"
echo "========================================"

# Configuration
PROJECT_NAME="wealthos-ml"
REGION="us-central1"
ZONE="${REGION}-a"
GPU_TYPE="nvidia-tesla-v100"
INSTANCE_NAME="${PROJECT_NAME}-training"

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Step 1: Create GPU Instance
echo -e "${BLUE}Step 1: Creating GPU instance...${NC}"
gcloud compute instances create $INSTANCE_NAME \
  --zone=$ZONE \
  --machine-type=n1-standard-8 \
  --accelerator=type=$GPU_TYPE,count=1 \
  --image-family=pytorch-latest-gpu \
  --image-project=deeplearning-platform-release \
  --boot-disk-size=200GB \
  --metadata=install-nvidia-driver=True \
  --tags=ml-training,http-server,https-server \
  --scopes=cloud-platform

echo -e "${GREEN}✓ GPU instance created${NC}"

# Step 2: Wait for instance to be ready
echo -e "${BLUE}Step 2: Waiting for instance to be ready...${NC}"
sleep 30

# Step 3: Install ML Stack
echo -e "${BLUE}Step 3: Installing ML stack on instance...${NC}"
gcloud compute ssh $INSTANCE_NAME --zone=$ZONE --command="
  # Update system
  sudo apt-get update
  sudo apt-get install -y python3-pip git

  # Install Python ML libraries
  pip3 install --upgrade pip
  pip3 install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118
  pip3 install tensorflow transformers scikit-learn pandas numpy matplotlib seaborn
  pip3 install mlflow feast yfinance ta-lib

  # Install Jupyter for development
  pip3 install jupyter jupyterlab

  # Clone WealthOS repo
  git clone https://github.com/your-org/wealthos.git
  cd wealthos

  echo 'ML stack installed successfully!'
"

echo -e "${GREEN}✓ ML stack installed${NC}"

# Step 4: Set up MLflow Server
echo -e "${BLUE}Step 4: Setting up MLflow server...${NC}"
gcloud compute ssh $INSTANCE_NAME --zone=$ZONE --command="
  # Create MLflow directory
  mkdir -p ~/mlflow

  # Start MLflow server in background
  nohup mlflow server \
    --host 0.0.0.0 \
    --port 5000 \
    --backend-store-uri sqlite:///mlflow/mlflow.db \
    --default-artifact-root ~/mlflow/artifacts \
    > ~/mlflow/mlflow.log 2>&1 &

  echo 'MLflow server started on port 5000'
"

echo -e "${GREEN}✓ MLflow server running${NC}"

# Step 5: Create firewall rules
echo -e "${BLUE}Step 5: Creating firewall rules...${NC}"
gcloud compute firewall-rules create allow-mlflow \
  --allow=tcp:5000 \
  --target-tags=ml-training \
  --description="Allow MLflow UI access" \
  --direction=INGRESS

echo -e "${GREEN}✓ Firewall rules created${NC}"

# Step 6: Get instance IP
INSTANCE_IP=$(gcloud compute instances describe $INSTANCE_NAME --zone=$ZONE --format='get(networkInterfaces[0].accessConfigs[0].natIP)')

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}✓ ML Infrastructure Deployment Complete!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo "Instance Name: $INSTANCE_NAME"
echo "Instance IP: $INSTANCE_IP"
echo "MLflow UI: http://$INSTANCE_IP:5000"
echo ""
echo "To SSH into the instance:"
echo "  gcloud compute ssh $INSTANCE_NAME --zone=$ZONE"
echo ""
echo "To start training:"
echo "  gcloud compute ssh $INSTANCE_NAME --zone=$ZONE"
echo "  cd wealthos/ml"
echo "  python3 train_price_model.py"
echo ""
echo -e "${BLUE}Next Steps:${NC}"
echo "1. Access MLflow UI at http://$INSTANCE_IP:5000"
echo "2. Upload training data to instance"
echo "3. Run training scripts"
echo "4. Monitor model performance"
echo ""
