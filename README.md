<div align="center">

<a href="https://ojavin.vercel.app">
  <img src="docs/animations/ojavin-hero.gif" alt="Ojavin — Sustainable, Safe, Smart Second-Life EV Batteries" width="100%" />
</a>

<br />

# OJAVIN — The Second-Life EV Battery Operating System

**Test • Trace • Unlock** — Turning retired EV batteries into certified, ₹30/day pay-as-you-go clean power for India's street vendors.

[![Live Production](https://img.shields.io/badge/LIVE_DEMO-ojavin.vercel.app-132528?style=for-the-badge&logo=vercel&logoColor=BDFF69)](https://ojavin.vercel.app)
[![Frontend](https://img.shields.io/badge/React_19_+_Vite_6-Tailwind_v4-20552F?style=for-the-badge&logo=react&logoColor=white)](frontend/package.json)
[![Backend](https://img.shields.io/badge/FastAPI_+_SQLite-BPAN_Core-0B1719?style=for-the-badge&logo=fastapi&logoColor=BDFF69)](backend/app/main.py)
[![Tests](https://img.shields.io/badge/Pytest-4%2F4_Passing-20552F?style=for-the-badge&logo=pytest&logoColor=BDFF69)](backend/tests/test_api.py)

> *"Jis EV battery ko duniya 'dead kachra' samajh ke phenk deti hai — Ojavin usi ko 3 minute mein test aur certify karke, ek street vendor ke liye ₹30/day ki clean roshni aur rozgaar mein badal deta hai."*

</div>

---

<p align="center">
  <img src="docs/animations/ojavin-pulse-wave.svg" alt="4-Wire Kelvin Pulse-Diag Telemetry Waveform" width="100%" />
</p>

## Why Ojavin Exists — The Two-Sided Crisis

| Problem Side | Ground Reality | Scale & Source |
| :--- | :--- | :--- |
| **Retired EV Packs** | 2W / 3W lithium packs retire at **70–80% SoH**—too weak for EV flyovers, yet capable of **4–6 years** of safe stationary power—getting dumped due to lack of cheap safety screening. | **128 GWh** EoL wave by 2030 vs **~2 GWh** formal recycling capacity *(NITI Aayog / NRDC)*; **₹1.01L Cr** recoverable economic value *(CSEP Sept 2026)* |
| **Street Micro-Power** | Roadside evening vendors pay **₹100–₹150/night** for smoky petrol/diesel generators or heavy lead-acid batteries to run 2 bulbs, a fan, and a UPI soundbox. | **81 Lakh+** digitized urban vendors (**46% women**) under **PM SVANidhi** spending ₹7,500+ Cr/yr on dirty fuel |

Ojavin bridges both worlds **without factory CapEx**: we equip existing local EV workshops with our **Diagnostic + BPAN QR + OpenPAYGO Lock OS** and place cool **0.3C daytime charging racks** inside neighborhood *kirana* shops.

---

## Animated Hardware CAD Architecture (`#hardware`)

Scroll-driven interactive 3D cutaway on **[ojavin.vercel.app/#hardware](https://ojavin.vercel.app/#hardware)** disassembles the IP65 monsoon enclosure step-by-step across Desktop & Mobile with interactive leader callouts:

<p align="center">
  <img src="docs/animations/ojavin-cad-explode.gif" alt="Ojavin Hardware Box Scroll Assemble and Explode CAD Animation" width="100%" />
</p>

| Callout | Subsystem | Engineering Stack | Safety & Anti-Theft Role |
| :---: | :--- | :--- | :--- |
| **01** | **IP65 Rugged Lid & BPAN** | UL94 V-0 Polycarbonate • Tamper Micro-Switch | Monsoon-sealed lid with laser-etched 21-char QR Passport; opening triggers immediate BMS lockout |
| **02** | **ESP32-C3 + Smart BMS** | Zero-SIM **BLE 5.0** • **HMAC-SHA256** • **55°C** Cutoff | Replaces ₹60/mo IoT SIMs with offline 9-digit **OpenPAYGO** tokens relayed via any smartphone Bluetooth |
| **03** | **1.2 kWh Graded LFP Array** | LFP-First Intake • **4-Wire Kelvin DCIR (<48 mΩ)** | Screens voltage relaxation recovery & 8-cell imbalance delta to quarantine fire hazards before repacking |
| **04** | **Copper Busbars & Tray** | Nickel-Plated Cu Links • Silicone Gasket • Dual NTC | Low-resistance stationary current bus with continuous dual-point thermal protection |

<details>
<summary><strong>Inspect Verified Live Screenshots (Desktop 1440×900 & Mobile 390×844)</strong></summary>

<br />

| Desktop CAD Cutaway (`1440×900`) | Mobile Responsive Stage (`390×844`) |
| :---: | :---: |
| <img src="docs/screenshots/cad-desktop.png" alt="Desktop Exploded CAD Screenshot" width="540" /> | <img src="docs/screenshots/cad-mobile.png" alt="Mobile Exploded CAD Screenshot" width="210" /> |

</details>

---

## Circular OS & Real-Time ₹30 UPI Split Engine

<p align="center">
  <img src="docs/animations/ojavin-circular-os.gif" alt="Ojavin 5-Stage Circular Economy & ₹30 UPI Split Engine" width="100%" />
</p>

```mermaid
flowchart LR
    A["1. Retired 2W/3W Pack<br/>(Raju's E-Rickshaw • ~75% SoH)"] --> B["2. 3-Min Pulse-Diag Pro<br/>(ESP32-S3 + 16-bit ADS1115 + 4-Wire Kelvin)"]
    B -->|PASS: LFP + DCIR < 48mΩ| C["3. 21-Char BPAN QR Stamped<br/>(INOJV + CHEM + YY + REG + SEQ + CHK)"]
    B -->|FAIL: Swell / Leak / High ΔV| Q["QUARANTINED<br/>(Rental Blocked • Safe Handling)"]
    C --> D["4. Kirana 0.3C Hub Rack<br/>(Daytime Cool Charging • ₹6/Swap)"]
    D --> E["5. Ramesh ₹30 UPI Payment<br/>(Offline 9-Digit BLE Token -> 24h Power)"]
    E -->|Every Swap Settled| S["Split: ₹18 Owner | ₹6 Kirana | ₹6 Ojavin"]
    E -->|End of Second Life| F["CPCB BWMR EPR Recycler Handover"]
```

### Visual Journey — Meet Raju & Ramesh

<table>
  <tr>
    <td width="25%" align="center">
      <img src="frontend/public/art/stage-01-erickshaw.jpg" alt="Stage 01 E-Rickshaw Intake" width="100%" /><br />
      <sub><strong>01 • E-Rickshaw Intake</strong><br />75% retired pack salvaged</sub>
    </td>
    <td width="25%" align="center">
      <img src="frontend/public/art/stage-02-pulsediag.jpg" alt="Stage 02 Pulse-Diag Workbench" width="100%" /><br />
      <sub><strong>02 • 3-Min Pulse-Diag</strong><br />4-wire Kelvin curve & thermal Δ</sub>
    </td>
    <td width="25%" align="center">
      <img src="frontend/public/art/stage-04-kirana.jpg" alt="Stage 04 Kirana Hub" width="100%" /><br />
      <sub><strong>03/04 • Kirana 0.3C Rack</strong><br />Daytime neighborhood swap hub</sub>
    </td>
    <td width="25%" align="center">
      <img src="frontend/public/art/street-cart-drawing.jpg" alt="Stage 05 Ramesh Clean Cart" width="100%" /><br />
      <sub><strong>05 • Ramesh ₹30 Cart</strong><br />Zero fumes, ₹2,100+/mo saved</sub>
    </td>
  </tr>
</table>

---

## Dedicated Role Portals & Modules

Ojavin ships **5 synchronized web experiences** on top of a unified FastAPI + SQLite BPAN core:

| Route | Portal Name | Target User | Core Capabilities |
| :--- | :--- | :--- | :--- |
| **`/`** | **[Main Corporate Website](frontend/src/components/MainWebsite.tsx)** | Public, Partners & Investors | Nunam-inspired rotating hero, 10-slat Venetian cart reveal, 5-stage interactive story, scroll-scrubbed 3D CAD box |
| **`/workshop`** | **[Pulse-Diag Pro](frontend/src/components/PulseDiagModule.tsx)** | EV Refurbishers & Mechanics | Presets (`GRADE_A`, `GRADE_B`, `QUARANTINE`), 8-cell tap matrix, 180s pulse curve, automatic **21-char BPAN** minting |
| **`/vendor`** | **[Ojavin Pay & Swap](frontend/src/components/PaygoModule.tsx)** | Street Vendors & Kirana Hubs | Mobile ₹30 UPI checkout, offline 9-digit **OpenPAYGO BLE frame (`0x4F4A...`)**, cart runtime estimator, tamper lock sim |
| **`/passport`** | **[BPAN QR Explorer](frontend/src/components/PassportModule.tsx)** | Regulators, Audits & Recyclers | Verify 21-char Battery Aadhaar (`INOJVLFP...`), inspect **SHA-256** digest, print QR sticker, log **CPCB EPR** retirement |
| **`/admin`** | **[Command Centre](frontend/src/components/CommandCenter.tsx)** *(Auth Gated)* | Operations & Founder | Live Assam Pilot fleet telemetry, Kirana 0.3C slot load, safety quarantines, & real-time **₹18 / ₹6 / ₹6** split ledger |

> **Admin Console Auth:** Protected via Bearer session token at `/api/admin/login`. Default password is `ojavin@2026` (override in production with env var `OJAVIN_ADMIN_PASSWORD`).

---

## System Architecture & Repository Layout

```text
ojavin/
├── api/
│   └── index.py                     # Vercel Serverless ASGI bridge + path rewrite middleware
├── backend/
│   ├── app/
│   │   ├── main.py                  # FastAPI routes, Bearer auth gate & SPA static host
│   │   ├── diagnostics.py           # 4-wire Kelvin DCIR grader & 21-char BPAN generator
│   │   ├── paygo.py                 # HMAC-SHA256 OpenPAYGO 9-digit BLE token & ₹30 split
│   │   └── database.py              # SQLite schema & Assam Pilot seed (Vercel /tmp safe)
│   └── tests/
│       └── test_api.py              # End-to-end API, safety quarantine & middleware tests
├── frontend/
│   ├── public/art/                  # Documentary photos, architectural sketches & CAD PNG layers
│   ├── src/
│   │   ├── App.tsx                  # Client router (/workshop, /vendor, /passport, /admin)
│   │   └── components/              # MainWebsite + 4 Portal Modules
│   └── vite.config.ts               # Deterministic production chunks (ojavin-app.js / .css)
├── docs/
│   ├── animations/                  # Generated animated GIFs & SMIL pulse waveform SVG
│   └── screenshots/                 # Verified live Desktop & Mobile screenshots
└── vercel.json                      # Build pipeline, /api rewrites & HTML cache headers
```

### Cryptographic Identifiers & Protocols

1. **21-Character BPAN Format** (`backend/app/diagnostics.py`):
   ```text
   INOJV + <CHEM:3> + <YY:2> + <REG:3> + <SEQ:5> + <CHK:3>
   Example: INOJVLFP26ASM00042A7X
   ```
2. **Offline OpenPAYGO BLE Frame** (`backend/app/paygo.py`):
   ```text
   9-Digit Token: XXX-XXX-XXX (HMAC-SHA256 truncated over per-box derived key)
   GATT Frame:    [0x4F 0x4A] [Counter:2B] [Hours:1B] [HMAC_4B]
   ```

---

## FastAPI Backend Endpoints

<details>
<summary><strong>View All 14 REST & Auth Endpoints</strong></summary>

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Liveness & active SQLite DB health |
| `GET` | `/api/public/stats` | Public | Hero KPI totals (`active_fleet_packs`, `total_swaps`, vendor savings) |
| `POST` | `/api/admin/login` | Public | Verify admin password -> issues Bearer token |
| `GET` | `/api/admin/verify` | Bearer | Validate active Admin Command Centre session |
| `GET` | `/api/overview` | Bearer | Fleet telemetry, Assam kirana hub rack states, and safety counts |
| `GET` | `/api/ledger` | Bearer | Audit stream of ₹30 UPI splits & CPCB EPR recycling handovers |
| `GET` | `/api/packs` | Public | List registered second-life battery packs |
| `GET` | `/api/packs/{bpan_id}` | Public | Full diagnostic + transaction history for any 21-char BPAN |
| `GET` | `/api/diagnostics/presets` | Public | Sample ESP32-S3 telemetry payloads (`GRADE_A`, `GRADE_B`, `QUARANTINE`) |
| `POST` | `/api/diagnostics/run` | Public | Execute 4-wire Kelvin safety grading & mint BPAN certificate |
| `POST` | `/api/paygo/unlock` | Public | Process ₹30 UPI rental & mint 9-digit BLE OpenPAYGO token |
| `POST` | `/api/paygo/tamper` | Public | Simulate enclosure pry event -> immediate Smart BMS lock |
| `POST` | `/api/paygo/charge` | Public | Charge box via 0.3C kirana rack slot |
| `POST` | `/api/epr/retire` | Public | Log final CPCB BWMR end-of-life recycler handover |

</details>

---

## Local Setup & Verification

### 1. Frontend Build (`frontend/`)

```bash
cd frontend
npm install
npm run build   # Outputs deterministic assets/ojavin-app.js & .css into frontend/dist
```

### 2. Backend & Integrated Server (`backend/`)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r ../requirements.txt

# Run automated API & safety test suite
PYTHONPATH=. pytest -v

# Start FastAPI (serves API + built React SPA on http://127.0.0.1:8000)
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

- **App & Portals:** `http://127.0.0.1:8000/`
- **Interactive OpenAPI Docs:** `http://127.0.0.1:8000/docs`

---

<div align="center">
  <sub><strong>Assam Pilot Ready</strong> • Aligned with UN SDGs 1, 7, 8, 11, 12 &amp; 13 • Contact: <code>ojavinsecondlife@gmail.com</code></sub>
</div>
