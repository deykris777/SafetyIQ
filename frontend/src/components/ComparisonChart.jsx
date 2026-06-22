import React, { useMemo } from 'react'
import {
  ComposedChart, Line, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ReferenceLine, ReferenceArea, ResponsiveContainer, Legend,
} from 'recharts'

const COMPOUND_TICK  = 42
const BASELINE_TICK  = 50
const LEAD_TIME      = 8

// Custom tooltip
function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const lel   = payload.find(p => p.dataKey === 'incident_zone_lel_pct')
  const score = payload.find(p => p.dataKey === 'incident_zone_score')
  return (
    <div style={{
      background:'rgba(6,10,16,0.96)', border:'1px solid var(--border-accent)',
      borderRadius:10, padding:'8px 12px', fontSize:11, boxShadow:'0 4px 16px rgba(0,0,0,0.5)'
    }}>
      <div style={{ fontFamily:'JetBrains Mono, monospace', fontWeight:700, marginBottom:6, color:'var(--text-primary)' }}>
        T+{String(label).padStart(2,'0')}m
      </div>
      {lel && (
        <div style={{ color: lel.value >= 100 ? 'var(--risk-critical)' : lel.value >= 70 ? 'var(--risk-high)' : 'var(--risk-medium)' }}>
          Gas: {lel.value?.toFixed(1)}% LEL
        </div>
      )}
      {score && (
        <div style={{ color:'var(--accent-blue)', marginTop:2 }}>
          Risk score: {score.value?.toFixed(0)}/100
        </div>
      )}
      {label === COMPOUND_TICK && (
        <div style={{ color:'var(--risk-critical)', fontWeight:700, marginTop:4, fontSize:10 }}>
          ⚠ COMPOUND ALERT FIRED
        </div>
      )}
      {label === BASELINE_TICK && (
        <div style={{ color:'var(--risk-medium)', fontWeight:700, marginTop:4, fontSize:10 }}>
          💥 THRESHOLD BREACH
        </div>
      )}
    </div>
  )
}

export default function ComparisonChart({ fullTimeline, currentTick, scenarioInfo }) {
  // Build chart data — highlight current position
  const data = useMemo(() =>
    fullTimeline.map(t => ({
      tick:                    t.tick,
      incident_zone_lel_pct:   t.incident_zone_lel_pct,
      incident_zone_score:     t.incident_zone_score,
      // Baseline: single sensor fires only at/after tick 50
      baseline_alert:          t.tick >= BASELINE_TICK ? 100 : null,
    })),
  [fullTimeline])

  if (!fullTimeline.length) {
    return (
      <div className="glass-panel" style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100%', color:'rgba(230,237,243,0.3)', fontSize:12 }}>
        Loading chart data…
      </div>
    )
  }

  return (
    <div className="glass-panel bottom-bar" style={{ display:'flex', flexDirection:'column', height:'100%', minHeight:0 }}>
      {/* Header */}
      <div className="panel-header">
        <span className="panel-title">📊 Before vs. After — Compound Detection vs. Single-Sensor Baseline</span>
        <div style={{ display:'flex', gap:8, alignItems:'center' }}>
          <span style={{ fontSize:10, fontFamily:'JetBrains Mono, monospace', color:'#3fb950', fontWeight:700 }}>
            ⚡ +{LEAD_TIME}m EARLY WARNING
          </span>
          <span className="panel-badge">Gas Holder East (Z2)</span>
        </div>
      </div>

      {/* Legend */}
      <div className="chart-legend">
        <div className="legend-item">
          <div className="legend-line" style={{ background:'var(--risk-medium)' }}/>
          Gas Concentration (% LEL)
        </div>
        <div className="legend-item">
          <div className="legend-line" style={{ background:'var(--accent-blue)' }}/>
          Compound Risk Score
        </div>
        <div className="legend-item">
          <div className="legend-dash" style={{ borderColor:'var(--risk-critical)' }}/>
          Compound Alert (T=42)
        </div>
        <div className="legend-item">
          <div className="legend-dash" style={{ borderColor:'var(--risk-medium)' }}/>
          Baseline/Threshold Breach (T=50)
        </div>
        <div className="legend-item">
          <div className="legend-line" style={{ background:'var(--risk-low-glow)', height:8, borderRadius:2 }}/>
          Lead-time window
        </div>
      </div>

      {/* Chart */}
      <div className="chart-area" style={{ flex:1, minHeight:0 }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top:8, right:20, bottom:4, left:0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false}/>

            <XAxis
              dataKey="tick"
              tickFormatter={v => `T${v}`}
              tick={{ fontSize:9, fill:'rgba(230,237,243,0.35)', fontFamily:'JetBrains Mono, monospace' }}
              axisLine={{ stroke:'rgba(255,255,255,0.08)' }}
              tickLine={false}
              interval={4}
            />

            {/* Left Y: % LEL */}
            <YAxis
              yAxisId="lel"
              domain={[0, 120]}
              tickFormatter={v => `${v}%`}
              tick={{ fontSize:9, fill:'var(--text-muted)', fontFamily:'JetBrains Mono, monospace' }}
              axisLine={false}
              tickLine={false}
              width={38}
            />

            {/* Right Y: Risk score */}
            <YAxis
              yAxisId="score"
              orientation="right"
              domain={[0, 100]}
              tickFormatter={v => v}
              tick={{ fontSize:9, fill:'var(--accent-blue)', opacity:0.6, fontFamily:'JetBrains Mono, monospace' }}
              axisLine={false}
              tickLine={false}
              width={30}
            />

            <Tooltip content={<CustomTooltip />} cursor={{ stroke:'rgba(255,255,255,0.08)', strokeWidth:1 }}/>

            {/* 100% LEL reference line */}
            <ReferenceLine yAxisId="lel" y={100} stroke="var(--risk-medium)" opacity={0.3} strokeDasharray="4 4" label={{ value:'100% LEL', fill:'var(--risk-medium)', opacity:0.6, fontSize:9, position:'insideRight' }}/>

            {/* 70% LEL threshold */}
            <ReferenceLine yAxisId="lel" y={70} stroke="var(--risk-high)" opacity={0.25} strokeDasharray="4 4" label={{ value:'70% LEL', fill:'var(--risk-high)', opacity:0.5, fontSize:9, position:'insideRight' }}/>

            {/* Lead-time shaded region */}
            <ReferenceArea
              yAxisId="lel"
              x1={COMPOUND_TICK}
              x2={BASELINE_TICK}
              fill="var(--risk-low-dim)"
              stroke="var(--risk-low)"
              strokeWidth={0.5}
              opacity={0.3}
            />

            {/* Compound alert vertical line */}
            <ReferenceLine
              yAxisId="lel"
              x={COMPOUND_TICK}
              stroke="var(--risk-critical)"
              strokeDasharray="5 3"
              strokeWidth={1.5}
              label={{
                value:`⚠ Compound T=${COMPOUND_TICK}`,
                fill:'var(--risk-critical)',
                fontSize:9,
                fontWeight:700,
                position:'top',
              }}
            />

            {/* Baseline/breach vertical line */}
            <ReferenceLine
              yAxisId="lel"
              x={BASELINE_TICK}
              stroke="var(--risk-medium)"
              strokeDasharray="5 3"
              strokeWidth={1.5}
              label={{
                value:`💥 Breach T=${BASELINE_TICK}`,
                fill:'var(--risk-medium)',
                fontSize:9,
                fontWeight:700,
                position:'top',
              }}
            />

            {/* Current tick marker */}
            {currentTick > 0 && (
              <ReferenceLine
                yAxisId="lel"
                x={currentTick}
                stroke="var(--accent-blue)"
                strokeWidth={1.2}
                opacity={0.6}
              />
            )}

            {/* Gas concentration line */}
            <Line
              yAxisId="lel"
              type="monotone"
              dataKey="incident_zone_lel_pct"
              stroke="var(--risk-medium)"
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r:5, fill:'var(--risk-medium)', stroke:'var(--risk-medium-glow)', strokeWidth:4 }}
              name="Gas % LEL"
            />

            {/* Risk score line */}
            <Line
              yAxisId="score"
              type="monotone"
              dataKey="incident_zone_score"
              stroke="var(--accent-blue)"
              strokeWidth={2}
              dot={false}
              strokeDasharray="none"
              activeDot={{ r:4, fill:'var(--accent-blue)', stroke:'var(--accent-blue-dim)', strokeWidth:3 }}
              name="Risk Score"
              opacity={0.8}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Key insight footer */}
      <div style={{
        padding:'8px 14px',
        borderTop:'1px solid rgba(255,255,255,0.04)',
        fontSize:10,
        color:'var(--text-muted)',
        display:'flex',
        gap:20,
        flexWrap:'wrap',
      }}>
        <span>
          <span style={{ color:'var(--risk-critical)', fontWeight:700 }}>Compound system</span>: alerts at T=42
          (gas 55.1% LEL + Hot Work PTW P-1042 + worker Arjun Kumar in zone)
        </span>
        <span>
          <span style={{ color:'var(--risk-medium)', fontWeight:700 }}>Single-sensor baseline</span>: fires at T=50 only
          (100% LEL threshold breach — too late)
        </span>
        <span style={{ color:'var(--risk-low)', fontWeight:700 }}>→ {LEAD_TIME} minutes saved</span>
      </div>
    </div>
  )
}
