import React, { useMemo } from 'react'

const SEVERITY_ICON = { CRITICAL: '🔴', WARNING: '🟡', INFO: '🔵' }

export default function AlertPanel({ tickState, scenarioInfo }) {
  const alerts    = tickState?.alerts            ?? []
  const allZones  = tickState?.zone_risks        ?? []
  const leadTime  = tickState?.lead_time_minutes ?? null
  const firstAlert = tickState?.first_compound_alert_tick

  // Show elevated zones even if not compound
  const elevatedZones = useMemo(() =>
    allZones.filter(z => z.score >= 25 && !z.compound_flag),
  [allZones])

  const hasCompound = alerts.length > 0
  const totalTriggers = alerts.reduce((n, a) => n + (a.triggered_rules?.length ?? 0), 0)

  return (
    <div className="alert-panel glass-panel" style={{ display:'flex', flexDirection:'column', overflow:'hidden' }}>
      {/* Panel header */}
      <div className="panel-header">
        <span className="panel-title">⚡ Alert Intelligence</span>
        <div style={{ display:'flex', gap:6 }}>
          {hasCompound && (
            <span className="panel-badge" style={{ color:'#ff7b72', borderColor:'rgba(255,123,114,0.4)', background:'rgba(255,123,114,0.1)' }}>
              {alerts.length} COMPOUND
            </span>
          )}
          <span className="panel-badge">{elevatedZones.length} elevated</span>
        </div>
      </div>

      {/* Lead-time hero metric */}
      <div className={`lead-time-hero ${firstAlert != null ? 'active' : ''}`}>
        <div className="lead-time-number">
          {leadTime != null ? leadTime : '—'}
        </div>
        <div>
          <div className="lead-time-label">
            <strong>
              {leadTime != null ? 'Minute Early Warning' : 'Monitoring…'}
            </strong>
            {leadTime != null
              ? `Compound risk flagged at T=${firstAlert} — threshold breach at T=${scenarioInfo?.baseline_alert_tick ?? 50}`
              : 'No compound risk detected yet'
            }
          </div>
          <div className="lead-time-sub">
            {leadTime != null
              ? `⚡ ${leadTime}m lead time vs. single-sensor baseline`
              : 'Single-sensor baseline: fires only at 100% LEL'
            }
          </div>
        </div>
      </div>

      {/* Alert list */}
      <div className="alert-panel-inner">

        {/* Compound alerts */}
        {alerts.length === 0 && (
          <div className="alerts-empty">
            <div className="alerts-empty-icon">🛡️</div>
            <div>No compound risk detected</div>
            <div style={{ fontSize:10, opacity:0.6 }}>
              All zones within safe operating parameters
            </div>
          </div>
        )}

        {alerts.map(alert => (
          <div key={alert.zone_id} className={`alert-card ${alert.risk_level}`}>
            <div className="alert-card-header">
              <div className="alert-zone-name">{alert.zone_name}</div>
              <span className={`alert-risk-chip ${alert.risk_level}`}>{alert.risk_level}</span>
              <span className="alert-score mono">{alert.score}/100</span>
            </div>

            {alert.compound_flag && (
              <div className="alert-compound-flag">
                ⚠ COMPOUND RISK — {alert.triggered_rules?.length ?? 0} signals
              </div>
            )}

            {/* Gas reading */}
            <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:6 }}>
              <div style={{ fontFamily:'JetBrains Mono, monospace', fontSize:13, fontWeight:700, color: alert.risk_level === 'CRITICAL' ? '#ff7b72' : '#f85149' }}>
                {alert.lel_pct?.toFixed(1)}% LEL
              </div>
              <div style={{ fontSize:10, color:'rgba(230,237,243,0.5)' }}>
                ({alert.gas_ppm?.toFixed(0)} ppm {alert.gas_type})
              </div>
            </div>

            {/* Triggered rules */}
            {(alert.triggered_rules ?? []).map((r, i) => (
              <div key={i} className={`alert-rule ${r.severity}`}>
                {SEVERITY_ICON[r.severity] ?? '•'} {r.detail}
              </div>
            ))}

            {/* Workers in zone */}
            {(alert.workers ?? []).length > 0 && (
              <div style={{ marginTop:6, display:'flex', flexWrap:'wrap', gap:4 }}>
                {alert.workers.map(w => (
                  <span key={w.worker_id} style={{
                    fontSize:9, padding:'1px 7px', borderRadius:8,
                    background:'rgba(248,81,73,0.12)', border:'1px solid rgba(248,81,73,0.3)',
                    color:'#fca5a5', fontWeight:600,
                  }}>
                    👤 {w.name}
                  </span>
                ))}
              </div>
            )}

            {/* Permits in zone */}
            {(alert.active_permits ?? []).length > 0 && (
              <div style={{ marginTop:4, display:'flex', flexWrap:'wrap', gap:4 }}>
                {alert.active_permits.map(p => (
                  <span key={p.permit_id} style={{
                    fontSize:9, padding:'1px 7px', borderRadius:8,
                    background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.3)',
                    color:'#fca5a5', fontWeight:600,
                  }}>
                    📋 {p.permit_id} ({p.permit_type})
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}

        {/* Elevated (non-compound) zones */}
        {elevatedZones.length > 0 && (
          <>
            <div style={{ fontSize:10, color:'rgba(230,237,243,0.3)', letterSpacing:'0.8px', textTransform:'uppercase', padding:'4px 2px' }}>
              Monitoring — Elevated
            </div>
            {elevatedZones.map(zone => (
              <div key={zone.zone_id} className={`alert-card ${zone.risk_level}`} style={{ opacity:0.75 }}>
                <div className="alert-card-header">
                  <div className="alert-zone-name">{zone.zone_name}</div>
                  <span className={`alert-risk-chip ${zone.risk_level}`}>{zone.risk_level}</span>
                  <span className="alert-score mono">{zone.score}/100</span>
                </div>
                <div style={{ fontSize:10, color:'rgba(230,237,243,0.5)', marginTop:2 }}>
                  {zone.lel_pct?.toFixed(1)}% LEL · {zone.triggered_rules?.length ?? 0} signal(s)
                </div>
              </div>
            ))}
          </>
        )}

        {/* Scenario info footer */}
        {scenarioInfo && (
          <div style={{
            marginTop:'auto', paddingTop:8, borderTop:'1px solid rgba(255,255,255,0.06)',
            fontSize:10, color:'rgba(230,237,243,0.3)', lineHeight:1.6,
          }}>
            <div style={{ color:'rgba(56,139,253,0.6)', fontWeight:600, marginBottom:4, textTransform:'uppercase', letterSpacing:'0.5px', fontSize:9 }}>
              ⓘ Simulation Data
            </div>
            {scenarioInfo.data_disclaimer?.slice(0, 140)}…
          </div>
        )}
      </div>
    </div>
  )
}
