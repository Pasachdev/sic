import base64
import logging
import smtplib
import ssl
from email.message import EmailMessage
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from app.config import settings

logger = logging.getLogger("grievease.password_reset")


def _log_development_code(otp: str, challenge_id: str) -> None:
    if settings.ENVIRONMENT.lower() == "development" and settings.PASSWORD_RESET_DEV_LOG_OTP:
        logger.warning("Development-only password reset OTP for challenge %s: %s", challenge_id, otp)


def send_password_reset_otp(channel: str, recipient: str, otp: str, challenge_id: str) -> None:
    """Deliver an OTP through configured SMTP/Twilio or the local dev console."""
    body = (
        f"Your GrievEase password reset code is {otp}. "
        f"It expires in {settings.PASSWORD_RESET_OTP_TTL_MINUTES} minutes. "
        "If you did not request a reset, ignore this message."
    )

    if channel == "email" and settings.SMTP_HOST and settings.SMTP_FROM_EMAIL:
        message = EmailMessage()
        message["Subject"] = "Your GrievEase password reset code"
        message["From"] = settings.SMTP_FROM_EMAIL
        message["To"] = recipient
        message.set_content(body)
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as server:
            if settings.SMTP_USE_TLS:
                server.starttls(context=ssl.create_default_context())
            if settings.SMTP_USERNAME:
                server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
            server.send_message(message)
        _log_development_code(otp, challenge_id)
        return

    if (
        channel == "phone"
        and settings.TWILIO_ACCOUNT_SID
        and settings.TWILIO_AUTH_TOKEN
        and settings.TWILIO_FROM_NUMBER
    ):
        url = (
            "https://api.twilio.com/2010-04-01/Accounts/"
            f"{settings.TWILIO_ACCOUNT_SID}/Messages.json"
        )
        credentials = f"{settings.TWILIO_ACCOUNT_SID}:{settings.TWILIO_AUTH_TOKEN}".encode()
        request = Request(
            url,
            data=urlencode({
                "To": recipient,
                "From": settings.TWILIO_FROM_NUMBER,
                "Body": body,
            }).encode(),
            headers={
                "Authorization": "Basic " + base64.b64encode(credentials).decode(),
                "Content-Type": "application/x-www-form-urlencoded",
            },
            method="POST",
        )
        with urlopen(request, timeout=10) as response:
            if response.status < 200 or response.status >= 300:
                raise RuntimeError("SMS provider rejected the delivery request")
        _log_development_code(otp, challenge_id)
        return

    if settings.ENVIRONMENT.lower() == "development" and settings.PASSWORD_RESET_DEV_LOG_OTP:
        _log_development_code(otp, challenge_id)
        return

    raise RuntimeError("Password reset delivery is not configured for this channel")
