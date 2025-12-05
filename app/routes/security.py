from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
import pyotp
import qrcode
import io
import base64
from typing import Optional

router = APIRouter(
    prefix="/api/v1/security",
    tags=["security"]
)

# Models
class TwoFactorSetupResponse(BaseModel):
    secret: str
    qr_code: str # Base64 encoded image

class TwoFactorVerifyRequest(BaseModel):
    token: str
    secret: str

class TwoFactorValidateRequest(BaseModel):
    token: str

# Mock database for demo purposes (replace with actual DB calls)
# In production, this would query the user_security table
MOCK_USER_DB = {}

@router.post("/2fa/setup", response_model=TwoFactorSetupResponse)
async def setup_2fa(user_id: str = "current_user"): # In real app, get user from auth dependency
    """Generate a new 2FA secret and QR code"""
    # Generate random secret
    secret = pyotp.random_base32()
    
    # Create provision URI for authenticator apps
    provision_uri = pyotp.totp.TOTP(secret).provisioning_uri(
        name="user@example.com", # Replace with actual email
        issuer_name="WealthOS"
    )
    
    # Generate QR code
    qr = qrcode.QRCode(version=1, box_size=10, border=5)
    qr.add_data(provision_uri)
    qr.make(fit=True)
    
    img_buffer = io.BytesIO()
    qr.make_image(fill_color="black", back_color="white").save(img_buffer, format='PNG')
    img_str = base64.b64encode(img_buffer.getvalue()).decode()
    
    return {
        "secret": secret,
        "qr_code": f"data:image/png;base64,{img_str}"
    }

@router.post("/2fa/verify")
async def verify_2fa(request: TwoFactorVerifyRequest, user_id: str = "current_user"):
    """Verify the token to enable 2FA"""
    totp = pyotp.TOTP(request.secret)
    if totp.verify(request.token):
        # Save secret to DB and enable 2FA
        MOCK_USER_DB[user_id] = {"2fa_enabled": True, "secret": request.secret}
        return {"message": "2FA enabled successfully"}
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid authentication code"
        )

@router.post("/2fa/validate")
async def validate_2fa(request: TwoFactorValidateRequest, user_id: str = "current_user"):
    """Validate a token for login"""
    user_data = MOCK_USER_DB.get(user_id)
    if not user_data or not user_data.get("2fa_enabled"):
        return {"valid": True, "message": "2FA not enabled"}
        
    totp = pyotp.TOTP(user_data["secret"])
    if totp.verify(request.token):
        return {"valid": True}
    else:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication code"
        )
