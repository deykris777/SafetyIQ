/**
 * useSimulation — simulation state hook
 *
 * Manages:
 *  - Full timeline fetch (REST) for the comparison chart
 *  - Scenario info fetch (REST) for metadata
 *  - Per-tick state (REST) — fetched on each tick increment
 *  - Play / pause / seek controls (client-side setInterval)
 *  - WebSocket connection (used by backend; hook also supports WS seek)
 */

import { useState, useEffect, useRef, useCallback } from 'react'

const API   = 'http://localhost:8000'
const WS    = 'ws://localhost:8000/ws/stream'
const TOTAL = 60

export function useSimulation() {
  const [currentTick,   setCurrentTick]   = useState(0)
  const [tickState,     setTickState]     = useState(null)
  const [isPlaying,     setIsPlaying]     = useState(false)
  const [speed,         setSpeed]         = useState(1)
  const [isConnected,   setIsConnected]   = useState(false)
  const [fullTimeline,  setFullTimeline]  = useState([])
  const [scenarioInfo,  setScenarioInfo]  = useState(null)
  const [isLoading,     setIsLoading]     = useState(true)
  const [error,         setError]         = useState(null)

  const playIntervalRef = useRef(null)
  const isPlayingRef    = useRef(false)
  const wsRef           = useRef(null)

  // ----------------------------------------------------------------
  // Fetch static data on mount
  // ----------------------------------------------------------------
  useEffect(() => {
    const load = async () => {
      try {
        const [infoRes, timelineRes, initRes] = await Promise.all([
          fetch(`${API}/api/info`),
          fetch(`${API}/api/timeline`),
          fetch(`${API}/api/state/0`),
        ])
        setScenarioInfo(await infoRes.json())
        setFullTimeline(await timelineRes.json())
        setTickState(await initRes.json())
        setIsLoading(false)
      } catch (e) {
        setError('Cannot reach backend at localhost:8000. Start the server first.')
        setIsLoading(false)
      }
    }
    load()
  }, [])

  // ----------------------------------------------------------------
  // WebSocket — for streaming (also used as signalling channel)
  // ----------------------------------------------------------------
  useEffect(() => {
    const connect = () => {
      try {
        const ws = new WebSocket(WS)
        wsRef.current = ws
        ws.onopen    = () => setIsConnected(true)
        ws.onclose   = () => { setIsConnected(false); wsRef.current = null }
        ws.onerror   = () => { setIsConnected(false) }
        ws.onmessage = () => {} // REST-driven; WS kept for backend demonstration
      } catch (_) { /* WS not critical for demo */ }
    }
    connect()
    return () => { if (wsRef.current) wsRef.current.close() }
  }, [])

  // ----------------------------------------------------------------
  // Fetch tick state whenever currentTick changes
  // ----------------------------------------------------------------
  useEffect(() => {
    if (isLoading) return
    fetch(`${API}/api/state/${currentTick}`)
      .then(r => r.json())
      .then(d => setTickState(d))
      .catch(() => {})
  }, [currentTick, isLoading])

  // ----------------------------------------------------------------
  // Controls
  // ----------------------------------------------------------------
  const play = useCallback((playSpeed) => {
    const s = playSpeed ?? speed
    if (isPlayingRef.current) return
    isPlayingRef.current = true
    setIsPlaying(true)

    const interval = setInterval(() => {
      setCurrentTick(prev => {
        const next = prev + 1
        if (next >= TOTAL) {
          clearInterval(interval)
          playIntervalRef.current = null
          isPlayingRef.current = false
          setIsPlaying(false)
          return prev
        }
        return next
      })
    }, Math.round(1000 / s))

    playIntervalRef.current = interval
  }, [speed])

  const pause = useCallback(() => {
    if (playIntervalRef.current) {
      clearInterval(playIntervalRef.current)
      playIntervalRef.current = null
    }
    isPlayingRef.current = false
    setIsPlaying(false)
  }, [])

  const seekToTick = useCallback((tick) => {
    pause()
    const t = Math.max(0, Math.min(tick, TOTAL - 1))
    setCurrentTick(t)
  }, [pause])

  const reset = useCallback(() => {
    pause()
    setCurrentTick(0)
  }, [pause])

  const skipToAlert = useCallback(() => {
    if (!scenarioInfo) return
    seekToTick(scenarioInfo.compound_alert_tick ?? 42)
  }, [scenarioInfo, seekToTick])

  const changeSpeed = useCallback((s) => {
    setSpeed(s)
    if (isPlayingRef.current) {
      pause()
      // restart with new speed after small delay
      setTimeout(() => play(s), 50)
    }
  }, [pause, play])

  return {
    currentTick,
    tickState,
    isPlaying,
    speed,
    isConnected,
    fullTimeline,
    scenarioInfo,
    isLoading,
    error,
    totalTicks: TOTAL,
    // controls
    play,
    pause,
    seekToTick,
    reset,
    skipToAlert,
    changeSpeed,
  }
}
