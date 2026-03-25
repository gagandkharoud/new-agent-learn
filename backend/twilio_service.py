"""
Twilio SMS Service — sends marketing messages to customer lists.
"""
import os
import re
from typing import List, Dict, Any, Optional


def _to_e164(phone: Any) -> Optional[str]:
    """Normalize a phone number to E.164 for Twilio."""
    if not phone:
        return None
    s = str(phone).strip()
    if re.match(r'^\+\d{10,15}$', s):
        return s
    digits = re.sub(r'\D', '', s)
    if len(digits) == 10:
        return f"+1{digits}"
    if len(digits) == 11 and digits.startswith('1'):
        return f"+{digits}"
    return None


def send_sms_messages(recipients: List[Dict[str, Any]], message: str) -> Dict[str, Any]:
    """
    Send an SMS message to each recipient via Twilio.

    Each recipient dict should contain phone info — tries:
      1. '_normalizedPhone' (pre-normalized E.164 from CSV processor)
      2. 'Phone Number' (raw CSV field)
    """
    account_sid = os.getenv('TWILIO_ACCOUNT_SID', '').strip()
    auth_token = os.getenv('TWILIO_AUTH_TOKEN', '').strip()
    from_number = os.getenv('TWILIO_PHONE_NUMBER', '').strip()

    if not all([account_sid, auth_token, from_number]):
        raise ValueError(
            "Twilio credentials are not fully configured. "
            "Please set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER."
        )

    try:
        from twilio.rest import Client
    except ImportError:
        raise ValueError("Twilio library not installed. Run: pip install twilio")

    client = Client(account_sid, auth_token)

    results = []
    sent_count = 0
    failed_count = 0

    for recipient in recipients:
        raw_phone = (
            recipient.get('_normalizedPhone') or
            recipient.get('Phone Number') or
            recipient.get('phone', '')
        )
        first = str(recipient.get('First Name', '') or '').strip()
        last = str(recipient.get('Last Name', '') or '').strip()
        name = f"{first} {last}".strip() or 'Customer'

        phone = _to_e164(raw_phone)

        if not phone:
            results.append({
                'name': name,
                'phone': str(raw_phone) if raw_phone else None,
                'status': 'failed',
                'error': 'Could not normalize phone number to E.164 format',
            })
            failed_count += 1
            continue

        try:
            msg = client.messages.create(
                body=message,
                from_=from_number,
                to=phone,
            )
            results.append({
                'name': name,
                'phone': phone,
                'status': 'sent',
                'messageSid': msg.sid,
            })
            sent_count += 1
        except Exception as exc:
            results.append({
                'name': name,
                'phone': phone,
                'status': 'failed',
                'error': str(exc),
            })
            failed_count += 1

    return {
        'success': True,
        'sent': sent_count,
        'failed': failed_count,
        'total': len(recipients),
        'details': results,
    }
