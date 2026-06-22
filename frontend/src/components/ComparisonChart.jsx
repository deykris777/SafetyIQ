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
      background:'rgba(6,10,16,0.95)', border:'1px solid rgba(255,255,255,0.12)',
      borderRadius:8, padding:'8px 12px', fontSize:11,
    }}>
      <div style={{ fontFamily:'JetBrains Mono, monospace', fontWeight:700, marginBottom:6, color:'#e6edf3' }}>
        T+{String(label).padStart(2,'0')}m
      </div>
      {lel && (
        <div style={{ color: lel.value >= 100 ? '#ff7b72' : lel.value >= 70 ? '#f85149' : '#d29922' }}>
          Gas: {lel.value?.toFixed(1)}% LEL
        </div>
      )}
      {score && (
        <div style={{ color:'#60a5fa', marginTop:2 }}>
          Risk score: {score.value?.toFixed(0)}/100
        </div>
      )}
      {label === COMPOUND_TICK && (
        <div style={{ color:'#ff7b72', fontWeight:700, marginTop:4, fontSize:10 }}>
          ⚠ COMPOUND ALERT FIRED
        </div>
      )}
      {label === BASELINE_TICK && (
        <div style={{ color:'#d29922', fontWeight:700, marginTop:4, fontSize:10 }}>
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
          <div className="legend-line" style={{ background:'#f59e0b' }}/>
          Gas Concentration (% LEL)
        </div>
        <div className="legend-item">
          <div className="legend-line" style={{ background:'#60a5fa' }}/>
          Compound Risk Score
        </div>
        <div className="legend-item">
          <div className="legend-dash" style={{ borderColor:'#ff7b72' }}/>
          Compound Alert (T=42)
        </div>
        <div className="legend-item">
          <div className="legend-dash" style={{ borderColor:'#d29922' }}/>
          Baseline/Threshold Breach (T=50)
        </div>
        <div className="legend-item">
          <div className="legend-line" style={{ background:'rgba(63,185,80,0.4)', height:8, borderRadius:2 }}/>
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
              tick={{ fontSize:9, fill:'rgba(230,237,243,0.35)', fontFamily:'JetBrains Mono, monospace' }}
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
              tick={{ fontSize:9, fill:'rgba(96,165,250,0.5)', fontFamily:'JetBrains Mono, monospace' }}
              axisLine={false}
              tickLine={false}
              width={30}
            />

            <Tooltip content={<CustomTooltip />} cursor={{ stroke:'rgba(255,255,255,0.1)', strokeWidth:1 }}/>

            {/* 100% LEL reference line */}
            <ReferenceLine yAxisId="lel" y={100} stroke="rgba(210,153,34,0.3)" strokeDasharray="4 4" label={{ value:'100% LEL', fill:'rgba(210,153,34,0.5)', fontSize:9, position:'insideRight' }}/>

            {/* 70% LEL threshold */}
            <ReferenceLine yAxisId="lel" y={70} stroke="rgba(248,81,73,0.25)" strokeDasharray="4 4" label={{ value:'70% LEL', fill:'rgba(248,81,73,0.4)', fontSize:9, position:'insideRight' }}/>

            {/* Lead-time shaded region */}
            <ReferenceArea
              yAxisId="lel"
              x1={COMPOUND_TICK}
              x2={BASELINE_TICK}
              fill="rgba(63,185,80,0.06)"
              stroke="rgba(63,185,80,0.15)"
              strokeWidth={1}
            />

            {/* Compound alert vertical line */}
            <ReferenceLine
              yAxisId="lel"
              x={COMPOUND_TICK}
              stroke="#ff7b72"
              strokeDasharray="5 3"
              strokeWidth={1.5}
              label={{
                value:`⚠ Compound T=${COMPOUND_TICK}`,
                fill:'#ff7b72',
                fontSize:9,
                fontWeight:700,
                position:'top',
              }}
            />

            {/* Baseline/breach vertical line */}
            <ReferenceLine
              yAxisId="lel"
              x={BASELINE_TICK}
              stroke="#d29922"
              strokeDasharray="5 3"
              strokeWidth={1.5}
              label={{
                value:`💥 Breach T=${BASELINE_TICK}`,
                fill:'#d29922',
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
                stroke="rgba(56,139,253,0.6)"
                strokeWidth={1}
              />
            )}

            {/* Gas concentration line */}
            <Line
              yAxisId="lel"
              type="monotone"
              dataKey="incident_zone_lel_pct"
              stroke="#f59e0b"
              strokeWidth={2}
              dot={false}
              activeDot={{ r:4, fill:'#f59e0b', stroke:'rgba(245,158,11,0.4)', strokeWidth:3 }}
              name="Gas % LEL"
            />

            {/* Risk score line */}
            <Line
              yAxisId="score"
              type="monotone"
              dataKey="incident_zone_score"
              stroke="#60a5fa"
              strokeWidth={1.5}
              dot={false}
              strokeDasharray="none"
              activeDot={{ r:3, fill:'#60a5fa' }}
              name="Risk Score"
              opacity={0.7}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Key insight footer */}
      <div style={{
        padding:'6px 14px',
        borderTop:'1px solid rgba(255,255,255,0.05)',
        fontSize:10,
        color:'rgba(230,237,243,0.4)',
        display:'flex',
        gap:20,
        flexWrap:'wrap',
      }}>
        <span>
          <span style={{ color:'#ff7b72', fontWeight:700 }}>Compound system</span>: alerts at T=42
          (gas 55.1% LEL + Hot Work PTW P-1042 + worker Arjun Kumar in zone)
        </span>
        <span>
          <span style={{ color:'#d29922', fontWeight:700 }}>Single-sensor baseline</span>: fires at T=50 only
          (100% LEL threshold breach — too late)
        </span>
        <span style={{ color:'#3fb950', fontWeight:700 }}>→ {LEAD_TIME} minutes saved</span>
      </div>
    </div>
  )
}
