"""In-process API verification tests for Ojavin OS."""

from __future__ import annotations

import os
from pathlib import Path

import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def client(tmp_path: Path):
    """Run FastAPI against an isolated temporary SQLite database."""
    db_file = tmp_path / "test_ojavin.db"
    os.environ["OJAVIN_DB_PATH"] = str(db_file)
    os.environ["OJAVIN_ADMIN_PASSWORD"] = "ojavin@2026"
    from app.database import init_db
    from app.main import app

    init_db()
    with TestClient(app) as tc:
        yield tc
    os.environ.pop("OJAVIN_DB_PATH", None)


def _auth_headers(client: TestClient) -> dict[str, str]:
    login_res = client.post("/api/admin/login", json={"password": "ojavin@2026"})
    assert login_res.status_code == 200
    token = login_res.json()["token"]
    return {"Authorization": f"Bearer {token}"}


def test_public_stats_and_admin_auth_gate(client: TestClient) -> None:
    pub = client.get("/api/public/stats")
    assert pub.status_code == 200
    assert pub.json()["hubs_count"] == 3

    # Unauthenticated admin calls must be rejected
    assert client.get("/api/overview").status_code == 401
    assert client.get("/api/ledger").status_code == 401

    # Wrong password rejected
    bad_login = client.post("/api/admin/login", json={"password": "wrong-password"})
    assert bad_login.status_code == 401

    # Valid token accesses overview & ledger
    headers = _auth_headers(client)
    ov = client.get("/api/overview", headers=headers)
    assert ov.status_code == 200
    assert ov.json()["kpis"]["total_packs"] == 8
    assert client.get("/api/ledger", headers=headers).status_code == 200


def test_pulse_diag_mint_and_unlock_flow(client: TestClient) -> None:
    presets = client.get("/api/diagnostics/presets").json()
    healthy = presets["raju_healthy_lfp"]["payload"]

    diag_res = client.post("/api/diagnostics/run", json=healthy)
    assert diag_res.status_code == 200
    diag = diag_res.json()["diagnostic"]
    assert diag["passed"] is True
    assert diag["safety_grade"] == "GRADE_A"
    assert len(diag["bpan_id"]) == 21
    assert len(diag["curve"]) == 37

    bpan_id = diag["bpan_id"]

    # Unlock via ₹30 UPI OpenPAYGO
    unlock_res = client.post(
        "/api/paygo/unlock",
        json={"bpan_id": bpan_id, "vendor_name": "Biju Chai Cart", "hours": 24},
    )
    assert unlock_res.status_code == 200
    payment = unlock_res.json()["payment"]
    assert payment["amount_inr"] == 30
    assert payment["split_workshop_inr"] == 18
    assert payment["split_kirana_inr"] == 6
    assert payment["split_ojavin_inr"] == 6
    assert len(payment["openpaygo_token"]) == 11
    assert unlock_res.json()["pack"]["status"] == "ACTIVE_UNLOCKED"

    # Trigger tamper lockout
    tamper_res = client.post(
        "/api/paygo/tamper",
        json={"bpan_id": bpan_id, "mode": "TAMPER_LOCKED"},
    )
    assert tamper_res.status_code == 200
    assert tamper_res.json()["pack"]["status"] == "TAMPER_LOCKED"

    # Recharge at Kirana 0.3C rack
    charge_res = client.post("/api/paygo/charge", json={"bpan_id": bpan_id})
    assert charge_res.status_code == 200
    assert charge_res.json()["pack"]["status"] == "READY_AT_HUB"
    assert charge_res.json()["pack"]["soc_percent"] == 100


def test_fire_risk_quarantine_blocks_rental_and_retires_to_epr(client: TestClient) -> None:
    presets = client.get("/api/diagnostics/presets").json()
    unsafe = presets["fire_risk_nmc"]["payload"]

    diag_res = client.post("/api/diagnostics/run", json=unsafe)
    assert diag_res.status_code == 200
    diag = diag_res.json()["diagnostic"]
    assert diag["passed"] is False
    assert diag["safety_grade"] == "QUARANTINED"
    assert len(diag["rejection_reasons"]) >= 2

    bpan_id = diag["bpan_id"]
    unlock_res = client.post(
        "/api/paygo/unlock",
        json={"bpan_id": bpan_id, "vendor_name": "Blocked Vendor", "hours": 24},
    )
    assert unlock_res.status_code == 400

    epr_res = client.post(
        "/api/epr/retire",
        json={"bpan_id": bpan_id, "weight_kg": 15.0, "rate_per_kg_inr": 20},
    )
    assert epr_res.status_code == 200
    assert epr_res.json()["pack"]["status"] == "RECYCLED_EPR"
    assert epr_res.json()["epr_event"]["commission_inr"] == 300


def test_vercel_rewrite_middleware_restores_paths(tmp_path: Path) -> None:
    import sys

    root_dir = Path(__file__).resolve().parent.parent.parent
    if str(root_dir) not in sys.path:
        sys.path.insert(0, str(root_dir))
    os.environ["OJAVIN_DB_PATH"] = str(tmp_path / "vercel_test.db")
    os.environ["OJAVIN_ADMIN_PASSWORD"] = "ojavin@2026"
    from api.index import app as vercel_app

    with TestClient(vercel_app) as tc:
        r1 = tc.get("/api/index.py?__ojavin_path=diagnostics/presets")
        assert r1.status_code == 200
        assert "raju_healthy_lfp" in r1.json()

        r2 = tc.get("/api/index.py?__ojavin_path=packs&status=READY_AT_HUB")
        assert r2.status_code == 200
        assert len(r2.json()) >= 1

        r3 = tc.post("/api/index.py?__ojavin_path=admin/login", json={"password": "ojavin@2026"})
        assert r3.status_code == 200
        assert "token" in r3.json()

        # Verify SPA root, portal routes, and artwork assets resolve cleanly
        assert tc.get("/").status_code == 200
        assert "text/html" in tc.get("/workshop").headers.get("content-type", "")
        assert tc.get("/art/hero-raw-street.jpg").status_code == 200
    os.environ.pop("OJAVIN_DB_PATH", None)


def test_single_cell_32700_and_measured_curve(client: TestClient) -> None:
    presets = client.get("/api/diagnostics/presets").json()
    assert "bench_32700_lfp" in presets

    payload = presets["bench_32700_lfp"]["payload"]
    payload["measured_curve"] = [
        {"sec": 0.0, "phase": "OCV_REST", "voltage_v": 3.321, "current_a": 0.0, "temp_c": 29.0},
        {"sec": 5.0, "phase": "DCIR_PULSE", "voltage_v": 3.303, "current_a": 1.28, "temp_c": 29.2},
        {"sec": 12.0, "phase": "RELAXATION", "voltage_v": 3.318, "current_a": 0.0, "temp_c": 29.3},
    ]

    res = client.post("/api/diagnostics/run", json=payload)
    assert res.status_code == 200
    diag = res.json()["diagnostic"]
    assert diag["passed"] is True
    assert diag["safety_grade"] == "GRADE_A"
    assert len(diag["curve"]) == 3
    assert diag["curve"][1]["voltage_v"] == 3.303
