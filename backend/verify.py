"""Quick smoke test — run from backend/ directory."""
import sys
sys.path.insert(0, '.')

from scenario_engine import build_timeline, get_scenario_info

# ── Documented values (must match README.md, DEMO_SCRIPT.md, scenario_engine.py) ──
# Update this constant AND all docs together if you intentionally retune the ramp.
DOCUMENTED_LEL_PCT    = 55.1   # verified LEL% at T=42 (gas_simulator.py seed=42)
DOCUMENTED_ALERT_TICK = 42
DOCUMENTED_BREACH_TICK = 50
DOCUMENTED_LEAD_TIME   = 8

timeline = build_timeline()
info     = get_scenario_info()

print("=== SCENARIO VERIFICATION ===")
print(f"Total ticks      : {info['total_ticks']}")
print(f"Compound alert   : T={info['compound_alert_tick']}  (expected T={DOCUMENTED_ALERT_TICK})")
print(f"Threshold breach : T={info['baseline_alert_tick']}  (expected T={DOCUMENTED_BREACH_TICK})")
print(f"Lead time        : {info['lead_time_minutes']}m  (expected {DOCUMENTED_LEAD_TIME}m)")

t42 = timeline[42]
z2  = next(z for z in t42["zone_risks"] if z["zone_id"] == "Z2")
z2_lel_pct_at_42 = z2["lel_pct"]

print("\n=== T=42 STATE ===")
print(f"Z2 gas           : {z2['gas_ppm']:.1f} ppm  ({z2_lel_pct_at_42:.1f}% LEL)")
print(f"Z2 risk score    : {z2['score']}")
print(f"Z2 compound flag : {z2['compound_flag']}")
print(f"Z2 risk level    : {z2['risk_level']}")
print(f"Alerts this tick : {len(t42['alerts'])}")
print(f"Workers in Z2    : {[w['name'] for w in t42['worker_locations'] if w['zone_id']=='Z2']}")
print(f"Active permits   : {[p['permit_id'] for p in t42['active_permits']]}")
print(f"\nZ2 reason: {z2['reason'][:160]}")

# ── Assertions ────────────────────────────────────────────────────────────────

assert info["compound_alert_tick"] == DOCUMENTED_ALERT_TICK, (
    f"Compound alert tick changed: got T={info['compound_alert_tick']}, "
    f"expected T={DOCUMENTED_ALERT_TICK}"
)

assert info["baseline_alert_tick"] == DOCUMENTED_BREACH_TICK, (
    f"Baseline breach tick changed: got T={info['baseline_alert_tick']}, "
    f"expected T={DOCUMENTED_BREACH_TICK}"
)

assert info["lead_time_minutes"] == DOCUMENTED_LEAD_TIME, (
    f"Lead time changed: got {info['lead_time_minutes']}m, "
    f"expected {DOCUMENTED_LEAD_TIME}m"
)

# Drift guard: fail loudly if LEL% at T=42 diverges from what docs claim.
# If you intentionally retune the ramp, update DOCUMENTED_LEL_PCT above
# AND update README.md + DEMO_SCRIPT.md + scenario_engine.py to match.
assert abs(z2_lel_pct_at_42 - DOCUMENTED_LEL_PCT) < 1.0, (
    f"LEL% at T=42 is {z2_lel_pct_at_42:.1f}%, docs claim {DOCUMENTED_LEL_PCT}% -- "
    "update README.md, DEMO_SCRIPT.md, and scenario_engine.py if this changed intentionally"
)

print("\nPASS: ALL CHECKS OK")
print(f"  LEL% at T=42     : {z2_lel_pct_at_42:.1f}%  (documented: {DOCUMENTED_LEL_PCT}%)")
print(f"  Compound alert   : T={info['compound_alert_tick']}")
print(f"  Lead time        : {info['lead_time_minutes']}m")
