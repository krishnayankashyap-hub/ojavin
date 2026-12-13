"""SQLite persistence and Assam Pilot seed state for Ojavin OS."""

from __future__ import annotations

import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Iterator

from .diagnostics import generate_bpan_id

DEFAULT_DB_PATH = Path(__file__).resolve().parent.parent / "data" / "ojavin.db"


def get_db_path() -> Path:
    """Resolve database path, supporting tests and read-only serverless /tmp."""
    env_path = os.environ.get("OJAVIN_DB_PATH")
    if env_path:
        path = Path(env_path)
    elif os.environ.get("VERCEL") or not os.access(Path(__file__).resolve().parent.parent, os.W_OK):
        path = Path("/tmp/ojavin_data/ojavin.db")
    else:
        path = DEFAULT_DB_PATH
    path.parent.mkdir(parents=True, exist_ok=True)
    return path


@contextmanager
def get_conn() -> Iterator[sqlite3.Connection]:
    """Yield a SQLite connection configured with row-dict access."""
    conn = sqlite3.connect(get_db_path(), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    """Create schema tables and seed Assam Pilot data if empty."""
    with get_conn() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS hubs (
                hub_id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                area TEXT NOT NULL,
                city TEXT NOT NULL,
                keeper_name TEXT NOT NULL,
                slots_total INTEGER NOT NULL,
                slots_occupied INTEGER NOT NULL,
                rack_power_w INTEGER NOT NULL,
                monthly_earnings_inr INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS packs (
                bpan_id TEXT PRIMARY KEY,
                source_vehicle TEXT NOT NULL,
                chemistry TEXT NOT NULL,
                nominal_capacity_kwh REAL NOT NULL,
                soh_percent REAL NOT NULL,
                soc_percent INTEGER NOT NULL,
                dcir_mohm REAL NOT NULL,
                cell_imbalance_mv REAL NOT NULL,
                thermal_rise_c REAL NOT NULL,
                safety_grade TEXT NOT NULL,
                status TEXT NOT NULL,
                workshop_id TEXT NOT NULL,
                workshop_name TEXT NOT NULL,
                hub_id TEXT NOT NULL,
                assigned_vendor TEXT,
                last_token TEXT,
                ble_frame_hex TEXT,
                token_counter INTEGER NOT NULL DEFAULT 1,
                unlocked_until TEXT,
                total_swaps INTEGER NOT NULL DEFAULT 0,
                second_life_cycles INTEGER NOT NULL DEFAULT 0,
                temp_c REAL NOT NULL DEFAULT 30.2,
                sha256_hash TEXT NOT NULL,
                tested_at TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS transactions (
                id TEXT PRIMARY KEY,
                tx_type TEXT NOT NULL,
                bpan_id TEXT NOT NULL,
                actor_name TEXT NOT NULL,
                amount_inr INTEGER NOT NULL,
                workshop_share_inr INTEGER NOT NULL DEFAULT 0,
                kirana_share_inr INTEGER NOT NULL DEFAULT 0,
                ojavin_share_inr INTEGER NOT NULL DEFAULT 0,
                openpaygo_token TEXT,
                upi_ref TEXT,
                notes TEXT,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS epr_events (
                id TEXT PRIMARY KEY,
                bpan_id TEXT NOT NULL,
                recycler_name TEXT NOT NULL,
                weight_kg REAL NOT NULL,
                commission_inr INTEGER NOT NULL,
                cpcb_cert_no TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            """
        )

        count = conn.execute("SELECT COUNT(*) FROM packs").fetchone()[0]
        if count == 0:
            _seed_initial_data(conn)


def _seed_initial_data(conn: sqlite3.Connection) -> None:
    """Seed realistic Guwahati / Assam Ground Pilot records."""
    now = datetime.now(timezone.utc)

    hubs = [
        ("HUB-FANCY-01", "Das Kirana & Tea Hub", "Fancy Bazar", "Guwahati", "Bimal Das", 10, 8, 320, 1480),
        ("HUB-BEL-02", "Maa Kamakhya Provision Hub", "Beltola Market", "Guwahati", "Rina Kalita", 10, 7, 290, 1290),
        ("HUB-PAN-03", "Brahmaputra Stationery & Tea", "Pan Bazar", "Guwahati", "Naren Bora", 8, 5, 180, 920),
    ]
    conn.executemany(
        """
        INSERT INTO hubs (hub_id, name, area, city, keeper_name, slots_total, slots_occupied, rack_power_w, monthly_earnings_inr)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        hubs,
    )

    seeded_packs = [
        {
            "bpan_id": generate_bpan_id("LFP", "ASM", 101),
            "source_vehicle": "E-Rickshaw (Raju Fleet #AS01-ER-4418)",
            "chemistry": "LFP",
            "nominal_capacity_kwh": 1.2,
            "soh_percent": 78.4,
            "soc_percent": 82,
            "dcir_mohm": 17.8,
            "cell_imbalance_mv": 18.0,
            "thermal_rise_c": 1.4,
            "safety_grade": "GRADE_A",
            "status": "ACTIVE_UNLOCKED",
            "workshop_id": "WS-GHY-01",
            "workshop_name": "Kamakhya EV RePower Works, Guwahati",
            "hub_id": "HUB-FANCY-01",
            "assigned_vendor": "Ramesh Momo & Tea Cart (Fancy Bazar)",
            "last_token": "482-917-304",
            "ble_frame_hex": "4F4A000C18A4B92C11",
            "token_counter": 12,
            "unlocked_until": (now + timedelta(hours=18, minutes=30)).isoformat(),
            "total_swaps": 42,
            "second_life_cycles": 44,
            "temp_c": 31.4,
            "sha256_hash": "9f4c8e2b7a14d0c5f6e892a31b7d4c6e5f0a1234bcde9876543210fedcba9012",
            "tested_at": (now - timedelta(days=45)).isoformat(),
            "created_at": (now - timedelta(days=45)).isoformat(),
        },
        {
            "bpan_id": generate_bpan_id("LFP", "ASM", 102),
            "source_vehicle": "E-Rickshaw (Assam Fleet #AS01-ER-2910)",
            "chemistry": "LFP",
            "nominal_capacity_kwh": 1.2,
            "soh_percent": 76.2,
            "soc_percent": 94,
            "dcir_mohm": 19.4,
            "cell_imbalance_mv": 22.0,
            "thermal_rise_c": 1.7,
            "safety_grade": "GRADE_A",
            "status": "ACTIVE_UNLOCKED",
            "workshop_id": "WS-GHY-01",
            "workshop_name": "Kamakhya EV RePower Works, Guwahati",
            "hub_id": "HUB-BEL-02",
            "assigned_vendor": "Rekha Devi Vegetable Stall (Beltola)",
            "last_token": "719-034-851",
            "ble_frame_hex": "4F4A000918C21F8A09",
            "token_counter": 9,
            "unlocked_until": (now + timedelta(hours=21, minutes=10)).isoformat(),
            "total_swaps": 31,
            "second_life_cycles": 33,
            "temp_c": 30.8,
            "sha256_hash": "1c8a7d6f5e4b3a2910fedcba9876543210abcdef0123456789abcdef88776655",
            "tested_at": (now - timedelta(days=34)).isoformat(),
            "created_at": (now - timedelta(days=34)).isoformat(),
        },
        {
            "bpan_id": generate_bpan_id("LFP", "ASM", 103),
            "source_vehicle": "2W Grocery Delivery Pack (#2W-774)",
            "chemistry": "LFP",
            "nominal_capacity_kwh": 1.2,
            "soh_percent": 80.1,
            "soc_percent": 100,
            "dcir_mohm": 16.1,
            "cell_imbalance_mv": 14.0,
            "thermal_rise_c": 1.2,
            "safety_grade": "GRADE_A",
            "status": "READY_AT_HUB",
            "workshop_id": "WS-GHY-02",
            "workshop_name": "Brahmaputra Cell Care, Beltola",
            "hub_id": "HUB-FANCY-01",
            "assigned_vendor": None,
            "last_token": None,
            "ble_frame_hex": None,
            "token_counter": 5,
            "unlocked_until": None,
            "total_swaps": 28,
            "second_life_cycles": 29,
            "temp_c": 29.1,
            "sha256_hash": "2e5d4c3b2a1908f7e6d5c4b3a2918273645566778899aabbccddeeff00112233",
            "tested_at": (now - timedelta(days=29)).isoformat(),
            "created_at": (now - timedelta(days=29)).isoformat(),
        },
        {
            "bpan_id": generate_bpan_id("LFP", "ASM", 104),
            "source_vehicle": "E-Rickshaw (Paltan Bazar #AS01-ER-8821)",
            "chemistry": "LFP",
            "nominal_capacity_kwh": 1.2,
            "soh_percent": 75.0,
            "soc_percent": 68,
            "dcir_mohm": 21.5,
            "cell_imbalance_mv": 28.0,
            "thermal_rise_c": 1.9,
            "safety_grade": "GRADE_A",
            "status": "CHARGING_03C",
            "workshop_id": "WS-GHY-01",
            "workshop_name": "Kamakhya EV RePower Works, Guwahati",
            "hub_id": "HUB-FANCY-01",
            "assigned_vendor": None,
            "last_token": None,
            "ble_frame_hex": None,
            "token_counter": 7,
            "unlocked_until": None,
            "total_swaps": 19,
            "second_life_cycles": 20,
            "temp_c": 32.0,
            "sha256_hash": "3a4b5c6d7e8f90123456789abcdef0123456789abcdef0123456789abcdef012",
            "tested_at": (now - timedelta(days=22)).isoformat(),
            "created_at": (now - timedelta(days=22)).isoformat(),
        },
        {
            "bpan_id": generate_bpan_id("LFP", "ASM", 105),
            "source_vehicle": "2W Delivery Fleet (#2W-519)",
            "chemistry": "LFP",
            "nominal_capacity_kwh": 1.2,
            "soh_percent": 68.5,
            "soc_percent": 98,
            "dcir_mohm": 28.4,
            "cell_imbalance_mv": 44.0,
            "thermal_rise_c": 2.6,
            "safety_grade": "GRADE_B",
            "status": "READY_AT_HUB",
            "workshop_id": "WS-GHY-02",
            "workshop_name": "Brahmaputra Cell Care, Beltola",
            "hub_id": "HUB-PAN-03",
            "assigned_vendor": None,
            "last_token": None,
            "ble_frame_hex": None,
            "token_counter": 4,
            "unlocked_until": None,
            "total_swaps": 14,
            "second_life_cycles": 15,
            "temp_c": 29.4,
            "sha256_hash": "4f5e6d7c8b9a0123456789abcdef0123456789abcdef0123456789abcdef4455",
            "tested_at": (now - timedelta(days=18)).isoformat(),
            "created_at": (now - timedelta(days=18)).isoformat(),
        },
        {
            "bpan_id": generate_bpan_id("LFP", "ASM", 106),
            "source_vehicle": "E-Rickshaw (Noonmati #AS01-ER-1192)",
            "chemistry": "LFP",
            "nominal_capacity_kwh": 1.2,
            "soh_percent": 74.6,
            "soc_percent": 41,
            "dcir_mohm": 22.3,
            "cell_imbalance_mv": 26.0,
            "thermal_rise_c": 2.1,
            "safety_grade": "GRADE_A",
            "status": "AUTO_LOCKED",
            "workshop_id": "WS-GHY-01",
            "workshop_name": "Kamakhya EV RePower Works, Guwahati",
            "hub_id": "HUB-BEL-02",
            "assigned_vendor": "Suresh Fruit & Juice Cart (Beltola)",
            "last_token": "204-551-912",
            "ble_frame_hex": "4F4A000618D1A4C201",
            "token_counter": 6,
            "unlocked_until": (now - timedelta(hours=2)).isoformat(),
            "total_swaps": 24,
            "second_life_cycles": 25,
            "temp_c": 29.8,
            "sha256_hash": "5a6b7c8d9e0f123456789abcdef0123456789abcdef0123456789abcdef667788",
            "tested_at": (now - timedelta(days=25)).isoformat(),
            "created_at": (now - timedelta(days=25)).isoformat(),
        },
        {
            "bpan_id": generate_bpan_id("NMC", "ASM", 107),
            "source_vehicle": "Unverified Scrap Lot #SCR-089",
            "chemistry": "NMC",
            "nominal_capacity_kwh": 1.2,
            "soh_percent": 48.2,
            "soc_percent": 15,
            "dcir_mohm": 58.6,
            "cell_imbalance_mv": 290.0,
            "thermal_rise_c": 7.8,
            "safety_grade": "QUARANTINED",
            "status": "QUARANTINED",
            "workshop_id": "WS-GHY-01",
            "workshop_name": "Kamakhya EV RePower Works, Guwahati",
            "hub_id": "HUB-FANCY-01",
            "assigned_vendor": None,
            "last_token": None,
            "ble_frame_hex": None,
            "token_counter": 0,
            "unlocked_until": None,
            "total_swaps": 0,
            "second_life_cycles": 0,
            "temp_c": 34.5,
            "sha256_hash": "6c7d8e9f0a1b23456789abcdef0123456789abcdef0123456789abcdef990011",
            "tested_at": (now - timedelta(days=6)).isoformat(),
            "created_at": (now - timedelta(days=6)).isoformat(),
        },
        {
            "bpan_id": generate_bpan_id("LFP", "ASM", 108),
            "source_vehicle": "Retired Second-Life Pack #AS01-SL-004",
            "chemistry": "LFP",
            "nominal_capacity_kwh": 1.2,
            "soh_percent": 57.4,
            "soc_percent": 10,
            "dcir_mohm": 44.2,
            "cell_imbalance_mv": 95.0,
            "thermal_rise_c": 3.4,
            "safety_grade": "GRADE_B",
            "status": "RECYCLED_EPR",
            "workshop_id": "WS-GHY-02",
            "workshop_name": "Brahmaputra Cell Care, Beltola",
            "hub_id": "HUB-PAN-03",
            "assigned_vendor": None,
            "last_token": None,
            "ble_frame_hex": None,
            "token_counter": 18,
            "unlocked_until": None,
            "total_swaps": 94,
            "second_life_cycles": 98,
            "temp_c": 27.5,
            "sha256_hash": "7d8e9f0a1b2c3456789abcdef0123456789abcdef0123456789abcdef223344",
            "tested_at": (now - timedelta(days=120)).isoformat(),
            "created_at": (now - timedelta(days=120)).isoformat(),
        },
    ]

    for p in seeded_packs:
        conn.execute(
            """
            INSERT INTO packs (
                bpan_id, source_vehicle, chemistry, nominal_capacity_kwh, soh_percent,
                soc_percent, dcir_mohm, cell_imbalance_mv, thermal_rise_c, safety_grade,
                status, workshop_id, workshop_name, hub_id, assigned_vendor, last_token,
                ble_frame_hex, token_counter, unlocked_until, total_swaps, second_life_cycles,
                temp_c, sha256_hash, tested_at, created_at
            ) VALUES (
                :bpan_id, :source_vehicle, :chemistry, :nominal_capacity_kwh, :soh_percent,
                :soc_percent, :dcir_mohm, :cell_imbalance_mv, :thermal_rise_c, :safety_grade,
                :status, :workshop_id, :workshop_name, :hub_id, :assigned_vendor, :last_token,
                :ble_frame_hex, :token_counter, :unlocked_until, :total_swaps, :second_life_cycles,
                :temp_c, :sha256_hash, :tested_at, :created_at
            )
            """,
            p,
        )

    bpan1 = seeded_packs[0]["bpan_id"]
    bpan2 = seeded_packs[1]["bpan_id"]
    bpan8 = seeded_packs[7]["bpan_id"]

    tx_rows = [
        ("TXN-9001A", "UPI_SWAP", bpan1, "Ramesh Momo & Tea Cart", 30, 18, 6, 6, "482-917-304", "UPI17971001", "24h OpenPAYGO BLE unlock", (now - timedelta(hours=5)).isoformat()),
        ("TXN-9002B", "UPI_SWAP", bpan2, "Rekha Devi Vegetable Stall", 30, 18, 6, 6, "719-034-851", "UPI17971002", "24h OpenPAYGO BLE unlock", (now - timedelta(hours=3)).isoformat()),
        ("TXN-9003C", "PASSPORT_MINT", bpan1, "Kamakhya EV RePower Works", 1200, 0, 0, 1200, None, "B2B-SMARTLOCK-01", "Smart-Lock PCB + 21-char BPAN QR Passport", (now - timedelta(days=45)).isoformat()),
        ("TXN-9004D", "DEPOSIT_LOCK", "WS-GHY-01", "Kamakhya EV RePower Works", 1499, 0, 0, 1499, None, "DEP-PULSE-01", "Refundable Pulse-Diag tester deposit", (now - timedelta(days=48)).isoformat()),
        ("TXN-9005E", "EPR_COMMISSION", bpan8, "NorthEast EcoRecycle CPCB", 280, 0, 0, 280, None, "EPR-2026-088", "14 kg LFP pack CPCB formal recycler handover (₹20/kg)", (now - timedelta(days=2)).isoformat()),
    ]
    conn.executemany(
        """
        INSERT INTO transactions (
            id, tx_type, bpan_id, actor_name, amount_inr, workshop_share_inr,
            kirana_share_inr, ojavin_share_inr, openpaygo_token, upi_ref, notes, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        tx_rows,
    )

    conn.execute(
        """
        INSERT INTO epr_events (id, bpan_id, recycler_name, weight_kg, commission_inr, cpcb_cert_no, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (
            "EPR-001",
            bpan8,
            "NorthEast EcoRecycle Pvt Ltd (CPCB Reg)",
            14.0,
            280,
            "CPCB-BWMR-ASM-2026-0412",
            (now - timedelta(days=2)).isoformat(),
        ),
    )
