import React from 'react'
import { useSimulation } from './hooks/useSimulation'
import PlantHeatmap from './components/PlantHeatmap'
import AlertPanel from './components/AlertPanel'
import TimelineScrubber from './components/TimelineScrubber'
import ComparisonChart from './components/ComparisonChart'

export default function App() {
  const sim = useSimulation()

  // ---- Loading / Error states ----
  if (sim.error) {
    return (
      <div className="loading-overlay">
        <div style={{ fontSize:32 }}>⚠️</div>
        <div style={{ fontSize:14, fontWeight:600, color:'#f85149' }}>Backend not reachable</div>
        <div style={{ fontSize:12, color:'rgba(230,237,243,0.5)', maxWidth:400, textAlign:'center' }}>
          {sim.error}
        </div>
        <code style={{
          fontSize:11, background:'rgba(255,255,255,0.04)', padding:'8px 16px',
          borderRadius:6, border:'1px solid rgba(255,255,255,0.08)',
          fontFamily:'JetBrains Mono, monospace', color:'#3fb950',
        }}>
          cd backend && pip install -r requirements.txt && uvicorn main:app --reload
        </code>
      </div>
    )
  }

  if (sim.isLoading) {
    return (
      <div className="loading-overlay">
        <div className="loading-spinner"/>
        <div className="loading-text">Initialising safety intelligence engine…</div>
        <div style={{ fontSize:11, color:'rgba(230,237,243,0.3)' }}>
          Pre-computing 60-tick incident scenario
        </div>
      </div>
    )
  }

  const plantStatus = sim.tickState?.plant_status ?? 'NORMAL'
  const hasAlert    = (sim.tickState?.alerts?.length ?? 0) > 0
  const tick        = sim.currentTick

  return (
    <div className="app-shell">

      {/* ================================================================
          HEADER
          ================================================================ */}
      <header className="app-header">
        {/* Brand */}
        <div className="header-brand">
          <div className="brand-icon">🔥</div>
          <div>
            <div className="brand-name">SafetyIQ</div>
            <div className="brand-tagline">Industrial Safety Intelligence</div>
          </div>
        </div>

        {/* Plant status */}
        <div className="header-status">
          <div className={`plant-status-badge ${plantStatus}`}>
            <div className="status-dot"/>
            {plantStatus === 'NORMAL' ? 'PLANT NOMINAL' : `PLANT ${plantStatus}`}
          </div>

          {hasAlert && (
            <div style={{
              fontSize:11, fontWeight:600, color:'#ff7b72',
              animation:'badge-pulse 1.5s ease-in-out infinite',
              fontFamily:'JetBrains Mono, monospace',
            }}>
              ⚠ COMPOUND RISK DETECTED — Zone: Gas Holder East
            </div>
          )}
        </div>

        {/* Right meta */}
        <div className="header-meta">
          <div className="header-tick">
            Tick: <span>{String(tick).padStart(2,'0')}</span>
            &nbsp;/&nbsp;
            <span style={{ color:'rgba(230,237,243,0.4)' }}>59</span>
          </div>

          <div className="header-conn">
            <div className={`conn-dot ${sim.isConnected ? '' : 'offline'}`}/>
            {sim.isConnected ? 'WS Live' : 'REST Mode'}
          </div>

          <div className="disclaimer-badge">
            ⓘ Synthetic Data
          </div>
        </div>
      </header>

      {/* ================================================================
          MAIN CONTENT
          ================================================================ */}
      <main className="main-content">

        {/* Left: Heatmap + Scrubber */}
        <div className="left-panel">
          <PlantHeatmap tickState={sim.tickState}/>

          <TimelineScrubber
            currentTick={sim.currentTick}
            isPlaying={sim.isPlaying}
            speed={sim.speed}
            scenarioInfo={sim.scenarioInfo}
            play={sim.play}
            pause={sim.pause}
            seekToTick={sim.seekToTick}
            reset={sim.reset}
            skipToAlert={sim.skipToAlert}
            changeSpeed={sim.changeSpeed}
          />
        </div>

        {/* Right: Alert panel */}
        <AlertPanel
          tickState={sim.tickState}
          scenarioInfo={sim.scenarioInfo}
        />
      </main>

      {/* ================================================================
          BOTTOM: Comparison chart
          ================================================================ */}
      <div style={{ padding:'0 12px 12px', height:220, minHeight:0 }}>
        <ComparisonChart
          fullTimeline={sim.fullTimeline}
          currentTick={sim.currentTick}
          scenarioInfo={sim.scenarioInfo}
        />
      </div>
    </div>
  )
}
