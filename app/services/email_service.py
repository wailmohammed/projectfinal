"""
Email Service

Handles email notifications using Resend API.
"""

import os
import requests
from typing import Dict, List, Optional
from datetime import datetime
from jinja2 import Environment, FileSystemLoader, select_autoescape

class EmailService:
    """Service for sending emails via Resend"""
    
    def __init__(self):
        self.api_key = os.getenv('RESEND_API_KEY', '')
        self.from_email = os.getenv('FROM_EMAIL', 'noreply@wealthos.com')
        self.api_url = "https://api.resend.com/emails"
        
        # Set up Jinja2 for email templates
        template_dir = os.path.join(os.path.dirname(__file__), '..', 'templates', 'emails')
        self.jinja_env = Environment(
            loader=FileSystemLoader(template_dir),
            autoescape=select_autoescape(['html', 'xml'])
        )
    
    def send_email(
        self,
        to: str,
        subject: str,
        html_content: str,
        text_content: Optional[str] = None
    ) -> Dict:
        """
        Send an email via Resend API
        
        Args:
            to: Recipient email address
            subject: Email subject
            html_content: HTML email content
            text_content: Plain text fallback (optional)
            
        Returns:
            Dict with send status
        """
        if not self.api_key:
            print("Warning: RESEND_API_KEY not set. Email not sent.")
            return {"success": False, "error": "API key not configured"}
        
        try:
            payload = {
                "from": self.from_email,
                "to": [to],
                "subject": subject,
                "html": html_content
            }
            
            if text_content:
                payload["text"] = text_content
            
            headers = {
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json"
            }
            
            response = requests.post(
                self.api_url,
                json=payload,
                headers=headers,
                timeout=10
            )
            
            if response.status_code == 200:
                return {
                    "success": True,
                    "message_id": response.json().get('id')
                }
            else:
                return {
                    "success": False,
                    "error": response.text
                }
                
        except Exception as e:
            return {
                "success": False,
                "error": str(e)
            }
    
    def send_plan_upgrade_email(
        self,
        to: str,
        user_name: str,
        plan_name: str,
        plan_price: float
    ) -> Dict:
        """Send plan upgrade confirmation email"""
        try:
            template = self.jinja_env.get_template('plan_upgrade.html')
            html_content = template.render(
                user_name=user_name,
                plan_name=plan_name,
                plan_price=plan_price,
                upgrade_date=datetime.utcnow().strftime('%B %d, %Y')
            )
            
            return self.send_email(
                to=to,
                subject=f"Welcome to WealthOS {plan_name}!",
                html_content=html_content
            )
        except Exception as e:
            return {"success": False, "error": str(e)}
    
    def send_payment_receipt_email(
        self,
        to: str,
        user_name: str,
        amount: float,
        currency: str,
        tx_hash: str,
        plan_name: str
    ) -> Dict:
        """Send payment receipt email"""
        try:
            template = self.jinja_env.get_template('payment_receipt.html')
            html_content = template.render(
                user_name=user_name,
                amount=amount,
                currency=currency,
                tx_hash=tx_hash,
                plan_name=plan_name,
                payment_date=datetime.utcnow().strftime('%B %d, %Y at %H:%M UTC')
            )
            
            return self.send_email(
                to=to,
                subject=f"Payment Receipt - {amount} {currency}",
                html_content=html_content
            )
        except Exception as e:
            return {"success": False, "error": str(e)}
    
    def send_broker_sync_notification(
        self,
        to: str,
        user_name: str,
        broker_name: str,
        status: str,
        holdings_count: int = 0
    ) -> Dict:
        """Send broker sync notification email"""
        try:
            template = self.jinja_env.get_template('broker_sync.html')
            html_content = template.render(
                user_name=user_name,
                broker_name=broker_name,
                status=status,
                holdings_count=holdings_count,
                sync_date=datetime.utcnow().strftime('%B %d, %Y at %H:%M UTC')
            )
            
            subject = f"Broker Sync {'Successful' if status == 'success' else 'Failed'} - {broker_name}"
            
            return self.send_email(
                to=to,
                subject=subject,
                html_content=html_content
            )
        except Exception as e:
            return {"success": False, "error": str(e)}
    
    def send_welcome_email(
        self,
        to: str,
        user_name: str
    ) -> Dict:
        """Send welcome email to new users"""
        try:
            template = self.jinja_env.get_template('welcome.html')
            html_content = template.render(
                user_name=user_name
            )
            
            return self.send_email(
                to=to,
                subject="Welcome to WealthOS!",
                html_content=html_content
            )
        except Exception as e:
            return {"success": False, "error": str(e)}


# Singleton instance
email_service = EmailService()
