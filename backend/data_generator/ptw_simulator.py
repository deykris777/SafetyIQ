"""
Permit-to-Work (PTW) simulator — AI Safety Intelligence Platform.

Generates a deterministic set of PTW records for the 60-tick incident scenario.
Records follow DGFASLI PTW format conventions for Indian steel plants.

Critical permit:
  P-1042 — Hot Work, Zone Z2 (Gas Holder East), issued at T=30
  This permit overlaps dangerously with the rising gas concentration (from T=35).

Background permits add operational realism without triggering compound risk.
"""

from dataclasses import dataclass, field


@dataclass
class PermitRecord:
    permit_id: str
    permit_type: str           # "Hot Work" | "Confined Space" | "Cold Work"
    zone_id: str
    issued_by: str
    issued_at_tick: int
    valid_until_tick: int
    description: str
    risk_class: str            # "HIGH" | "MEDIUM" | "LOW"
    work_order: str = ""


# ===========================================================================
# Pre-baked PTW records — deterministic, matches 60-tick scenario
# ===========================================================================
PTW_RECORDS: list[PermitRecord] = [

    # ★ CRITICAL PERMIT — hot work in Z2 while gas concentration rises ★
    PermitRecord(
        permit_id="P-1042",
        permit_type="Hot Work",
        zone_id="Z2",
        issued_by="Eng. R. Rajan (Safety Officer)",
        issued_at_tick=30,
        valid_until_tick=60,
        description="Arc welding repair on gas holder flange seal — Unit GHE-02",
        risk_class="HIGH",
        work_order="WO-2025-0847",
    ),

    # Background permits — normal operations
    PermitRecord(
        permit_id="P-1039",
        permit_type="Cold Work",
        zone_id="Z5",
        issued_by="Eng. P. Sharma",
        issued_at_tick=0,
        valid_until_tick=30,
        description="Routine inspection of conveyor belt assembly — Bay 2 West",
        risk_class="LOW",
        work_order="WO-2025-0841",
    ),
    PermitRecord(
        permit_id="P-1040",
        permit_type="Confined Space",
        zone_id="Z7",
        issued_by="Eng. S. Mehta",
        issued_at_tick=10,
        valid_until_tick=45,
        description="Internal coating inspection — Chemical storage tank CS-07",
        risk_class="MEDIUM",
        work_order="WO-2025-0843",
    ),
    PermitRecord(
        permit_id="P-1041",
        permit_type="Hot Work",
        zone_id="Z4",
        issued_by="Eng. D. Nair",
        issued_at_tick=5,
        valid_until_tick=25,
        description="Tap-hole repair — Blast Furnace Tap Bay 4, runner relining",
        risk_class="HIGH",
        work_order="WO-2025-0844",
    ),
    PermitRecord(
        permit_id="P-1043",
        permit_type="Cold Work",
        zone_id="Z3",
        issued_by="Eng. V. Pillai",
        issued_at_tick=40,
        valid_until_tick=60,
        description="Belt conveyor alignment adjustment — Coal prep station 3",
        risk_class="LOW",
        work_order="WO-2025-0849",
    ),
    PermitRecord(
        permit_id="P-1044",
        permit_type="Confined Space",
        zone_id="Z1",
        issued_by="Eng. K. Reddy",
        issued_at_tick=15,
        valid_until_tick=40,
        description="Oven door refractory inspection — Battery 3 chambers 12-15",
        risk_class="MEDIUM",
        work_order="WO-2025-0845",
    ),
]


def get_active_permits(tick: int) -> list[dict]:
    """Return all permits active at the given tick as plain dicts."""
    active = []
    for p in PTW_RECORDS:
        if p.issued_at_tick <= tick < p.valid_until_tick:
            active.append({
                "permit_id": p.permit_id,
                "permit_type": p.permit_type,
                "zone_id": p.zone_id,
                "issued_by": p.issued_by,
                "issued_at_tick": p.issued_at_tick,
                "valid_until_tick": p.valid_until_tick,
                "description": p.description,
                "risk_class": p.risk_class,
                "work_order": p.work_order,
                "active_for_ticks": tick - p.issued_at_tick,
            })
    return active
