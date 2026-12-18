"""4-Wire Kelvin DCIR Pulse Diagnostic & 21-Character BPAN Generator."""

from __future__ import annotations

import hashlib
import math
import uuid
from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, Field


Chemistry = Literal["LFP", "NMC"]
SafetyGrade = Literal["GRADE_A", "GRADE_B", "QUARANTINED"]


class PulseSample(BaseModel):
    """Single time-series point on the stepped Kelvin pulse curve."""

    sec: float
    phase: Literal["OCV_REST", "DCIR_PULSE", "RELAXATION"]
    voltage_v: float
    current_a: float
    temp_c: float


class DiagnosticRequest(BaseModel):
    """Input telemetry captured from ESP32-S3/C3 + 16-bit ADS1115 + 4-wire Kelvin tester."""

    source_vehicle: str = Field(..., min_length=2, max_length=80)
    workshop_id: str = Field(default="WS-GHY-01")
    workshop_name: str = Field(default="Kamakhya EV RePower Works, Guwahati")
    hub_id: str = Field(default="HUB-FANCY-01")
    chemistry: Chemistry = "LFP"
    series_cells: int = Field(default=8, ge=1, le=24)
    nominal_capacity_kwh: float = Field(default=1.2, gt=0.005, le=20.0)
    physical_swelling: bool = False
    thermal_leak: bool = False
    resting_ocv_v: float = Field(default=26.4, gt=1.8, le=90.0)
    cell_voltages_v: list[float] = Field(
        default_factory=lambda: [3.30, 3.31, 3.29, 3.30, 3.31, 3.29, 3.30, 3.30],
        min_length=1,
    )
    pulse_current_a: float = Field(default=10.0, gt=0.1, le=60.0)
    pulse_drop_v: float = Field(default=0.18, gt=0.001, le=10.0)
    relaxation_recovery_v: float = Field(default=0.15, ge=0.0, le=10.0)
    temp_start_c: float = Field(default=29.5, ge=10.0, le=60.0)
    temp_end_c: float = Field(default=31.2, ge=10.0, le=90.0)
    measured_curve: list[PulseSample] | None = None


class DiagnosticResult(BaseModel):
    """Verified diagnostic outcome, BPAN identity, and SHA-256 certificate."""

    bpan_id: str
    passed: bool
    safety_grade: SafetyGrade
    grade_label: str
    soh_percent: float
    dcir_mohm: float
    cell_imbalance_mv: float
    relaxation_ratio: float
    thermal_rise_c: float
    estimated_rul_years: str
    rejection_reasons: list[str]
    sha256_hash: str
    tested_at: str
    curve: list[PulseSample]


def generate_bpan_id(chemistry: Chemistry, region_code: str = "ASM", seq: int | None = None) -> str:
    """Generate a deterministic-length 21-character MoRTH-aligned BPAN identifier.

    Format (21 chars): IN + OJV + <CHEM:3> + <YY:2> + <REG:3> + <SEQ:5> + <CHK:3>
    Example: INOJVLFP26ASM00042A7X
    """
    yr = datetime.now(timezone.utc).strftime("%y")
    chem_code = chemistry.upper().ljust(3, "X")[:3]
    reg = region_code.upper().ljust(3, "X")[:3]
    seq_num = seq if seq is not None else int(uuid.uuid4().int % 99999)
    seq_str = f"{seq_num:05d}"
    base = f"INOJV{chem_code}{yr}{reg}{seq_str}"
    chk = hashlib.sha256(base.encode("utf-8")).hexdigest()[:3].upper()
    bpan = f"{base}{chk}"
    assert len(bpan) == 21, f"Expected 21-char BPAN, got {len(bpan)}"
    return bpan


def _build_pulse_curve(req: DiagnosticRequest, thermal_rise: float) -> list[PulseSample]:
    """Synthesize physically consistent 180-second 4-wire Kelvin pulse telemetry."""
    samples: list[PulseSample] = []
    ocv = req.resting_ocv_v
    drop = req.pulse_drop_v
    recovered = min(req.relaxation_recovery_v, drop)
    steady_sag = drop - recovered

    for idx in range(0, 181, 5):
        if idx < 30:
            # 0-25s: OCV stabilization
            v = round(ocv + math.sin(idx * 0.2) * 0.002, 3)
            c = 0.0
            t = round(req.temp_start_c, 2)
            phase: Literal["OCV_REST", "DCIR_PULSE", "RELAXATION"] = "OCV_REST"
        elif idx <= 120:
            # 30-120s: Stepped DCIR pulse load
            progress = (idx - 30) / 90.0
            instant_ir_drop = drop * 0.68
            diffusion_drop = drop * 0.32 * (1 - math.exp(-3.0 * progress))
            v = round(ocv - instant_ir_drop - diffusion_drop, 3)
            c = round(req.pulse_current_a, 2)
            t = round(req.temp_start_c + thermal_rise * progress, 2)
            phase = "DCIR_PULSE"
        else:
            # 125-180s: Voltage relaxation recovery curve
            progress = (idx - 120) / 60.0
            recovery_now = recovered * (1 - math.exp(-4.2 * progress))
            v = round(ocv - drop + recovery_now, 3)
            c = 0.0
            t = round(req.temp_end_c - thermal_rise * 0.15 * progress, 2)
            phase = "RELAXATION"

        samples.append(
            PulseSample(
                sec=idx,
                phase=phase,
                voltage_v=v,
                current_a=c,
                temp_c=t,
            )
        )
    return samples


def run_pulse_diagnostic(req: DiagnosticRequest, next_seq: int | None = None) -> DiagnosticResult:
    """Evaluate battery safety, compute DCIR & SoH, and issue SHA-256 certificate."""
    cell_min = min(req.cell_voltages_v)
    cell_max = max(req.cell_voltages_v)
    cell_imbalance_mv = round((cell_max - cell_min) * 1000.0, 1)
    dcir_mohm = round((req.pulse_drop_v / req.pulse_current_a) * 1000.0, 2)
    relaxation_ratio = round(min(req.relaxation_recovery_v / req.pulse_drop_v, 1.0), 3)
    thermal_rise_c = round(req.temp_end_c - req.temp_start_c, 2)

    rejection_reasons: list[str] = []
    if req.physical_swelling:
        rejection_reasons.append("Physical pouch/prismatic swelling detected during intake screen")
    if req.thermal_leak:
        rejection_reasons.append("Electrolyte leakage or burnt terminal insulation detected")
    if req.chemistry == "NMC":
        # Enforce stricter LFP-first safety margins for NMC packs
        if cell_imbalance_mv > 75.0:
            rejection_reasons.append(f"NMC strict cell imbalance limit exceeded ({cell_imbalance_mv} mV > 75 mV)")
        if thermal_rise_c > 4.0:
            rejection_reasons.append(f"NMC strict thermal rise limit exceeded (+{thermal_rise_c}°C > +4.0°C)")
    if cell_imbalance_mv > 120.0:
        rejection_reasons.append(f"Severe cell voltage delta ({cell_imbalance_mv} mV > 120 mV threshold)")
    if dcir_mohm > 48.0:
        rejection_reasons.append(f"High DC internal resistance ({dcir_mohm} mΩ > 48 mΩ safe threshold)")
    if thermal_rise_c > 6.0:
        rejection_reasons.append(f"Abnormal pulse heating (+{thermal_rise_c}°C > +6.0°C fire-risk flag)")
    if cell_min < 2.5:
        rejection_reasons.append(f"Deeply over-discharged cell detected ({cell_min:.2f} V < 2.50 V)")

    # Weighted SoH estimation anchored on DCIR, cell balance, thermal slope, and chemistry
    dcir_penalty = max(0.0, (dcir_mohm - 12.0) * 0.72)
    imbalance_penalty = max(0.0, (cell_imbalance_mv - 15.0) * 0.14)
    thermal_penalty = max(0.0, (thermal_rise_c - 1.0) * 2.2)
    chem_bonus = 2.0 if req.chemistry == "LFP" else -2.0
    raw_soh = 89.5 + chem_bonus - dcir_penalty - imbalance_penalty - thermal_penalty
    soh_percent = round(max(32.0, min(94.0, raw_soh)), 1)

    if soh_percent < 62.0 and not rejection_reasons:
        rejection_reasons.append(f"Residual SoH too low for stationary deployment ({soh_percent}% < 62%)")

    if rejection_reasons:
        safety_grade: SafetyGrade = "QUARANTINED"
        grade_label = "REJECTED — Send to CPCB Authorized Recycler"
        passed = False
        rul = "0 yrs (Quarantined)"
    elif soh_percent >= 74.0:
        safety_grade = "GRADE_A"
        grade_label = "GRADE A — Stationary Cart & Fan Certified"
        passed = True
        rul = "4–6 Years"
    else:
        safety_grade = "GRADE_B"
        grade_label = "GRADE B — Light LED & USB/Soundbox Only"
        passed = True
        rul = "2–4 Years"

    bpan_id = generate_bpan_id(req.chemistry, region_code="ASM", seq=next_seq)
    tested_at = datetime.now(timezone.utc).isoformat()
    payload = f"{bpan_id}|{req.chemistry}|{soh_percent}|{dcir_mohm}|{cell_imbalance_mv}|{tested_at}"
    sha256_hash = hashlib.sha256(payload.encode("utf-8")).hexdigest()

    curve = (
        req.measured_curve
        if req.measured_curve and len(req.measured_curve) >= 3
        else _build_pulse_curve(req, thermal_rise_c)
    )

    return DiagnosticResult(
        bpan_id=bpan_id,
        passed=passed,
        safety_grade=safety_grade,
        grade_label=grade_label,
        soh_percent=soh_percent,
        dcir_mohm=dcir_mohm,
        cell_imbalance_mv=cell_imbalance_mv,
        relaxation_ratio=relaxation_ratio,
        thermal_rise_c=thermal_rise_c,
        estimated_rul_years=rul,
        rejection_reasons=rejection_reasons,
        sha256_hash=sha256_hash,
        tested_at=tested_at,
        curve=curve,
    )


DIAGNOSTIC_PRESETS: dict[str, dict] = {
    "raju_healthy_lfp": {
        "name": "Raju's E-Rickshaw Pack (Healthy LFP)",
        "description": "Retired 2.5-yr Guwahati e-rickshaw LFP pack. Weak on flyovers, ideal for street carts.",
        "payload": DiagnosticRequest(
            source_vehicle="E-Rickshaw (Assam Fleet #AS01-ER-4418)",
            workshop_id="WS-GHY-01",
            workshop_name="Kamakhya EV RePower Works, Guwahati",
            hub_id="HUB-FANCY-01",
            chemistry="LFP",
            series_cells=8,
            nominal_capacity_kwh=1.2,
            physical_swelling=False,
            thermal_leak=False,
            resting_ocv_v=26.48,
            cell_voltages_v=[3.31, 3.30, 3.31, 3.32, 3.31, 3.30, 3.31, 3.32],
            pulse_current_a=10.0,
            pulse_drop_v=0.17,
            relaxation_recovery_v=0.145,
            temp_start_c=28.8,
            temp_end_c=30.1,
        ).model_dump(),
    },
    "marginal_scooter_lfp": {
        "name": "Delivery 2W Fleet Pack (Grade B LFP)",
        "description": "High-mileage grocery scooter pack with mild cell drift; safe for LED + USB loads.",
        "payload": DiagnosticRequest(
            source_vehicle="2W Delivery Fleet (Beltola Hub #2W-902)",
            workshop_id="WS-GHY-02",
            workshop_name="Brahmaputra Cell Care, Beltola",
            hub_id="HUB-PAN-01",
            chemistry="LFP",
            series_cells=8,
            nominal_capacity_kwh=1.2,
            physical_swelling=False,
            thermal_leak=False,
            resting_ocv_v=26.12,
            cell_voltages_v=[3.28, 3.25, 3.29, 3.24, 3.28, 3.26, 3.27, 3.25],
            pulse_current_a=10.0,
            pulse_drop_v=0.29,
            relaxation_recovery_v=0.21,
            temp_start_c=29.2,
            temp_end_c=32.4,
        ).model_dump(),
    },
    "fire_risk_nmc": {
        "name": "Damaged Scrap Pack (Fire-Risk Reject)",
        "description": "Swollen pouch + hot cell + high internal resistance caught by Ojavin safety gate.",
        "payload": DiagnosticRequest(
            source_vehicle="Unverified Scrap Lot #SCR-109",
            workshop_id="WS-GHY-01",
            workshop_name="Kamakhya EV RePower Works, Guwahati",
            hub_id="HUB-FANCY-01",
            chemistry="NMC",
            series_cells=8,
            nominal_capacity_kwh=1.2,
            physical_swelling=True,
            thermal_leak=False,
            resting_ocv_v=25.40,
            cell_voltages_v=[3.29, 3.28, 2.94, 3.31, 3.27, 3.26, 3.30, 3.25],
            pulse_current_a=10.0,
            pulse_drop_v=0.61,
            relaxation_recovery_v=0.25,
            temp_start_c=30.0,
            temp_end_c=38.2,
        ).model_dump(),
    },
    "bench_32700_lfp": {
        "name": "Hardware Bench: 32700 LFP Cell (3.2V 6Ah)",
        "description": "Single-cell Unit B (ESP32-C3 + ADS1115 + 2.5Ω load bank) prototype benchmark profile.",
        "payload": DiagnosticRequest(
            source_vehicle="32700 LFP Bench Cell (#LFP-1S-01)",
            workshop_id="WS-GHY-01",
            workshop_name="Kamakhya EV RePower Works, Guwahati",
            hub_id="HUB-FANCY-01",
            chemistry="LFP",
            series_cells=1,
            nominal_capacity_kwh=0.0192,
            physical_swelling=False,
            thermal_leak=False,
            resting_ocv_v=3.32,
            cell_voltages_v=[3.32],
            pulse_current_a=1.28,
            pulse_drop_v=0.018,
            relaxation_recovery_v=0.015,
            temp_start_c=29.0,
            temp_end_c=29.3,
        ).model_dump(),
    },
}
