import React, { useCallback } from 'react'

const TOTAL = 60

export default function TimelineScrubber({
  currentTick,
  isPlaying,
  speed,
  scenarioInfo,
  play,
  pause,
  seekToTick,
  reset,
  skipToAlert,
  changeSpeed,
}) {
  const compoundTick = scenarioInfo?.compound_alert_tick ?? 42
  const baselineTick = scenarioInfo?.baseline_alert_tick ?? 50
  const leadTime     = scenarioInfo?.lead_time_minutes   ?? 8

  const handleScrub = useCallback((e) => {
    seekToTick(Number(e.target.value))
  }, [seekToTick])

  const handlePlayPause = useCallback(() => {
    if (isPlaying) pause()
    else {
      if (currentTick >= TOTAL - 1) reset()
      play(speed)
    }
  }, [isPlaying, currentTick, speed, play, pause, reset])

  const pct = (tick) => `${(tick / (TOTAL - 1)) * 100}%`

  return (
    <div className="glass-panel scrubber-container">

      {/* Top row: controls + time */}
      <div className="scrubber-controls">

        {/* Reset */}
        <button
          id="btn-reset"
          className="scrubber-btn"
          onClick={reset}
          title="Reset to T=0"
        >
          ↩
        </button>

        {/* Play / Pause */}
        <button
          id="btn-play-pause"
          className={`scrubber-btn play ${isPlaying ? 'playing' : ''}`}
          onClick={handlePlayPause}
          title={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? '⏸' : '▶'}
        </button>

        {/* Skip to compound alert */}
        <button
          id="btn-skip-alert"
          className="scrubber-btn"
          onClick={skipToAlert}
          title={`Jump to compound alert (T=${compoundTick})`}
          style={{ fontSize:11, width:44, gap:2 }}
        >
          ⚠T{compoundTick}
        </button>

        {/* Scrubber track */}
        <div className="scrubber-track">
          <span className="scrubber-time">T+{String(currentTick).padStart(2,'0')}m</span>
          <div className="scrubber-input-wrap">
            <input
              id="timeline-scrubber"
              type="range"
              min={0}
              max={TOTAL - 1}
              value={currentTick}
              onChange={handleScrub}
              className="scrubber-input"
            />
          </div>
          <span className="scrubber-time" style={{ textAlign:'right' }}>T+{TOTAL - 1}m</span>
        </div>

        {/* Speed selector */}
        <div className="scrubber-speed">
          <span className="speed-label">Speed</span>
          {[0.5, 1, 2, 4].map(s => (
            <button
              key={s}
              className={`speed-btn ${speed === s ? 'active' : ''}`}
              onClick={() => changeSpeed(s)}
              title={`${s}× speed`}
            >
              {s}×
            </button>
          ))}
        </div>
      </div>

      {/* Marker row below scrubber */}
      <div style={{ position:'relative', marginTop:-4, height:28, paddingLeft:52, paddingRight:52 }}>

        {/* Compound alert marker */}
        <div
          style={{
            position:'absolute',
            left:`calc(${pct(compoundTick)} * (100% - 0px))`,
            top:0,
            transform:'translateX(-50%)',
            display:'flex',
            flexDirection:'column',
            alignItems:'center',
            pointerEvents:'none',
          }}
        >
          <div style={{ width:2, height:8, background:'var(--risk-critical)', borderRadius:1 }}/>
          <span style={{ fontSize:8, fontWeight:700, color:'var(--risk-critical)', whiteSpace:'nowrap', marginTop:1 }}>
            ⚠ T{compoundTick}
          </span>
        </div>

        {/* Baseline breach marker */}
        <div
          style={{
            position:'absolute',
            left:`calc(${pct(baselineTick)} * (100% - 0px))`,
            top:0,
            transform:'translateX(-50%)',
            display:'flex',
            flexDirection:'column',
            alignItems:'center',
            pointerEvents:'none',
          }}
        >
          <div style={{ width:2, height:8, background:'var(--risk-medium)', borderRadius:1 }}/>
          <span style={{ fontSize:8, fontWeight:700, color:'var(--risk-medium)', whiteSpace:'nowrap', marginTop:1 }}>
            💥 T{baselineTick}
          </span>
        </div>

        {/* Lead-time span label */}
        {currentTick >= compoundTick && (
          <div
            style={{
              position:'absolute',
              left:`calc(${pct(compoundTick)} * (100% - 0px) + 4px)`,
              top:0,
              display:'flex',
              alignItems:'center',
              gap:4,
              pointerEvents:'none',
            }}
          >
            <span style={{ fontSize:8, color:'var(--risk-low)', fontFamily:'JetBrains Mono, monospace', fontWeight:600, marginTop:10 }}>
              ← {leadTime}m lead time →
            </span>
          </div>
        )}
      </div>

      {/* Scenario info line */}
      <div style={{ display:'flex', alignItems:'center', gap:12, fontSize:10, color:'rgba(230,237,243,0.35)', paddingTop:2 }}>
        <span>📡 60-tick incident scenario</span>
        <span style={{ color:'rgba(255,123,114,0.6)' }}>⚠ Compound alert: T={compoundTick}</span>
        <span style={{ color:'rgba(210,153,34,0.6)' }}>💥 Threshold breach: T={baselineTick}</span>
        <span style={{ color:'rgba(63,185,80,0.7)', fontWeight:600 }}>⚡ Lead time: {leadTime}m</span>
      </div>
    </div>
  )
}
