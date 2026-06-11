"""
MediCare Plus – Daily.co Telemedicine Service
Creates and manages video consultation rooms via Daily.co REST API.
"""
import httpx
from typing import Optional
from app.config import settings

DAILY_API_BASE = "https://api.daily.co/v1"


def _headers() -> dict:
    return {
        "Authorization": f"Bearer {settings.DAILY_API_KEY}",
        "Content-Type": "application/json",
    }


def create_room(room_name: str, expiry_seconds: int = 3600) -> dict:
    """
    Create a Daily.co video room for a telemedicine session.

    Args:
        room_name: Unique room name (use appointment_id based slug)
        expiry_seconds: How long until the room expires (default 1 hour)

    Returns:
        dict with 'url' and 'name'
    """
    if not settings.DAILY_API_KEY:
        raise ValueError("Daily.co API key is not configured. Set DAILY_API_KEY in .env")

    import time
    payload = {
        "name": room_name,
        "properties": {
            "exp": int(time.time()) + expiry_seconds,
            "max_participants": 2,
            "enable_recording": "cloud",
            "enable_chat": True,
        },
    }

    with httpx.Client() as client:
        response = client.post(
            f"{DAILY_API_BASE}/rooms",
            headers=_headers(),
            json=payload,
            timeout=10.0,
        )
        if response.status_code == 400 and "already exists" in response.text:
            # Try to fetch the existing room
            get_resp = client.get(
                f"{DAILY_API_BASE}/rooms/{room_name}",
                headers=_headers(),
                timeout=10.0,
            )
            get_resp.raise_for_status()
            return get_resp.json()
            
        response.raise_for_status()
        return response.json()


def create_meeting_token(room_name: str, is_owner: bool = False, expiry_seconds: int = 7200) -> str:
    """
    Create a Daily.co meeting token for a participant.

    Args:
        room_name: The room to grant access to
        is_owner: Whether the token grants owner (host) privileges (doctor = True)
        expiry_seconds: Token validity duration

    Returns:
        Meeting token string
    """
    if not settings.DAILY_API_KEY:
        raise ValueError("Daily.co API key is not configured. Set DAILY_API_KEY in .env")

    import time
    payload = {
        "properties": {
            "room_name": room_name,
            "is_owner": is_owner,
            "exp": int(time.time()) + expiry_seconds,
        }
    }

    with httpx.Client() as client:
        response = client.post(
            f"{DAILY_API_BASE}/meeting-tokens",
            headers=_headers(),
            json=payload,
            timeout=10.0,
        )
        response.raise_for_status()
        return response.json()["token"]


def delete_room(room_name: str) -> bool:
    """Delete a Daily.co room after session ends."""
    if not settings.DAILY_API_KEY:
        return False

    with httpx.Client() as client:
        response = client.delete(
            f"{DAILY_API_BASE}/rooms/{room_name}",
            headers=_headers(),
            timeout=10.0,
        )
        return response.status_code in (200, 204)
