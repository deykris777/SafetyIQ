# SafetyIQ — AI-Powered Industrial Safety Intelligence Platform

> **Hackathon Prototype** · Compound Risk Detection for Zero-Harm Operations

---

## The Problem: Vizag 2025

On 23 January 2025, a coke oven explosion at Visakhapatnam Steel Plant killed 8 workers.
Post-incident investigation revealed that gas sensors **had recorded warning signals** in the
30 minutes before the explosion — but no system correlated them with the active hot-work
permit in the same zone in time to intervene.

**The data existed. The intelligence layer did not.**

This platform demonstrates that a compound-risk engine — one that correlates gas concentration
trends, permit-to-work activity, and worker proximity — can fire an actionable alert **8 minutes
before** a single-sensor threshold breach, giving operators a real intervention window.

---

## What This System Catches That Single Sensors Miss

| Signal                     | Single Sensor Baseline | SafetyIQ Compound Engine |
|----------------------------|-----------------------|--------------------------|
| Gas at 70% LEL             | No alert              | Contributing signal (+40) |
| Hot Work permit active     | Not tracked           | Contributing signal (+35) |
| Worker in zone             | Not tracked           | Contributing signal (+25) |
| **All 3 co-occurring**     | **Still no alert**    | **COMPOUND ALERT ⚠️**     |
| Gas reaches 100% LEL       | Alert fires (T=50)    | Alert already at T=42     |
| **Lead time**              | **0 minutes**         | **8 minutes**             |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  SIMULATION LAYER (Python — scenario_engine.py)                 │
│                                                                 │
│  gas_simulator.py ──┐                                           │
│  ptw_simulator.py ──┼──► scenario_engine.py ──► 60-tick cache  │
│  worker_simulator.py┘           │                               │
│  plant_layout.py ───────────────┘                               │
└────────────────────────────┬────────────────────────────────────┘
                             │
┌────────────────────────────▼────────────────────────────────────┐
│  RISK CORRELATION ENGINE (risk_engine.py)                       │
│  Rule-based scoring: gas + PTW + worker proximity               │
│  Compound flag: score ≥ 70 AND ≥ 2 signals                     │
│  Plain-language reason for every alert (explainability)         │
└────────────────────────────┬────────────────────────────────────┘
                             │
┌────────────────────────────▼────────────────────────────────────┐
│  FASTAPI BACKEND (main.py)                                      │
│  GET /api/info   GET /api/state/{tick}   GET /api/timeline      │
│  WS  /ws/stream  (play / pause / seek)                         │
└────────────────────────────┬────────────────────────────────────┘
                             │
┌────────────────────────────▼────────────────────────────────────┐
│  REACT FRONTEND (Vite)                                          │
│  PlantHeatmap.jsx — SVG zone grid, worker markers, PTW badges  │
│  AlertPanel.jsx  — compound alerts, lead-time hero metric       │
│  TimelineScrubber.jsx — play/pause/seek/speed controls          │
│  ComparisonChart.jsx — before vs. after chart (Recharts)        │
└─────────────────────────────────────────────────────────────────┘
```

---

## Quick Start

### 1. Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
# → http://localhost:8000
# → API docs: http://localhost:8000/docs
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

### 3. Run the Demo

Open **http://localhost:5173**, press **▶ Play**, and watch:
- T=30: PTW permit P-1042 (Hot Work) issued for Gas Holder East
- T=35: Gas concentration begins rising
- T=38: Worker "Arjun Kumar" enters the zone (RFID marker turns red)
- **T=42: COMPOUND ALERT fires — 8 minutes before threshold breach**
- T=50: Gas hits 100% LEL (the point a single sensor would have fired)

Use the **⚠T42** button to jump directly to the compound alert moment.

---

## Key Demo Metrics

| Metric | Value |
|--------|-------|
| Compound alert tick | T=42 |
| Threshold breach tick | T=50 |
| **Lead time** | **8 minutes** |
| Signals correlated | Gas 55.1% LEL + Hot Work PTW P-1042 + Worker W-03 (Arjun Kumar) in zone |
| False negative reduction | Single sensor = 0 min warning; Compound = 8 min warning |

---

## Plant Layout

8 zones modelled on a Visakhapatnam-style integrated steel plant:

| Zone | Name | Hazard Class |
|------|------|-------------|
| Z1 | Coke Oven Battery 3 | Hot Work Restricted |
| Z2 | Gas Holder East *(incident zone)* | Confined Space |
| Z3 | Coal Preparation | Hot Work Restricted |
| Z4 | Blast Furnace Tap | Hot Work Restricted |
| Z5 | Maintenance Bay 2 | Normal |
| Z6 | Control Room | Normal |
| Z7 | Chemical Store | Confined Space |
| Z8 | Quenching Tower | Hot Work Restricted |

---

## Data Disclaimer

All sensor readings, permit records, and worker location data are **synthetically generated**
using a deterministic simulator (seed=42 for exact replay). Distributions are modelled
on DGFASLI/OISD steel plant incident pattern analysis. **This is not real telemetry.**

---

## Roadmap (Out of Scope for Prototype)

| Feature | Description |
|---------|-------------|
| 🎥 CCTV Intelligence | Real-time CV inference for PPE compliance, zone intrusion |
| 📚 Regulatory RAG | NLP over OISD/DGMS/DGFASLI standards for permit guidance |
| 📣 Emergency Orchestration | Multi-channel alert escalation (SMS, PA, evacuation routes) |
| 🤖 ML Risk Scoring | Gradient-boosted model trained on historical incident data |
| 🔗 SCADA Integration | Live OPC-UA / Modbus connector replacing synthetic generator |
| 👥 Multi-tenancy | Per-plant configurations, role-based access control |
