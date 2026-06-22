"""
Gas Sensor Data Simulator for SafetyIQ.
Generates realistic, physically-consistent gas sensor readings (LEL%, CO ppm, O2%)
specifically designed to reproduce the Visakhapatnam scenario.
The compound-risk engine is expected to flag Z2 at T≈42 (55.1% LEL),
giving ~8 minutes of advance warning before the physical breach at T=50.
"""

import random
from data_generator.plant_layout import ZONES, ZONE_MAP

# ===========================================================================
# Scenario parameters — these are the "ground truth" for the scripted incident
# ===========================================================================
TOTAL_TICKS = 60           # 60 minutes of simulated time
SEED = 42                  # Fixed seed → deterministic replay

INCIDENT_ZONE = "Z2"       # Gas Holder East
INCIDENT_START_TICK = 35   # Leak begins
INCIDENT_PEAK_TICK = 50    # 100% LEL reached (threshold breach)
THRESHOLD_BREACH_TICK = 50 # Used by scenario engine to compute lead time

# Derived expectations (verified in scenario_engine.py)
EXPECTED_COMPOUND_ALERT_TICK = 42   # ~55.1% LEL + PTW + worker → compound flag
EXPECTED_LEAD_TIME_MINUTES = THRESHOLD_BREACH_TICK - EXPECTED_COMPOUND_ALERT_TICK  # 8


def generate_gas_readings() -> dict[str, list[float]]:
    """
    Pre-compute ppm readings for all zones over all ticks.

    Returns:
        dict mapping zone_id → list[float] of length TOTAL_TICKS (0-indexed by tick).
    """
    rng = random.Random(SEED)
    readings: dict[str, list[float]] = {}

    for zone in ZONES:
        zid = zone["id"]
        baseline = zone["baseline_ppm"]
        threshold = zone["lel_threshold_ppm"]
        noise_pct = 0.08   # Normal: ±8% of baseline

        zone_readings: list[float] = []

        for tick in range(TOTAL_TICKS):
            if zid == INCIDENT_ZONE and tick >= INCIDENT_START_TICK:
                # Scripted ramp: baseline → threshold over 15 ticks
                ramp_progress = (tick - INCIDENT_START_TICK) / float(
                    INCIDENT_PEAK_TICK - INCIDENT_START_TICK
                )
                ramp_progress = min(ramp_progress, 1.0)
                # Slightly sub-linear then accelerating (realistic leak profile)
                ramp_ppm = baseline + (threshold - baseline) * (ramp_progress ** 0.85)
                # Small noise to avoid perfectly straight line
                noise = rng.gauss(0, baseline * 0.015)
                ppm = max(0.0, ramp_ppm + noise)
            else:
                # Normal Gaussian fluctuation around baseline
                noise = rng.gauss(0, baseline * noise_pct)
                ppm = max(0.0, baseline + noise)

            zone_readings.append(round(ppm, 1))

        readings[zid] = zone_readings

    return readings


def get_lel_percent(zone_id: str, ppm: float) -> float:
    """Convert ppm reading to percentage of LEL for the given zone (0–100+)."""
    threshold = ZONE_MAP[zone_id]["lel_threshold_ppm"]
    return round((ppm / threshold) * 100.0, 2)
