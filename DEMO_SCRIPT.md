# Demo Script — SafetyIQ Judging Session

> **Total runtime**: ~6 minutes | **Presenter**: one person, one screen
> Pre-requisite: both servers running (`uvicorn` + `npm run dev`), browser open at http://localhost:5173

---

## Pre-Demo Checklist (5 min before judging)

- [ ] Backend running: `cd backend && uvicorn main:app` — confirm startup prints "Lead time: 8 minutes"
- [ ] Frontend running: `cd frontend && npm run dev`
- [ ] Browser at http://localhost:5173 — plant shows **PLANT NOMINAL** (green)
- [ ] Click **↩ Reset** to ensure T=00
- [ ] Set speed to **2×** for a snappy demo

---

## Script

### Slide 0 — Hook (30 sec)

> "On the 23rd of January 2025, eight workers died in a coke oven explosion at
> Visakhapatnam Steel Plant. The gas sensors had been logging rising concentrations
> for half an hour. A hot-work welding permit was active in the same zone.
> Nobody connected those two facts in time. The data existed — the intelligence layer
> did not. That is the problem we are solving."

*[Plant heatmap visible, all zones green/nominal]*

---

### Slide 1 — System Overview (45 sec)

> "SafetyIQ is a compound-risk detection engine. It continuously correlates three
> independent safety signals: gas sensor readings, active permit-to-work records,
> and worker RFID positions. When two or more signals co-occur in the same zone,
> it flags a compound risk — with a plain-language reason so operators know
> *exactly* what is happening and why."

*[Point to the three elements on screen: zones, PTW badges, worker dots]*

> "The plant layout here shows 8 zones. Each zone is coloured by its current risk
> level. Permits are shown as colour-coded badges. Worker positions come from
> simulated RFID beacon pings — one per minute."

---

### Slide 2 — Press Play (2 min — the main demo)

> "I'm going to run the scripted incident scenario now. Watch Gas Holder East —
> the zone second from the left in the top row."

**ACTION: Press ▶ Play (speed: 2×)**

- **T=00–29**: *[Narrate]* "All zones nominal. Gas readings fluctuating normally."
- **T=30**: *[PTW badge appears on Z2]* "A Hot Work permit has just been issued for
  Gas Holder East — arc welding on a flange seal. Permit P-1042, by Engineer Rajan."
- **T=35**: *[Z2 starts turning amber]* "Gas concentration in the zone begins rising.
  Possibly a hairline leak from the flange being worked on."
- **T=38**: *[W-03 marker enters Z2]* "Maintenance technician Arjun Kumar enters
  the zone — his RFID beacon pings inside Gas Holder East."
- **T=42 — KEY MOMENT**: *[Z2 turns red, alert panel fires, lead-time hero shows 8]*

> "**COMPOUND ALERT. T=42.** Gas is at 55.1% LEL — not yet at our high-severity
> threshold. Alone, that reading would just be a yellow flag on a dashboard nobody
> is watching. But the system also sees: Hot Work permit P-1042 is active in the
> exact same zone, and Arjun Kumar's RFID beacon just pinged inside it.
> Three independent signals, all co-occurring. Compound risk score: 85 out of 100.
> Alert fires — **8 minutes before gas hits the 100% LEL threshold breach.**"

*[Point to alert panel — read the plain-language reason aloud]*
*[Point to lead-time hero metric: "8 Minute Early Warning"]*

- **T=50**: *[Risk score maxes]* "This is where a single gas sensor would have fired —
  100% LEL threshold breach. By this point we have already had **8 minutes** to
  evacuate Arjun Kumar, suspend the hot-work permit, and isolate the zone."

---

### Slide 3 — Comparison Chart (45 sec)

*[Point to bottom chart]*

> "The chart shows this exactly. The orange line is gas concentration as a
> percentage of LEL. The red dashed line at T=42 is our compound alert —
> the system flagged danger here, at 55.1% LEL — well before any single-sensor
> threshold would have triggered. The amber dashed line at T=50
> is where a single-sensor threshold system would have fired. The green shaded
> window between them — **that is 8 minutes of saved time.** In an industrial
> incident, 8 minutes is the difference between evacuation and fatality."

---

### Slide 4 — Explainability (30 sec)

*[Point to alert panel rules]*

> "Every alert includes a plain-language explanation of exactly which rules fired
> and why. This is not a black-box score. An operator can immediately understand:
> gas at 55.1% LEL, Hot Work welding permit active for 12 minutes, worker Arjun Kumar
> standing inside the zone. Each signal alone is manageable. Together they are a
> compound emergency.
> That explainability is critical for operator trust and regulatory defensibility."

---

### Slide 5 — Roadmap (30 sec)

> "We deliberately scoped this prototype to one high-value vertical slice —
> compound risk detection. The roadmap extends to: real SCADA integration via
> OPC-UA connectors, CCTV-based PPE compliance checking, a RAG layer over
> OISD and DGMS regulatory documents, and emergency orchestration for multi-channel
> evacuation alerts. Each layer connects to the same underlying risk model."

---

### Slide 6 — Closing (15 sec)

> "The 2025 Vizag explosion was preventable. The data was there. SafetyIQ is the
> intelligence layer that connects it — before the fatality, not after."

---

## Handling Judge Questions

| Question | Answer |
|----------|--------|
| "Is this real sensor data?" | No — synthetic, deterministic simulation seeded with 42. Distributions modelled on DGFASLI/OISD incident patterns. The architecture plugs real SCADA in via OPC-UA; the risk engine doesn't change. |
| "Why rule-based, not ML?" | No labelled incident data available for training. Rule-based is fully explainable — every alert shows exactly which rule fired. ML scoring layer is roadmap item #4. |
| "What's the false positive rate?" | Tunable via COMPOUND_THRESHOLD and rule weights in risk_engine.py. In this scenario, zero false positives in T=0–41. |
| "How does it scale?" | Scenario engine pre-bakes per startup. Real deployment: stream engine processes each sensor tick in O(zones × rules) ≈ microseconds. Horizontally scalable behind a message bus (Kafka). |
| "Can it handle multiple plants?" | Not in this prototype — multi-tenancy is roadmap item #6. The plant_layout.py model is per-plant config. |

---

## Emergency Recovery

If the backend crashes mid-demo:
```
cd backend && uvicorn main:app --reload
```
The frontend will auto-reconnect and re-fetch state. Use the **⚠T42** button to
jump directly to the compound alert moment without re-running the full scenario.
