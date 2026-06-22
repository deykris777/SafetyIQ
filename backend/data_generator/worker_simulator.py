"""
Worker location simulator — AI Safety Intelligence Platform.

Tracks 5 workers through scripted, deterministic paths across plant zones.
Each path segment: (tick_start, tick_end_exclusive, zone_id).

Key narrative element:
  W-03 "Arjun Kumar" (Maintenance Technician) enters Z2 (Gas Holder East) at T=38.
  Gas began rising at T=35, PTW P-1042 (Hot Work) issued at T=30.
  His presence adds the third compound-risk signal at T=38+.

Simulates RFID/Bluetooth beacon pings — one reading per tick (per minute).
"""

from dataclasses import dataclass


@dataclass
class WorkerPath:
    worker_id: str
    name: str
    role: str
    badge_color: str               # for UI display
    # Ordered list of (tick_start, tick_end_exclusive, zone_id)
    path: list[tuple[int, int, str]]


# ===========================================================================
# 5 workers with scripted paths
# ===========================================================================
WORKER_PATHS: list[WorkerPath] = [
    WorkerPath(
        worker_id="W-01",
        name="Suresh Babu",
        role="Senior Operator",
        badge_color="#60a5fa",
        path=[(0, 20, "Z1"), (20, 40, "Z5"), (40, 60, "Z1")],
    ),
    WorkerPath(
        worker_id="W-02",
        name="Meena Devi",
        role="Safety Officer",
        badge_color="#a78bfa",
        path=[(0, 15, "Z6"), (15, 35, "Z5"), (35, 52, "Z6"), (52, 60, "Z5")],
    ),
    WorkerPath(
        worker_id="W-03",
        name="Arjun Kumar",
        role="Maintenance Technician",
        badge_color="#f87171",   # red — he's the one in danger
        # Critical path: reaches Z2 at T=38 (gas rising since T=35, PTW since T=30)
        path=[(0, 30, "Z5"), (30, 38, "Z6"), (38, 60, "Z2")],
    ),
    WorkerPath(
        worker_id="W-04",
        name="Priya Nair",
        role="Process Engineer",
        badge_color="#34d399",
        path=[(0, 25, "Z3"), (25, 45, "Z4"), (45, 60, "Z8")],
    ),
    WorkerPath(
        worker_id="W-05",
        name="Ravi Shankar",
        role="Instrumentation Tech",
        badge_color="#fbbf24",
        path=[(0, 60, "Z6")],
    ),
]

# Fast lookup by worker_id
WORKER_MAP: dict[str, WorkerPath] = {w.worker_id: w for w in WORKER_PATHS}


def get_worker_locations(tick: int) -> list[dict]:
    """Return current zone for each worker at the given tick."""
    locations = []
    for wp in WORKER_PATHS:
        zone_id = None
        for (t_start, t_end, zid) in wp.path:
            if t_start <= tick < t_end:
                zone_id = zid
                break
        # Fallback: stay in last segment's zone
        if zone_id is None and wp.path:
            zone_id = wp.path[-1][2]

        locations.append({
            "worker_id": wp.worker_id,
            "name": wp.name,
            "role": wp.role,
            "badge_color": wp.badge_color,
            "zone_id": zone_id,
        })
    return locations
