"""OpenPAYGO Cryptographic Offline Token & UPI 3-Way Split Engine."""

from __future__ import annotations

import hashlib
import hmac
import uuid
from datetime import datetime, timedelta, timezone

from pydantic import BaseModel

# Master demo HMAC secret (per-device derived in production ATECC608A/ESP32-C3 eFuse)
_OJAVIN_MASTER_SECRET = b"OJAVIN_OPENPAYGO_ASSAM_PILOT_2026_KEY"

DAILY_RENTAL_INR = 30
WORKSHOP_OWNER_SHARE_INR = 18
KIRANA_HUB_SHARE_INR = 6
OJAVIN_PLATFORM_SHARE_INR = 6


class PaygoTokenResult(BaseModel):
    """Generated offline OpenPAYGO token + BLE payload + UPI split settlement."""

    transaction_id: str
    upi_ref: str
    bpan_id: str
    vendor_name: str
    amount_inr: int
    split_workshop_inr: int
    split_kirana_inr: int
    split_ojavin_inr: int
    openpaygo_token: str
    ble_frame_hex: str
    token_counter: int
    valid_hours: int
    unlocked_until: str
    created_at: str


def derive_device_key(bpan_id: str) -> bytes:
    """Derive a per-box symmetric key bound to the 21-char BPAN."""
    return hmac.new(_OJAVIN_MASTER_SECRET, bpan_id.encode("utf-8"), hashlib.sha256).digest()


def generate_openpaygo_token(bpan_id: str, counter: int, hours: int = 24) -> tuple[str, str]:
    """Generate a 9-digit OpenPAYGO-style offline token and compact BLE GATT frame."""
    device_key = derive_device_key(bpan_id)
    msg = f"{bpan_id}:{counter}:{hours}".encode("utf-8")
    digest = hmac.new(device_key, msg, hashlib.sha256).digest()
    numeric_val = int.from_bytes(digest[:4], "big") % 1_000_000_000
    raw = f"{numeric_val:09d}"
    formatted_token = f"{raw[:3]}-{raw[3:6]}-{raw[6:]}"

    # Compact BLE 5.0 payload frame: [Header 0x4F 0x4A][Counter:2B][Hours:1B][HMAC_4B]
    frame_bytes = b"\x4f\x4a" + counter.to_bytes(2, "big") + hours.to_bytes(1, "big") + digest[:4]
    return formatted_token, frame_bytes.hex().upper()


def create_upi_unlock_record(
    bpan_id: str,
    vendor_name: str,
    counter: int,
    hours: int = 24,
) -> PaygoTokenResult:
    """Process a ₹30 UPI rental payment and mint the offline BLE unlock token."""
    now = datetime.now(timezone.utc)
    unlocked_until = now + timedelta(hours=hours)
    token, ble_frame = generate_openpaygo_token(bpan_id, counter=counter, hours=hours)
    tx_id = f"TXN-{uuid.uuid4().hex[:8].upper()}"
    upi_ref = f"UPI{int(now.timestamp())}{counter:03d}"

    return PaygoTokenResult(
        transaction_id=tx_id,
        upi_ref=upi_ref,
        bpan_id=bpan_id,
        vendor_name=vendor_name,
        amount_inr=DAILY_RENTAL_INR,
        split_workshop_inr=WORKSHOP_OWNER_SHARE_INR,
        split_kirana_inr=KIRANA_HUB_SHARE_INR,
        split_ojavin_inr=OJAVIN_PLATFORM_SHARE_INR,
        openpaygo_token=token,
        ble_frame_hex=ble_frame,
        token_counter=counter,
        valid_hours=hours,
        unlocked_until=unlocked_until.isoformat(),
        created_at=now.isoformat(),
    )
