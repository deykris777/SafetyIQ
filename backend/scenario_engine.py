"""
Scenario Engine — AI Safety Intelligence Platform.

Pre-computes the full 60-tick incident timeline at server startup.
The timeline is cached in memory and served deterministically — no live
randomness during judging. The same scenario replays identically every time.

Incident scenario: "Gas Holder East Leak — Compound Risk with Hot Work PTW"
  T=00–29 : All zones nominal
  T=30    : PTW P-1042 (Hot Work) issued for Z2 by Eng. R. Rajan
  T=35    : Gas concentration in Z2 begins rising (scripted leak ramp)
  T=38    : Worker W-03 "Arjun Kumar" (Maintenance Tech) enters Z2
  T=42    : COMPOUND ALERT — Z2 gas at ~55.1% LEL + active Hot Work PTW + worker in zone
  T=50    : Gas hits 100% LEL (simulated threshold breach)
  LEAD TIME: 8 minutes (T=42 → T=50)

Single-sensor baseline (gas-only threshold alert): would fire only at T=50.
Compound system: fires at T=42 — demonstrating 8-minute early warning.
"""

from data_generator.gas_simulator import (
    generate_gas_readings,
    TOTAL_TICKS,
    INCIDENT_ZONE,
    THRESHOLD_BREACH_TICK,
)
from data_generator.ptw_simulator import get_active_permits
from data_generator.worker_simulator import get_worker_locations
from data_generator.plant_layout import ZONES
from risk_engine import compute_all_zones_risk

# ---------------------------------------------------------------------------
# Scenario metadata
# ---------------------------------------------------------------------------
SCENARIO_NAME = "Gas Holder East Leak — Compound Risk with Hot Work PTW"
SCENARIO_DESCRIPTION = (
    "A simulated gas leak at Gas Holder East (Z2) where rising CO concentration "
    "coincides with an active Hot Work permit (P-1042 — arc welding on flange seal) "
    "and the arrival of maintenance technician Arjun Kumar. "
    "The compound-risk engine flags the dangerous co-occurrence at T=42 "
    "(8 minutes before the 100% LEL threshold breach), while a single-sensor "
    "threshold-only system would have fired at T=50 — after the critical window. "
    "Modelled on DGFASLI/OISD steel plant incident pattern analysis."
)

# ---------------------------------------------------------------------------
# In-memory timeline cache
# ---------------------------------------------------------------------------
_timeline_cache: list[dict] | None = None


def build_timeline() -> list[dict]:
    """
    Pre-compute and cache the full incident timeline.
    Safe to call multiple times — builds only once.

    Returns:
        List of 60 tick-state dicts, index = tick number.
    """
    global _timeline_cache
    if _timeline_cache is not None:
        return _timeline_cache

    print("[scenario_engine] Building 60-tick incident timeline…")
    gas_readings = generate_gas_readings()
    timeline: list[dict] = []
    first_compound_alert_tick: int | None = None

    for tick in range(TOTAL_TICKS):
        active_permits = get_active_permits(tick)
        worker_locations = get_worker_locations(tick)
        zone_risks = compute_all_zones_risk(tick, gas_readings, active_permits, worker_locations)

        # Active compound alerts this tick
        alerts = [z for z in zone_risks if z["compound_flag"]]

        if alerts and first_compound_alert_tick is None:
            first_compound_alert_tick = tick
            print(f"  [OK] Compound alert at T={tick} (expected T=42)")

        # Lead-time metric (only meaningful after compound alert is set)
        lead_time = (
            THRESHOLD_BREACH_TICK - first_compound_alert_tick
            if first_compound_alert_tick is not None
            else None
        )

        # Overall plant status from maximum zone score
        max_score = max(z["score"] for z in zone_risks)
        if max_score >= 70:
            plant_status = "CRITICAL"
        elif max_score >= 50:
            plant_status = "HIGH"
        elif max_score >= 25:
            plant_status = "MEDIUM"
        else:
            plant_status = "NORMAL"

        # Z2-specific metrics for comparison chart
        z2_risk = next(z for z in zone_risks if z["zone_id"] == INCIDENT_ZONE)

        timeline.append({
            "tick": tick,
            "timestamp_label": f"T+{tick:02d}m",
            "zone_risks": zone_risks,
            "active_permits": active_permits,
            "worker_locations": worker_locations,
            "alerts": alerts,
            "plant_status": plant_status,
            "first_compound_alert_tick": first_compound_alert_tick,
            "baseline_alert_tick": THRESHOLD_BREACH_TICK,
            "lead_time_minutes": lead_time,
            # Z2 metrics for chart
            "incident_zone_lel_pct": z2_risk["lel_pct"],
            "incident_zone_score": z2_risk["score"],
            "incident_zone_compound": z2_risk["compound_flag"],
        })

    _timeline_cache = timeline
    print(
        f"[scenario_engine] Timeline ready. "
        f"Compound alert: T={first_compound_alert_tick}, "
        f"Lead time: {THRESHOLD_BREACH_TICK - first_compound_alert_tick}m"
    )
    return timeline


def get_tick_state(tick: int) -> dict:
    """Return pre-computed state for a specific tick."""
    timeline = build_timeline()
    if not 0 <= tick < TOTAL_TICKS:
        raise IndexError(f"Tick {tick} out of range [0, {TOTAL_TICKS})")
    return timeline[tick]


def get_scenario_info() -> dict:
    """Return scenario metadata and key demo metrics."""
    timeline = build_timeline()
    first_alert_tick = next(
        (t["tick"] for t in timeline if t["alerts"]), None
    )
    lead_time = (
        THRESHOLD_BREACH_TICK - first_alert_tick
        if first_alert_tick is not None else None
    )

    return {
        "scenario_name": SCENARIO_NAME,
        "description": SCENARIO_DESCRIPTION,
        "total_ticks": TOTAL_TICKS,
        "incident_zone": INCIDENT_ZONE,
        "compound_alert_tick": first_alert_tick,
        "baseline_alert_tick": THRESHOLD_BREACH_TICK,
        "lead_time_minutes": lead_time,
        "data_disclaimer": (
            "All sensor readings, permit records, and worker location data are "
            "synthetically generated per realistic distributions derived from "
            "DGFASLI/OISD industrial incident pattern analysis. "
            "Not real telemetry. Generated with fixed seed 42 for deterministic replay."
        ),
        "zones": [
            {
                "id": z["id"],
                "name": z["name"],
                "hazard_class": z["hazard_class"],
                "gas_type": z["gas_type"],
                "lel_threshold_ppm": z["lel_threshold_ppm"],
            }
            for z in ZONES
        ],
    }
