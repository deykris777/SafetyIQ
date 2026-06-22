import React, { useState, useCallback, useMemo } from 'react'

// ── Zone layout (must match backend plant_layout.py) ──────────────────────
const ZONES = [
  { id:'Z1', name:'Coke Oven Battery 3', x:30,  y:30,  w:210, h:150, hazard:'hot-work-restricted', short:'COB-3' },
  { id:'Z2', name:'Gas Holder East',     x:290, y:30,  w:175, h:175, hazard:'confined-space',      short:'GHE'   },
  { id:'Z3', name:'Coal Preparation',    x:515, y:30,  w:195, h:135, hazard:'hot-work-restricted', short:'COAL'  },
  { id:'Z4', name:'Blast Furnace Tap',   x:760, y:30,  w:215, h:175, hazard:'hot-work-restricted', short:'BF-TAP'},
  { id:'Z5', name:'Maintenance Bay 2',   x:30,  y:265, w:195, h:150, hazard:'normal',              short:'MNT-2' },
  { id:'Z6', name:'Control Room',        x:280, y:265, w:155, h:115, hazard:'normal',              short:'CTRL'  },
  { id:'Z7', name:'Chemical Store',      x:490, y:265, w:175, h:150, hazard:'confined-space',      short:'CHEM'  },
  { id:'Z8', name:'Quenching Tower',     x:720, y:265, w:255, h:150, hazard:'hot-work-restricted', short:'QT'    },
]

// Adjacency pipe connections to draw on the SVG
const PIPES = [
  ['Z1','Z2'], ['Z1','Z5'],
  ['Z2','Z3'], ['Z2','Z6'],
  ['Z3','Z4'], ['Z3','Z7'],
  ['Z4','Z8'], ['Z5','Z6'],
  ['Z6','Z7'], ['Z7','Z8'],
]

// Risk-level → fill/stroke/glow colors
const RISK_COLORS = {
  LOW:      { fill:'rgba(63,185,80,0.10)',   stroke:'rgba(63,185,80,0.55)',   lel:'#3fb950', glow:false },
  MEDIUM:   { fill:'rgba(210,153,34,0.15)',  stroke:'rgba(210,153,34,0.70)',  lel:'#d29922', glow:false },
  HIGH:     { fill:'rgba(248,81,73,0.20)',   stroke:'rgba(248,81,73,0.80)',   lel:'#f85149', glow:true  },
  CRITICAL: { fill:'rgba(255,123,114,0.28)', stroke:'rgba(255,123,114,1.0)',  lel:'#ff7b72', glow:true  },
}

const HAZARD_COLORS = {
  'hot-work-restricted': '#f59e0b',
  'confined-space':      '#a78bfa',
  'normal':              '#6b7280',
}

// Worker badge positions within a zone (by index 0-4)
const WORKER_OFFSETS = [
  { rx:0.18, ry:0.78 }, { rx:0.50, ry:0.78 }, { rx:0.82, ry:0.78 },
  { rx:0.25, ry:0.55 }, { rx:0.75, ry:0.55 },
]

function centreOf(zone) {
  return { cx: zone.x + zone.w / 2, cy: zone.y + zone.h / 2 }
}

export default function PlantHeatmap({ tickState }) {
  const [tooltip, setTooltip] = useState(null)
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 })

  const zoneRiskMap = useMemo(() => {
    if (!tickState?.zone_risks) return {}
    return Object.fromEntries(tickState.zone_risks.map(r => [r.zone_id, r]))
  }, [tickState])

  const activePermits    = tickState?.active_permits    ?? []
  const workerLocations  = tickState?.worker_locations  ?? []

  // Group workers by zone
  const workersByZone = useMemo(() => {
    const map = {}
    workerLocations.forEach(w => {
      if (!map[w.zone_id]) map[w.zone_id] = []
      map[w.zone_id].push(w)
    })
    return map
  }, [workerLocations])

  // Group permits by zone
  const permitsByZone = useMemo(() => {
    const map = {}
    activePermits.forEach(p => {
      if (!map[p.zone_id]) map[p.zone_id] = []
      map[p.zone_id].push(p)
    })
    return map
  }, [activePermits])

  const handleMouseMove = useCallback((e) => {
    setMousePos({ x: e.clientX, y: e.clientY })
  }, [])

  const handleZoneEnter = useCallback((zone, risk) => {
    setTooltip({ zone, risk })
  }, [])

  const handleZoneLeave = useCallback(() => {
    setTooltip(null)
  }, [])

  return (
    <div className="heatmap-container glass-panel" onMouseMove={handleMouseMove}>
      {/* Header */}
      <div className="panel-header">
        <span className="panel-title">⬡ Plant Layout — Live Risk View</span>
        <div style={{ display:'flex', gap:8 }}>
          <span className="panel-badge">8 Zones</span>
          <span className="panel-badge">5 Workers</span>
          <span className="panel-badge">{activePermits.length} Active PTW</span>
        </div>
      </div>

      {/* SVG */}
      <div className="heatmap-svg-wrap">
        <svg
          viewBox="0 0 1000 435"
          className="plant-heatmap"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            {/* Grid pattern */}
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.025)" strokeWidth="0.5"/>
            </pattern>

            {/* Glow filter */}
            <filter id="glow-red" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="5" result="blur"/>
              <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
            <filter id="glow-amber" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur"/>
              <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>

            {/* Worker gradient */}
            <radialGradient id="worker-grad" cx="50%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#93c5fd"/>
              <stop offset="100%" stopColor="#3b82f6"/>
            </radialGradient>
          </defs>

          {/* Background */}
          <rect width="1000" height="435" fill="rgba(6,10,16,0.4)" rx="8"/>
          <rect width="1000" height="435" fill="url(#grid)" rx="8"/>

          {/* Pipe connections between adjacent zones */}
          {PIPES.map(([a, b]) => {
            const za = ZONES.find(z => z.id === a)
            const zb = ZONES.find(z => z.id === b)
            if (!za || !zb) return null
            const ca = centreOf(za), cb = centreOf(zb)
            return (
              <line
                key={`${a}-${b}`}
                x1={ca.cx} y1={ca.cy} x2={cb.cx} y2={cb.cy}
                stroke="rgba(255,255,255,0.06)"
                strokeWidth="1.5"
                strokeDasharray="6 4"
              />
            )
          })}

          {/* Zones */}
          {ZONES.map(zone => {
            const risk   = zoneRiskMap[zone.id]
            const level  = risk?.risk_level ?? 'LOW'
            const colors = RISK_COLORS[level]
            const lel    = risk?.lel_pct ?? 0
            const score  = risk?.score   ?? 0
            const isCompound = risk?.compound_flag ?? false
            const strokeW = isCompound ? 2 : 1
            const filter  = level === 'CRITICAL' ? 'url(#glow-red)'
                          : level === 'HIGH'     ? 'url(#glow-amber)'
                          : undefined
            const workers = workersByZone[zone.id] ?? []
            const permits = permitsByZone[zone.id]  ?? []

            return (
              <g
                key={zone.id}
                onMouseEnter={() => handleZoneEnter(zone, risk)}
                onMouseLeave={handleZoneLeave}
                style={{ cursor:'pointer' }}
              >
                {/* Zone body */}
                <rect
                  x={zone.x} y={zone.y} width={zone.w} height={zone.h}
                  fill={colors.fill}
                  stroke={colors.stroke}
                  strokeWidth={strokeW}
                  rx={6}
                  filter={filter}
                  className="zone-rect"
                />

                {/* Compound risk pulsing border overlay */}
                {isCompound && (
                  <rect
                    x={zone.x} y={zone.y} width={zone.w} height={zone.h}
                    fill="none"
                    stroke={colors.stroke}
                    strokeWidth={3}
                    rx={6}
                    opacity={0.6}
                    style={{ animation: 'badge-pulse 1.5s ease-in-out infinite' }}
                  />
                )}

                {/* Hazard class accent bar */}
                <rect
                  x={zone.x} y={zone.y} width={zone.w} height={4}
                  fill={HAZARD_COLORS[zone.hazard] ?? '#6b7280'}
                  rx={6}
                  opacity={0.7}
                />

                {/* Zone ID */}
                <text
                  x={zone.x + 8} y={zone.y + 18}
                  className="zone-label-id"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                  fill="rgba(230,237,243,0.45)"
                >
                  {zone.id}
                </text>

                {/* Zone name */}
                <text
                  x={zone.x + zone.w / 2} y={zone.y + 32}
                  textAnchor="middle"
                  className="zone-label-name"
                  fontSize="11"
                  fontFamily="Inter, sans-serif"
                  fontWeight="600"
                  fill="#e6edf3"
                >
                  {zone.name.length > 18 ? zone.name.slice(0, 17) + '…' : zone.name}
                </text>

                {/* LEL % (big) */}
                <text
                  x={zone.x + zone.w / 2} y={zone.y + zone.h / 2 + 6}
                  textAnchor="middle"
                  className="zone-label-lel"
                  fontSize="22"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                  fill={colors.lel}
                >
                  {lel.toFixed(1)}%
                </text>
                <text
                  x={zone.x + zone.w / 2} y={zone.y + zone.h / 2 + 18}
                  textAnchor="middle"
                  fontSize="8"
                  fontFamily="Inter, sans-serif"
                  fill="rgba(230,237,243,0.4)"
                >
                  LEL
                </text>

                {/* Risk score chip */}
                <rect
                  x={zone.x + zone.w - 38} y={zone.y + zone.h - 20}
                  width={34} height={14}
                  rx={4}
                  fill="rgba(0,0,0,0.4)"
                />
                <text
                  x={zone.x + zone.w - 21} y={zone.y + zone.h - 9}
                  textAnchor="middle"
                  className="zone-label-score"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                  fill="rgba(230,237,243,0.6)"
                >
                  {score}/100
                </text>

                {/* Compound risk flag */}
                {isCompound && (
                  <>
                    <rect
                      x={zone.x + 6} y={zone.y + zone.h - 20}
                      width={52} height={14}
                      rx={3}
                      fill="rgba(255,123,114,0.25)"
                      stroke="rgba(255,123,114,0.6)"
                      strokeWidth={0.8}
                    />
                    <text
                      x={zone.x + 32} y={zone.y + zone.h - 9}
                      textAnchor="middle"
                      fontSize="7.5"
                      fontFamily="Inter, sans-serif"
                      fontWeight="700"
                      fill="#ff7b72"
                    >
                      ⚠ COMPOUND
                    </text>
                  </>
                )}

                {/* PTW permit badges (top-right) */}
                {permits.slice(0, 2).map((p, i) => {
                  const bx = zone.x + zone.w - 56 - i * 0
                  const by = zone.y + 8 + i * 16
                  const bcolor = p.permit_type === 'Hot Work'      ? '#ef4444'
                               : p.permit_type === 'Confined Space' ? '#a78bfa'
                               : '#6b7280'
                  return (
                    <g key={p.permit_id}>
                      <rect x={bx} y={by} width={50} height={13} rx={3} fill={bcolor} opacity={0.85}/>
                      <text
                        x={bx + 25} y={by + 9}
                        textAnchor="middle"
                        fontSize="7"
                        fontFamily="Inter, sans-serif"
                        fontWeight="700"
                        fill="white"
                      >
                        {p.permit_id}
                      </text>
                    </g>
                  )
                })}

                {/* Worker markers */}
                {workers.map((w, i) => {
                  const off = WORKER_OFFSETS[i % WORKER_OFFSETS.length]
                  const wx = zone.x + zone.w * off.rx
                  const wy = zone.y + zone.h * off.ry
                  const isW03 = w.worker_id === 'W-03'
                  return (
                    <g key={w.worker_id}>
                      {isW03 && (
                        <circle cx={wx} cy={wy} r={12} fill="rgba(248,81,73,0.15)" stroke="rgba(248,81,73,0.4)" strokeWidth={1}/>
                      )}
                      <circle
                        cx={wx} cy={wy} r={7}
                        fill={w.badge_color ?? '#60a5fa'}
                        stroke="rgba(0,0,0,0.6)"
                        strokeWidth={1.5}
                      />
                      <text
                        x={wx} y={wy + 3}
                        textAnchor="middle"
                        fontSize="6"
                        fontFamily="JetBrains Mono, monospace"
                        fontWeight="700"
                        fill="white"
                      >
                        {w.worker_id.replace('W-', '')}
                      </text>
                    </g>
                  )
                })}
              </g>
            )
          })}

          {/* Legend: hazard classes */}
          {[
            { label:'Hot Work Restricted', color:'#f59e0b' },
            { label:'Confined Space',      color:'#a78bfa' },
            { label:'Normal',              color:'#6b7280' },
          ].map((l, i) => (
            <g key={l.label} transform={`translate(${10 + i * 175}, 410)`}>
              <rect x={0} y={0} width={10} height={10} rx={2} fill={l.color} opacity={0.8}/>
              <text x={15} y={9} fontSize="9" fontFamily="Inter, sans-serif" fill="rgba(230,237,243,0.45)">{l.label}</text>
            </g>
          ))}

          {/* Legend: worker */}
          <g transform="translate(540, 407)">
            <circle cx={5} cy={5} r={5} fill="#60a5fa"/>
            <text x={14} y={9} fontSize="9" fontFamily="Inter, sans-serif" fill="rgba(230,237,243,0.45)">Worker (RFID beacon)</text>
          </g>

          {/* Legend: PTW */}
          <g transform="translate(700, 407)">
            <rect x={0} y={0} width={18} height={10} rx={2} fill="#ef4444" opacity={0.8}/>
            <text x={22} y={9} fontSize="9" fontFamily="Inter, sans-serif" fill="rgba(230,237,243,0.45)">Active PTW permit</text>
          </g>
        </svg>
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div
          className="zone-tooltip"
          style={{
            left: mousePos.x + 14,
            top: Math.min(mousePos.y - 10, window.innerHeight - 200),
          }}
        >
          <div className="tooltip-title">{tooltip.zone.name}</div>
          <div className="tooltip-row"><span>Zone ID</span><span>{tooltip.zone.id}</span></div>
          <div className="tooltip-row"><span>Hazard class</span><span>{tooltip.zone.hazard}</span></div>
          <div className="tooltip-row"><span>Gas concentration</span><span>{tooltip.risk?.lel_pct?.toFixed(1) ?? '—'}% LEL</span></div>
          <div className="tooltip-row"><span>Gas (ppm)</span><span>{tooltip.risk?.gas_ppm?.toFixed(0) ?? '—'} ppm</span></div>
          <div className="tooltip-row"><span>Risk score</span><span>{tooltip.risk?.score ?? 0}/100</span></div>
          <div className="tooltip-row"><span>Status</span><span style={{ color: RISK_COLORS[tooltip.risk?.risk_level ?? 'LOW'].lel }}>{tooltip.risk?.risk_level ?? 'LOW'}</span></div>
          {tooltip.risk?.compound_flag && (
            <div style={{ marginTop:6, padding:'4px 8px', background:'rgba(255,123,114,0.1)', borderRadius:4, fontSize:10, color:'#ff7b72', fontWeight:600 }}>
              ⚠ COMPOUND RISK ACTIVE
            </div>
          )}
        </div>
      )}
    </div>
  )
}
