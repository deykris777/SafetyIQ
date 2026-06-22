"""
AI Safety Intelligence Platform — FastAPI Backend
Run from the backend/ directory: uvicorn main:app --reload

Endpoints:
  GET  /api/info            — scenario metadata + key metrics
  GET  /api/state/{tick}    — pre-computed snapshot at tick T
  GET  /api/timeline        — slim timeline for chart rendering
  WS   /ws/stream           — push-based replay stream (play/pause/seek)
"""

import asyncio
import json
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

from scenario_engine import (
    build_timeline,
    get_tick_state,
    get_scenario_info,
    TOTAL_TICKS,
    INCIDENT_ZONE,
)


# ---------------------------------------------------------------------------
# App lifecycle — pre-bake timeline on startup
# ---------------------------------------------------------------------------
@asynccontextmanager
async def lifespan(app: FastAPI):
    print("=" * 60)
    print("  AI Safety Intelligence Platform — Backend Starting")
    print("=" * 60)
    build_timeline()
    info = get_scenario_info()
    print(f"  Scenario  : {info['scenario_name']}")
    print(f"  Ticks     : {info['total_ticks']}")
    print(f"  Alert at  : T={info['compound_alert_tick']} (compound risk)")
    print(f"  Breach at : T={info['baseline_alert_tick']} (100% LEL)")
    print(f"  Lead time : {info['lead_time_minutes']} minutes  <-- key demo metric")
    print("=" * 60)
    yield  # server running
    # shutdown (nothing to clean up)


app = FastAPI(
    title="AI Safety Intelligence Platform",
    description=(
        "Compound risk detection engine for industrial safety. "
        "Correlates gas sensor readings, permit-to-work records, and "
        "worker locations to flag dangerous co-occurrences before threshold breach."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# REST endpoints
# ---------------------------------------------------------------------------

@app.get("/api/info")
async def get_info():
    """Scenario metadata and key demo metrics (lead time, alert ticks)."""
    return get_scenario_info()


@app.get("/api/state/{tick}")
async def get_state(tick: int):
    """Full state snapshot at tick T — zone risks, permits, worker locations."""
    if not 0 <= tick < TOTAL_TICKS:
        return {"error": f"Tick must be 0–{TOTAL_TICKS - 1}", "valid_range": [0, TOTAL_TICKS - 1]}
    return get_tick_state(tick)


@app.get("/api/timeline")
async def get_full_timeline():
    """
    Slim timeline for chart rendering — returns all 60 ticks with key metrics only.
    Full state per tick is available via GET /api/state/{tick}.
    """
    timeline = build_timeline()
    return [
        {
            "tick": t["tick"],
            "timestamp_label": t["timestamp_label"],
            "plant_status": t["plant_status"],
            # Incident zone (Z2) metrics for comparison chart
            "incident_zone_lel_pct": t["incident_zone_lel_pct"],
            "incident_zone_score": t["incident_zone_score"],
            "incident_zone_compound": t["incident_zone_compound"],
            "has_compound_alert": len(t["alerts"]) > 0,
            "alert_count": len(t["alerts"]),
            "lead_time_minutes": t["lead_time_minutes"],
        }
        for t in timeline
    ]


# ---------------------------------------------------------------------------
# WebSocket — real-time replay stream
# ---------------------------------------------------------------------------

@app.websocket("/ws/stream")
async def websocket_stream(websocket: WebSocket):
    """
    WebSocket replay endpoint.

    Client sends JSON messages:
      {"action": "play", "start_tick": 0, "speed": 1}   — start streaming ticks
      {"action": "seek", "tick": N}                      — jump to tick N (single response)
      {"action": "ping"}                                 — connection keep-alive

    Server sends:
      {"type": "tick_update", "data": <tick_state>}
      {"type": "scenario_complete"}
      {"type": "pong"}
    """
    await websocket.accept()

    streaming_task: asyncio.Task | None = None

    async def stream_ticks(start_tick: int, speed: float):
        for tick in range(start_tick, TOTAL_TICKS):
            try:
                state = get_tick_state(tick)
                await websocket.send_text(json.dumps({
                    "type": "tick_update",
                    "data": state,
                }))
                await asyncio.sleep(max(0.1, 1.0 / speed))
            except Exception:
                return
        try:
            await websocket.send_text(json.dumps({"type": "scenario_complete"}))
        except Exception:
            pass

    try:
        while True:
            raw = await websocket.receive_text()
            msg = json.loads(raw)
            action = msg.get("action", "")

            if action == "play":
                # Cancel any in-progress stream
                if streaming_task and not streaming_task.done():
                    streaming_task.cancel()
                start = int(msg.get("start_tick", 0))
                speed = float(msg.get("speed", 1.0))
                streaming_task = asyncio.create_task(stream_ticks(start, speed))

            elif action == "pause":
                if streaming_task and not streaming_task.done():
                    streaming_task.cancel()
                    streaming_task = None

            elif action == "seek":
                if streaming_task and not streaming_task.done():
                    streaming_task.cancel()
                    streaming_task = None
                tick = int(msg.get("tick", 0))
                state = get_tick_state(max(0, min(tick, TOTAL_TICKS - 1)))
                await websocket.send_text(json.dumps({
                    "type": "tick_update",
                    "data": state,
                }))

            elif action == "ping":
                await websocket.send_text(json.dumps({"type": "pong"}))

    except WebSocketDisconnect:
        if streaming_task and not streaming_task.done():
            streaming_task.cancel()


# ---------------------------------------------------------------------------
# Entry point for direct execution
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=False)
