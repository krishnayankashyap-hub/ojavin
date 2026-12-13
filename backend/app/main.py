"""FastAPI server for Ojavin Second-Life Battery Operating System."""

from __future__ import annotations

import hashlib
import hmac
import os
import time
import os
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from .database import get_conn, init_db
from .diagnostics import DIAGNOSTIC_PRESETS, DiagnosticRequest, run_pulse_diagnostic
from .paygo import create_upi_unlock_record

_ADMIN_TOKEN_SECRET = b"OJAVIN_ADMIN_JWT_SIGNING_SECRET_2026"
_TOKEN_TTL_SECONDS = 12 * 3600


def _get_admin_password() -> str:
    """Resolve admin password from env or default pilot credential."""
    return os.environ.get("OJAVIN_ADMIN_PASSWORD", "ojavin@2026")


def _issue_admin_token() -> str:
    """Create a lightweight HMAC-SHA256 signed admin session token."""
    exp = int(time.time()) + _TOKEN_TTL_SECONDS
    nonce = uuid.uuid4().hex[:12]
    payload = f"admin:{exp}:{nonce}"
    sig = hmac.new(_ADMIN_TOKEN_SECRET, payload.encode("utf-8"), hashlib.sha256).hexdigest()
    return f"{payload}.{sig}"


def _verify_admin_token(token: str) -> bool:
    """Validate signature and expiry of an admin session token."""
    try:
        payload, sig = token.rsplit(".", 1)
        expected = hmac.new(_ADMIN_TOKEN_SECRET, payload.encode("utf-8"), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected):
            return False
        role, exp_str, _nonce = payload.split(":")
        return role == "admin" and int(exp_str) > int(time.time())
    except Exception:
        return False


def require_admin(authorization: str | None = Header(default=None)) -> str:
    """FastAPI dependency enforcing Bearer token auth on Admin Command Centre APIs."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Admin authentication required")
    token = authorization.removeprefix("Bearer ").strip()
    if not _verify_admin_token(token):
        raise HTTPException(status_code=401, detail="Invalid or expired admin session")
    return "admin"


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize SQLite schema and Assam Pilot seed state on startup."""
    init_db()
    yield


app = FastAPI(
    title="Ojavin OS API",
    description="Second-Life EV Battery Diagnostic, 21-Char BPAN Passport & OpenPAYGO Platform",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AdminLoginRequest(BaseModel):
    """Admin Command Centre login payload."""

    password: str = Field(..., min_length=1, max_length=128)


class UnlockRequest(BaseModel):
    """UPI rental checkout + offline OpenPAYGO token generation payload."""

    bpan_id: str
    vendor_name: str = Field(..., min_length=2, max_length=80)
    hours: int = Field(default=24, ge=1, le=72)


class TamperRequest(BaseModel):
    """Simulate enclosure tamper or overdue 24h auto-lock."""

    bpan_id: str
    mode: str = Field(default="TAMPER_LOCKED", pattern="^(TAMPER_LOCKED|AUTO_LOCKED)$")


class ChargeRequest(BaseModel):
    """Place battery on Kirana 0.3C daytime charging rack and recharge to 100%."""

    bpan_id: str


class RetireEprRequest(BaseModel):
    """Transfer retired or quarantined battery to an authorized CPCB recycler."""

    bpan_id: str
    recycler_name: str = Field(default="NorthEast EcoRecycle Pvt Ltd (CPCB Reg)")
    weight_kg: float = Field(default=14.0, gt=1.0, le=100.0)
    rate_per_kg_inr: int = Field(default=20, ge=15, le=25)


@app.get("/api/health")
def health_check() -> dict[str, str]:
    """Liveness check endpoint."""
    return {"status": "ok", "service": "Ojavin OS"}


@app.post("/api/admin/login")
def admin_login(req: AdminLoginRequest) -> dict:
    """Authenticate Admin Command Centre password and return signed Bearer token."""
    if not hmac.compare_digest(req.password, _get_admin_password()):
        raise HTTPException(status_code=401, detail="Incorrect admin password")
    return {
        "token": _issue_admin_token(),
        "role": "Assam Pilot Command Admin",
        "expires_in": _TOKEN_TTL_SECONDS,
    }


@app.get("/api/admin/verify")
def admin_verify(_admin: str = Depends(require_admin)) -> dict:
    """Verify current admin token validity."""
    return {"authenticated": True, "role": "Assam Pilot Command Admin"}


@app.get("/api/public/stats")
def get_public_stats() -> dict:
    """Public impact summary & Kirana hub list for Main Website and Vendor Portal."""
    with get_conn() as conn:
        packs = [dict(r) for r in conn.execute("SELECT * FROM packs").fetchall()]
        hubs = [dict(r) for r in conn.execute("SELECT * FROM hubs").fetchall()]

    active_packs = [p for p in packs if p["status"] not in ("QUARANTINED", "RECYCLED_EPR")]
    unlocked_now = [p for p in packs if p["status"] == "ACTIVE_UNLOCKED"]
    quarantined = [p for p in packs if p["status"] == "QUARANTINED"]
    total_swaps = sum(p["total_swaps"] for p in packs)

    return {
        "active_fleet_packs": len(active_packs),
        "unlocked_live": len(unlocked_now),
        "quarantined_rejected": len(quarantined),
        "total_swaps": total_swaps,
        "kwh_circular_capacity": round(sum(p["nominal_capacity_kwh"] for p in active_packs), 2),
        "vendor_savings_inr": total_swaps * 95,
        "co2_avoided_kg": round(total_swaps * 1.45, 1),
        "hubs_count": len(hubs),
        "hubs": hubs,
    }


@app.get("/api/overview")
def get_overview(_admin: str = Depends(require_admin)) -> dict:
    """Aggregate pilot KPIs, hub telemetry, and recent split settlements (Admin Only)."""
    with get_conn() as conn:
        packs = [dict(r) for r in conn.execute("SELECT * FROM packs ORDER BY created_at DESC").fetchall()]
        hubs = [dict(r) for r in conn.execute("SELECT * FROM hubs").fetchall()]
        txs = [dict(r) for r in conn.execute("SELECT * FROM transactions ORDER BY created_at DESC LIMIT 12").fetchall()]
        epr_rows = [dict(r) for r in conn.execute("SELECT * FROM epr_events ORDER BY created_at DESC").fetchall()]
        row = conn.execute(
            "SELECT COALESCE(SUM(ojavin_share_inr),0) AS ojavin, COALESCE(SUM(kirana_share_inr),0) AS kirana, COALESCE(SUM(workshop_share_inr),0) AS workshop, COALESCE(SUM(amount_inr),0) AS gross FROM transactions"
        ).fetchone()

    active_packs = [p for p in packs if p["status"] not in ("QUARANTINED", "RECYCLED_EPR")]
    unlocked_now = [p for p in packs if p["status"] == "ACTIVE_UNLOCKED"]
    quarantined = [p for p in packs if p["status"] == "QUARANTINED"]
    recycled = [p for p in packs if p["status"] == "RECYCLED_EPR"]
    total_swaps = sum(p["total_swaps"] for p in packs)

    return {
        "kpis": {
            "total_packs": len(packs),
            "active_fleet_packs": len(active_packs),
            "unlocked_live": len(unlocked_now),
            "quarantined_rejected": len(quarantined),
            "epr_recycled": len(recycled),
            "total_swaps": total_swaps,
            "kwh_circular_capacity": round(sum(p["nominal_capacity_kwh"] for p in active_packs), 2),
            "vendor_savings_inr": total_swaps * 95,
            "co2_avoided_kg": round(total_swaps * 1.45, 1),
            "ojavin_revenue_inr": row["ojavin"],
            "kirana_earnings_inr": row["kirana"],
            "workshop_earnings_inr": row["workshop"],
            "gross_volume_inr": row["gross"],
        },
        "hubs": hubs,
        "recent_transactions": txs,
        "epr_events": epr_rows,
        "highlights_preview": packs[:4],
    }


@app.get("/api/packs")
def list_packs(status: str | None = None, grade: str | None = None) -> list[dict]:
    """List battery packs with optional status or safety-grade filtering."""
    query = "SELECT * FROM packs WHERE 1=1"
    params: list[str] = []
    if status and status != "ALL":
        query += " AND status = ?"
        params.append(status)
    if grade and grade != "ALL":
        query += " AND safety_grade = ?"
        params.append(grade)
    query += " ORDER BY created_at DESC"

    with get_conn() as conn:
        rows = conn.execute(query, params).fetchall()
    return [dict(r) for r in rows]


@app.get("/api/packs/{bpan_id}")
def get_pack(bpan_id: str) -> dict:
    """Fetch complete 21-char BPAN passport details and audit history."""
    with get_conn() as conn:
        pack = conn.execute("SELECT * FROM packs WHERE bpan_id = ?", (bpan_id,)).fetchone()
        if not pack:
            raise HTTPException(status_code=404, detail=f"BPAN {bpan_id} not found")
        txs = conn.execute(
            "SELECT * FROM transactions WHERE bpan_id = ? ORDER BY created_at DESC",
            (bpan_id,),
        ).fetchall()
        epr = conn.execute(
            "SELECT * FROM epr_events WHERE bpan_id = ?",
            (bpan_id,),
        ).fetchone()
    return {
        "pack": dict(pack),
        "transactions": [dict(t) for t in txs],
        "epr_event": dict(epr) if epr else None,
    }


@app.get("/api/diagnostics/presets")
def get_diagnostic_presets() -> dict:
    """Return realistic ESP32-S3 + 4-wire Kelvin pulse presets for instant testing."""
    return DIAGNOSTIC_PRESETS


@app.post("/api/diagnostics/run")
def execute_diagnostic(req: DiagnosticRequest) -> dict:
    """Run 3-minute Pulse-Diag safety check, mint 21-char BPAN, and persist pack."""
    with get_conn() as conn:
        existing_count = conn.execute("SELECT COUNT(*) FROM packs").fetchone()[0]
        result = run_pulse_diagnostic(req, next_seq=200 + existing_count + 1)

        initial_status = "READY_AT_HUB" if result.passed else "QUARANTINED"
        now = result.tested_at

        conn.execute(
            """
            INSERT INTO packs (
                bpan_id, source_vehicle, chemistry, nominal_capacity_kwh, soh_percent,
                soc_percent, dcir_mohm, cell_imbalance_mv, thermal_rise_c, safety_grade,
                status, workshop_id, workshop_name, hub_id, assigned_vendor, last_token,
                ble_frame_hex, token_counter, unlocked_until, total_swaps, second_life_cycles,
                temp_c, sha256_hash, tested_at, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                result.bpan_id,
                req.source_vehicle,
                req.chemistry,
                req.nominal_capacity_kwh,
                result.soh_percent,
                88 if result.passed else 22,
                result.dcir_mohm,
                result.cell_imbalance_mv,
                result.thermal_rise_c,
                result.safety_grade,
                initial_status,
                req.workshop_id,
                req.workshop_name,
                req.hub_id,
                None,
                None,
                None,
                0,
                None,
                0,
                0,
                req.temp_end_c,
                result.sha256_hash,
                now,
                now,
            ),
        )

        if result.passed:
            tx_id = f"TXN-{uuid.uuid4().hex[:8].upper()}"
            conn.execute(
                """
                INSERT INTO transactions (
                    id, tx_type, bpan_id, actor_name, amount_inr, workshop_share_inr,
                    kirana_share_inr, ojavin_share_inr, openpaygo_token, upi_ref, notes, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    tx_id,
                    "PASSPORT_MINT",
                    result.bpan_id,
                    req.workshop_name,
                    1200,
                    0,
                    0,
                    1200,
                    None,
                    f"BPAN-{result.bpan_id[-6:]}",
                    "Smart-Lock PCB + 21-char BPAN QR Passport Certification",
                    now,
                ),
            )

        pack_row = conn.execute("SELECT * FROM packs WHERE bpan_id = ?", (result.bpan_id,)).fetchone()

    return {
        "diagnostic": result.model_dump(),
        "pack": dict(pack_row),
    }


@app.post("/api/paygo/unlock")
def unlock_pack_upi(req: UnlockRequest) -> dict:
    """Process ₹30 UPI rental, execute 18/6/6 split, and issue offline OpenPAYGO BLE token."""
    with get_conn() as conn:
        pack = conn.execute("SELECT * FROM packs WHERE bpan_id = ?", (req.bpan_id,)).fetchone()
        if not pack:
            raise HTTPException(status_code=404, detail=f"BPAN {req.bpan_id} not found")
        if pack["status"] in ("QUARANTINED", "RECYCLED_EPR"):
            raise HTTPException(
                status_code=400,
                detail=f"Safety lock active: pack status is {pack['status']} and cannot be rented",
            )

        next_counter = int(pack["token_counter"]) + 1
        token_record = create_upi_unlock_record(
            bpan_id=req.bpan_id,
            vendor_name=req.vendor_name,
            counter=next_counter,
            hours=req.hours,
        )

        conn.execute(
            """
            UPDATE packs
            SET status = 'ACTIVE_UNLOCKED',
                assigned_vendor = ?,
                last_token = ?,
                ble_frame_hex = ?,
                token_counter = ?,
                unlocked_until = ?,
                total_swaps = total_swaps + 1,
                second_life_cycles = second_life_cycles + 1,
                soc_percent = CASE WHEN soc_percent < 40 THEN 96 ELSE soc_percent END
            WHERE bpan_id = ?
            """,
            (
                req.vendor_name,
                token_record.openpaygo_token,
                token_record.ble_frame_hex,
                next_counter,
                token_record.unlocked_until,
                req.bpan_id,
            ),
        )

        conn.execute(
            """
            UPDATE hubs
            SET monthly_earnings_inr = monthly_earnings_inr + ?
            WHERE hub_id = ?
            """,
            (token_record.split_kirana_inr, pack["hub_id"]),
        )

        conn.execute(
            """
            INSERT INTO transactions (
                id, tx_type, bpan_id, actor_name, amount_inr, workshop_share_inr,
                kirana_share_inr, ojavin_share_inr, openpaygo_token, upi_ref, notes, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                token_record.transaction_id,
                "UPI_SWAP",
                req.bpan_id,
                req.vendor_name,
                token_record.amount_inr,
                token_record.split_workshop_inr,
                token_record.split_kirana_inr,
                token_record.split_ojavin_inr,
                token_record.openpaygo_token,
                token_record.upi_ref,
                f"{req.hours}h OpenPAYGO BLE unlock ({token_record.ble_frame_hex})",
                token_record.created_at,
            ),
        )

        updated_pack = dict(conn.execute("SELECT * FROM packs WHERE bpan_id = ?", (req.bpan_id,)).fetchone())

    return {
        "payment": token_record.model_dump(),
        "pack": updated_pack,
    }


@app.post("/api/paygo/tamper")
def trigger_tamper_or_lock(req: TamperRequest) -> dict:
    """Lock MOSFET output immediately on enclosure tamper or unpaid 24h expiry."""
    with get_conn() as conn:
        pack = conn.execute("SELECT * FROM packs WHERE bpan_id = ?", (req.bpan_id,)).fetchone()
        if not pack:
            raise HTTPException(status_code=404, detail=f"BPAN {req.bpan_id} not found")
        if pack["status"] in ("QUARANTINED", "RECYCLED_EPR"):
            raise HTTPException(status_code=400, detail="Pack already permanently locked")

        conn.execute(
            """
            UPDATE packs
            SET status = ?, unlocked_until = NULL
            WHERE bpan_id = ?
            """,
            (req.mode, req.bpan_id),
        )
        updated = dict(conn.execute("SELECT * FROM packs WHERE bpan_id = ?", (req.bpan_id,)).fetchone())
    return {"pack": updated}


@app.post("/api/paygo/charge")
def recharge_at_kirana(req: ChargeRequest) -> dict:
    """Return pack to Kirana 0.3C daytime charging rack and ready it for swap."""
    with get_conn() as conn:
        pack = conn.execute("SELECT * FROM packs WHERE bpan_id = ?", (req.bpan_id,)).fetchone()
        if not pack:
            raise HTTPException(status_code=404, detail=f"BPAN {req.bpan_id} not found")
        if pack["status"] in ("QUARANTINED", "RECYCLED_EPR"):
            raise HTTPException(status_code=400, detail="Unsafe/retired pack cannot be recharged for vending")

        conn.execute(
            """
            UPDATE packs
            SET status = 'READY_AT_HUB',
                soc_percent = 100,
                temp_c = 29.0,
                assigned_vendor = NULL,
                unlocked_until = NULL
            WHERE bpan_id = ?
            """,
            (req.bpan_id,),
        )
        updated = dict(conn.execute("SELECT * FROM packs WHERE bpan_id = ?", (req.bpan_id,)).fetchone())
    return {"pack": updated}


@app.post("/api/epr/retire")
def retire_pack_to_epr(req: RetireEprRequest) -> dict:
    """Hand over end-of-life or quarantined battery to CPCB recycler and log EPR fee."""
    with get_conn() as conn:
        pack = conn.execute("SELECT * FROM packs WHERE bpan_id = ?", (req.bpan_id,)).fetchone()
        if not pack:
            raise HTTPException(status_code=404, detail=f"BPAN {req.bpan_id} not found")
        if pack["status"] == "RECYCLED_EPR":
            raise HTTPException(status_code=400, detail="Pack already logged with CPCB recycler")

        now = datetime.now(timezone.utc).isoformat()
        commission_inr = int(round(req.weight_kg * req.rate_per_kg_inr))
        epr_id = f"EPR-{uuid.uuid4().hex[:6].upper()}"
        cert_no = f"CPCB-BWMR-ASM-{datetime.now(timezone.utc).strftime('%Y')}-{uuid.uuid4().hex[:4].upper()}"

        conn.execute(
            """
            UPDATE packs
            SET status = 'RECYCLED_EPR', assigned_vendor = NULL, unlocked_until = NULL
            WHERE bpan_id = ?
            """,
            (req.bpan_id,),
        )
        conn.execute(
            """
            INSERT INTO epr_events (id, bpan_id, recycler_name, weight_kg, commission_inr, cpcb_cert_no, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (epr_id, req.bpan_id, req.recycler_name, req.weight_kg, commission_inr, cert_no, now),
        )
        conn.execute(
            """
            INSERT INTO transactions (
                id, tx_type, bpan_id, actor_name, amount_inr, workshop_share_inr,
                kirana_share_inr, ojavin_share_inr, openpaygo_token, upi_ref, notes, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                f"TXN-{uuid.uuid4().hex[:8].upper()}",
                "EPR_COMMISSION",
                req.bpan_id,
                req.recycler_name,
                commission_inr,
                0,
                0,
                commission_inr,
                None,
                cert_no,
                f"{req.weight_kg} kg end-of-life CPCB EPR handover (@ ₹{req.rate_per_kg_inr}/kg)",
                now,
            ),
        )
        updated = dict(conn.execute("SELECT * FROM packs WHERE bpan_id = ?", (req.bpan_id,)).fetchone())
        epr_row = dict(conn.execute("SELECT * FROM epr_events WHERE id = ?", (epr_id,)).fetchone())

    return {"pack": updated, "epr_event": epr_row}


@app.get("/api/ledger")
def get_ledger(_admin: str = Depends(require_admin)) -> dict:
    """Return full transaction ledger, split summaries, and EPR recycling events (Admin Only)."""
    with get_conn() as conn:
        txs = [dict(r) for r in conn.execute("SELECT * FROM transactions ORDER BY created_at DESC").fetchall()]
        epr_events = [dict(r) for r in conn.execute("SELECT * FROM epr_events ORDER BY created_at DESC").fetchall()]

    totals = {
        "gross_inr": sum(t["amount_inr"] for t in txs),
        "workshop_inr": sum(t["workshop_share_inr"] for t in txs),
        "kirana_inr": sum(t["kirana_share_inr"] for t in txs),
        "ojavin_inr": sum(t["ojavin_share_inr"] for t in txs),
        "upi_swaps_count": sum(1 for t in txs if t["tx_type"] == "UPI_SWAP"),
        "passports_minted_count": sum(1 for t in txs if t["tx_type"] == "PASSPORT_MINT"),
        "epr_kg_recycled": sum(e["weight_kg"] for e in epr_events),
    }
    return {"transactions": txs, "epr_events": epr_events, "totals": totals}


# Serve built React SPA and static assets for non-API routes (locally & on Vercel)
_DIST_DIR = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"
if _DIST_DIR.exists():
    assets_dir = _DIST_DIR / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_spa(full_path: str):
        """Serve built React SPA for non-API routes."""
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found")
        target = _DIST_DIR / full_path
        if full_path and target.exists() and target.is_file():
            return FileResponse(target)
        return FileResponse(
            _DIST_DIR / "index.html",
            headers={"Cache-Control": "no-store, no-cache, must-revalidate, max-age=0"},
        )
