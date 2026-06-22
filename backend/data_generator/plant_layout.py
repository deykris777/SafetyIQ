"""
Plant layout definitions — AI Safety Intelligence Platform.

Defines 8 industrial zones (Visakhapatnam-style steel plant), their 2D positions
on a 1080×480 SVG grid, hazard classifications, gas types, LEL thresholds, and
adjacency relationships used by the compound-risk engine.

Zone hazard classes follow OISD Standard 116 / DGFASLI classifications:
  hot-work-restricted — ignition sources prohibited unless permit issued
  confined-space      — restricted entry, gas monitoring mandatory
  normal              — standard operational area
"""

# =============================================================================
# Zone definitions
# Each zone: id, name, x/y/w/h (SVG grid units), hazard_class, gas_type,
#             lel_threshold_ppm, baseline_ppm
# =============================================================================
ZONES = [
    {
        "id": "Z1",
        "name": "Coke Oven Battery 3",
        "x": 30,  "y": 30,  "w": 210, "h": 150,
        "hazard_class": "hot-work-restricted",
        "gas_type": "BF Gas (CO/H₂)",
        "lel_threshold_ppm": 4000,
        "baseline_ppm": 350,
        "label_short": "COB-3",
    },
    {
        "id": "Z2",
        "name": "Gas Holder East",
        "x": 290, "y": 30,  "w": 175, "h": 175,
        "hazard_class": "confined-space",
        "gas_type": "CO (Carbon Monoxide)",
        "lel_threshold_ppm": 2000,
        "baseline_ppm": 120,
        "label_short": "GHE",
    },
    {
        "id": "Z3",
        "name": "Coal Preparation",
        "x": 515, "y": 30,  "w": 195, "h": 135,
        "hazard_class": "hot-work-restricted",
        "gas_type": "BF Gas (CO/H₂)",
        "lel_threshold_ppm": 4000,
        "baseline_ppm": 280,
        "label_short": "COAL",
    },
    {
        "id": "Z4",
        "name": "Blast Furnace Tap",
        "x": 760, "y": 30,  "w": 215, "h": 175,
        "hazard_class": "hot-work-restricted",
        "gas_type": "BF Gas (CO/H₂)",
        "lel_threshold_ppm": 4000,
        "baseline_ppm": 400,
        "label_short": "BF-TAP",
    },
    {
        "id": "Z5",
        "name": "Maintenance Bay 2",
        "x": 30,  "y": 265, "w": 195, "h": 150,
        "hazard_class": "normal",
        "gas_type": "General VOC",
        "lel_threshold_ppm": 1000,
        "baseline_ppm": 50,
        "label_short": "MNT-2",
    },
    {
        "id": "Z6",
        "name": "Control Room",
        "x": 280, "y": 265, "w": 155, "h": 115,
        "hazard_class": "normal",
        "gas_type": "General VOC",
        "lel_threshold_ppm": 500,
        "baseline_ppm": 20,
        "label_short": "CTRL",
    },
    {
        "id": "Z7",
        "name": "Chemical Store",
        "x": 490, "y": 265, "w": 175, "h": 150,
        "hazard_class": "confined-space",
        "gas_type": "Solvent Vapours",
        "lel_threshold_ppm": 500,
        "baseline_ppm": 80,
        "label_short": "CHEM",
    },
    {
        "id": "Z8",
        "name": "Quenching Tower",
        "x": 720, "y": 265, "w": 255, "h": 150,
        "hazard_class": "hot-work-restricted",
        "gas_type": "H₂S / Steam",
        "lel_threshold_ppm": 3000,
        "baseline_ppm": 200,
        "label_short": "QT",
    },
]

# Adjacency map: zone_id -> [adjacent zone_ids]
# Used by risk engine for permit proximity scoring
ADJACENCY: dict[str, list[str]] = {
    "Z1": ["Z2", "Z5"],
    "Z2": ["Z1", "Z3", "Z6"],
    "Z3": ["Z2", "Z4", "Z7"],
    "Z4": ["Z3", "Z8"],
    "Z5": ["Z1", "Z6"],
    "Z6": ["Z5", "Z7", "Z2"],
    "Z7": ["Z6", "Z3", "Z8"],
    "Z8": ["Z4", "Z7"],
}

# Fast lookup by id
ZONE_MAP: dict[str, dict] = {z["id"]: z for z in ZONES}
