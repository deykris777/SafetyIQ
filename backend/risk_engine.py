"""
Compound Risk Correlation Engine — AI Safety Intelligence Platform.

Rule-based scoring that identifies dangerous co-occurrences of independent
safety signals before a threshold breach occurs.

Scoring rules (per zone per tick):
  GAS_HIGH           (+40) : gas ≥ 70% LEL in zone
  GAS_ELEVATED       (+15) : gas ≥ 50% LEL in zone
  HOT_WORK_PTW_ZONE  (+35) : active Hot Work permit in same zone
  HOT_WORK_PTW_ADJ   (+20) : active Hot Work permit in adjacent zone
  WORKER_PRESENT     (+25) : worker in zone with elevated gas (≥ 50% LEL)
  CONFINED_SPACE     (+10) : zone classified as confined space (gas dispersal impaired)

Compound risk flag: score ≥ COMPOUND_THRESHOLD AND ≥ 2 independent rules triggered.

Risk levels:
  CRITICAL  ≥ 70   (compound flag)
  HIGH      ≥ 50
  MEDIUM    ≥ 25
  LOW       < 25

Design note: Rule-based (not ML) to ensure full explainability.
Every alert includes a plain-language reason so operators and judges can
immediately understand *why* the system flagged a condition.

Based on OISD Standard 116 trigger categories and DGFASLI PTW interaction rules.
"""

from data_generator.plant_layout import ZONES, ADJACENCY, ZONE_MAP
from data_generator.gas_simulator import get_lel_percent

# ---------------------------------------------------------------------------
# Scoring weights
# ---------------------------------------------------------------------------
SCORE_GAS_HIGH = 40
SCORE_GAS_ELEVATED = 15
SCORE_HOT_WORK_PTW_ZONE = 35
SCORE_HOT_WORK_PTW_ADJ = 20
SCORE_WORKER_PRESENT = 25
SCORE_CONFINED_SPACE = 10

# Thresholds
COMPOUND_THRESHOLD = 70    # Score at which compound risk is declared
ELEVATED_GAS_PCT = 50      # % LEL: gas is "elevated" (contributing signal)
HIGH_GAS_PCT = 70          # % LEL: gas is "high" (primary signal)
MIN_RULES_FOR_COMPOUND = 2  # Minimum distinct rules required


def compute_zone_risk(
    zone_id: str,
    gas_ppm: float,
    active_permits: list[dict],
    worker_locations: list[dict],
    tick: int = 0,
) -> dict:
    """
    Compute risk score and generate a human-readable explanation for one zone.

    Args:
        zone_id: Zone identifier (e.g. "Z2")
        gas_ppm: Current gas reading in ppm
        active_permits: All active permits at current tick
        worker_locations: All worker positions at current tick
        tick: Current tick (for context in output)

    Returns:
        dict with keys: zone_id, zone_name, gas_ppm, lel_pct, score,
                        risk_level, compound_flag, triggered_rules, reason,
                        workers, active_permits, tick
    """
    zone = ZONE_MAP[zone_id]
    lel_pct = get_lel_percent(zone_id, gas_ppm)
    adjacent_ids = ADJACENCY.get(zone_id, [])

    score = 0
    triggered_rules: list[dict] = []

    # ------------------------------------------------------------------
    # Rule 1: Gas concentration
    # ------------------------------------------------------------------
    if lel_pct >= HIGH_GAS_PCT:
        score += SCORE_GAS_HIGH
        triggered_rules.append({
            "rule": "GAS_HIGH",
            "severity": "CRITICAL",
            "detail": (
                f"Gas at {lel_pct:.1f}% LEL "
                f"({gas_ppm:.0f} ppm {zone['gas_type']}) — "
                f"threshold breach imminent"
            ),
        })
    elif lel_pct >= ELEVATED_GAS_PCT:
        score += SCORE_GAS_ELEVATED
        triggered_rules.append({
            "rule": "GAS_ELEVATED",
            "severity": "WARNING",
            "detail": (
                f"Gas at {lel_pct:.1f}% LEL "
                f"({gas_ppm:.0f} ppm {zone['gas_type']}) — "
                f"elevated, trend monitoring active"
            ),
        })

    # ------------------------------------------------------------------
    # Rule 2: Hot Work PTW presence
    # ------------------------------------------------------------------
    zone_hot_permits = [
        p for p in active_permits
        if p["zone_id"] == zone_id and p["permit_type"] == "Hot Work"
    ]
    adj_hot_permits = [
        p for p in active_permits
        if p["zone_id"] in adjacent_ids and p["permit_type"] == "Hot Work"
    ]

    if zone_hot_permits:
        score += SCORE_HOT_WORK_PTW_ZONE
        for p in zone_hot_permits:
            triggered_rules.append({
                "rule": "HOT_WORK_PTW_ZONE",
                "severity": "CRITICAL",
                "detail": (
                    f"Hot Work permit {p['permit_id']} ACTIVE in zone "
                    f"(issued by {p['issued_by']}, "
                    f"active for {p['active_for_ticks']}m) — "
                    f"ignition source present"
                ),
            })
    elif adj_hot_permits:
        score += SCORE_HOT_WORK_PTW_ADJ
        for p in adj_hot_permits:
            triggered_rules.append({
                "rule": "HOT_WORK_PTW_ADJ",
                "severity": "WARNING",
                "detail": (
                    f"Hot Work permit {p['permit_id']} active in "
                    f"adjacent zone {p['zone_id']} — "
                    f"gas migration risk"
                ),
            })

    # ------------------------------------------------------------------
    # Rule 3: Worker in zone with elevated gas
    # ------------------------------------------------------------------
    workers_in_zone = [w for w in worker_locations if w["zone_id"] == zone_id]
    if workers_in_zone and lel_pct >= ELEVATED_GAS_PCT:
        score += SCORE_WORKER_PRESENT
        names = ", ".join(
            f"{w['name']} ({w['role']})" for w in workers_in_zone
        )
        triggered_rules.append({
            "rule": "WORKER_PRESENT",
            "severity": "CRITICAL",
            "detail": f"Personnel in danger zone: {names}",
        })

    # ------------------------------------------------------------------
    # Modifier: confined space amplification
    # ------------------------------------------------------------------
    if zone["hazard_class"] == "confined-space" and score > 0:
        score += SCORE_CONFINED_SPACE
        triggered_rules.append({
            "rule": "CONFINED_SPACE",
            "severity": "WARNING",
            "detail": (
                "Confined space — gas dispersal severely impaired; "
                "accumulation rate elevated"
            ),
        })

    score = min(score, 100)

    # Compound flag: score AND at least 2 distinct rules
    compound_flag = score >= COMPOUND_THRESHOLD and len(triggered_rules) >= MIN_RULES_FOR_COMPOUND

    # Risk level label
    if score >= 70:
        risk_level = "CRITICAL"
    elif score >= 50:
        risk_level = "HIGH"
    elif score >= 25:
        risk_level = "MEDIUM"
    else:
        risk_level = "LOW"

    # Human-readable reason string
    if compound_flag:
        reason = (
            f"COMPOUND RISK DETECTED — {len(triggered_rules)} independent signals: "
            + " | ".join(r["detail"] for r in triggered_rules)
        )
    elif triggered_rules:
        reason = " | ".join(r["detail"] for r in triggered_rules)
    else:
        reason = "All parameters nominal — no risk signals detected"

    return {
        "tick": tick,
        "zone_id": zone_id,
        "zone_name": zone["name"],
        "hazard_class": zone["hazard_class"],
        "gas_type": zone["gas_type"],
        "lel_threshold_ppm": zone["lel_threshold_ppm"],
        "gas_ppm": gas_ppm,
        "lel_pct": lel_pct,
        "score": score,
        "risk_level": risk_level,
        "compound_flag": compound_flag,
        "triggered_rules": triggered_rules,
        "reason": reason,
        "workers": workers_in_zone,
        "active_permits": [p for p in active_permits if p["zone_id"] == zone_id],
    }


def compute_all_zones_risk(
    tick: int,
    gas_readings: dict[str, list[float]],
    active_permits: list[dict],
    worker_locations: list[dict],
) -> list[dict]:
    """Compute risk for every zone at a given tick. Returns list ordered by ZONES."""
    results = []
    for zone in ZONES:
        zid = zone["id"]
        ppm = gas_readings[zid][tick]
        result = compute_zone_risk(zid, ppm, active_permits, worker_locations, tick)
        results.append(result)
    return results
