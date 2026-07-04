'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import type { Category } from '@/lib/types'
import GlassCard from '@/components/GlassCard'

type Mode = 'work' | 'short' | 'long'

const MODES: Record<Mode, { label: string; minutes: number; color: string }> = {
  work:  { label: 'Focus',       minutes: 25, color: '#5B9DFF' },
  short: { label: 'Short break', minutes: 5,  color: '#34D399' },
  long:  { label: 'Long break',  minutes: 15, color: '#A78BFA' },
}

type Session = { label: string; category: string; color: string; minutes: number; completedAt: string }

export default function PomodoroPage() {
  const [mode, setMode]               = useState<Mode>('work')
  const [customMins, setCustomMins]   = useState<Record<Mode, number>>({ work: 25, short: 5, long: 15 })
  const [secondsLeft, setSecondsLeft] = useState(25 * 60)
  const [running, setRunning]         = useState(false)
  const [round, setRound]             = useState(1)          // pomodoros completed this session
  const [sessions, setSessions]       = useState<Session[]>([])
  const [categories, setCategories]   = useState<Category[]>([])
  const [selectedCat, setSelectedCat] = useState<string>('')
  const [showSettings, setShowSettings] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)

  // Load categories for linking focus sessions to tracker
  useEffect(() => {
    supabase.from('categories').select('*').order('created_at').then(({ data }) => {
      setCategories(data ?? [])
      if (data && data.length > 0) setSelectedCat(data[0].id)
    })
  }, [])

  // Reset timer when mode or custom duration changes
  useEffect(() => {
    setSecondsLeft(customMins[mode] * 60)
    setRunning(false)
    if (intervalRef.current) clearInterval(intervalRef.current)
  }, [mode, customMins])

  const playDone = useCallback(() => {
    try {
      const ctx = new AudioContext()
      audioCtxRef.current = ctx
      const tones = [523, 659, 784, 1047] // C5 E5 G5 C6
      tones.forEach((freq, i) => {
        const osc  = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.connect(gain); gain.connect(ctx.destination)
        osc.frequency.value = freq
        osc.type = 'sine'
        const t = ctx.currentTime + i * 0.18
        gain.gain.setValueAtTime(0, t)
        gain.gain.linearRampToValueAtTime(0.18, t + 0.05)
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4)
        osc.start(t); osc.stop(t + 0.4)
      })
    } catch { /* audio blocked is fine */ }
  }, [])

  const handleComplete = useCallback(() => {
    setRunning(false)
    playDone()
    if (mode === 'work') {
      const cat = categories.find(c => c.id === selectedCat)
      const newSession: Session = {
        label: `Pomodoro #${round}`,
        category: cat?.name ?? 'Focus',
        color: cat?.color ?? '#5B9DFF',
        minutes: customMins.work,
        completedAt: new Date().toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' }),
      }
      setSessions(prev => [newSession, ...prev.slice(0, 19)])
      setRound(r => r + 1)
      // Auto-suggest break
      const nextMode: Mode = round % 4 === 0 ? 'long' : 'short'
      setTimeout(() => setMode(nextMode), 600)
    } else {
      setTimeout(() => setMode('work'), 600)
    }
  }, [mode, round, categories, selectedCat, customMins, playDone])

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setSecondsLeft(s => {
          if (s <= 1) { clearInterval(intervalRef.current!); handleComplete(); return 0 }
          return s - 1
        })
      }, 1000)
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [running, handleComplete])

  function toggle() { setRunning(r => !r) }

  function reset() {
    setRunning(false)
    setSecondsLeft(customMins[mode] * 60)
  }

  function skip() {
    setRunning(false)
    handleComplete()
  }

  const total    = customMins[mode] * 60
  const progress = (total - secondsLeft) / total
  const mins     = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const secs     = String(secondsLeft % 60).padStart(2, '0')
  const modeData = MODES[mode]

  // SVG ring
  const R   = 88
  const C   = 2 * Math.PI * R
  const dot = C * (1 - progress)

  const totalFocusToday = sessions.reduce((s, se) => s + se.minutes, 0)

  return (
    <main className="min-h-screen p-6 pb-28 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Pomodoro</h1>
          <p className="text-muted text-sm mt-0.5">Focus in intervals. Let Orbit track the time.</p>
        </div>
        <button onClick={() => setShowSettings(v => !v)}
          className="bg-white/10 hover:bg-white/15 border border-white/15 px-4 py-2 rounded-xl text-sm transition-colors">
          {showSettings ? 'Done' : '⚙ Settings'}
        </button>
      </div>

      {/* Settings panel */}
      {showSettings && (
        <GlassCard hover={false} className="mb-6">
          <p className="font-display text-sm font-bold mb-3">Durations (minutes)</p>
          <div className="grid grid-cols-3 gap-3">
            {(Object.keys(MODES) as Mode[]).map(m => (
              <div key={m}>
                <label className="text-xs text-muted block mb-1">{MODES[m].label}</label>
                <input
                  type="number" min={1} max={120}
                  value={customMins[m]}
                  onChange={e => setCustomMins(prev => ({ ...prev, [m]: Number(e.target.value) || prev[m] }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm outline-none font-mono"
                />
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Mode tabs */}
      <div className="flex gap-2 mb-8">
        {(Object.entries(MODES) as [Mode, typeof MODES[Mode]][]).map(([key, val]) => (
          <button key={key} onClick={() => setMode(key)}
            className="flex-1 py-2.5 rounded-xl text-sm font-medium transition-all border"
            style={{
              background:  mode === key ? `${val.color}22` : 'rgba(255,255,255,0.03)',
              borderColor: mode === key ? val.color : 'rgba(255,255,255,0.08)',
              color:       mode === key ? val.color : '#9098B8',
            }}>
            {val.label}
          </button>
        ))}
      </div>

      {/* Ring timer */}
      <div className="flex flex-col items-center mb-8">
        <div className="relative">
          <svg width={220} height={220} className="-rotate-90">
            {/* Track */}
            <circle cx={110} cy={110} r={R} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={10} />
            {/* Progress */}
            <circle
              cx={110} cy={110} r={R} fill="none"
              stroke={modeData.color}
              strokeWidth={10}
              strokeLinecap="round"
              strokeDasharray={C}
              strokeDashoffset={dot}
              style={{ transition: running ? 'stroke-dashoffset 1s linear' : 'none', filter: `drop-shadow(0 0 8px ${modeData.color}88)` }}
            />
          </svg>
          {/* Time overlay */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-5xl font-bold tracking-tight" style={{ color: modeData.color }}>
              {mins}:{secs}
            </span>
            <span className="text-muted text-xs mt-1 uppercase tracking-widest">{modeData.label}</span>
            {mode === 'work' && (
              <span className="text-muted text-[10px] mt-0.5 font-mono">#{round}</span>
            )}
          </div>
        </div>

        {/* Controls */}
        <div className="flex gap-3 mt-6">
          <button onClick={reset}
            className="w-12 h-12 rounded-2xl bg-white/8 hover:bg-white/12 border border-white/10 flex items-center justify-center text-muted transition-all hover:text-ink text-lg">
            ↺
          </button>
          <button onClick={toggle}
            className="w-20 h-12 rounded-2xl font-medium text-sm transition-all"
            style={{
              background: running ? 'rgba(255,255,255,0.1)' : `${modeData.color}`,
              color: running ? '#9098B8' : '#fff',
              border: running ? '1px solid rgba(255,255,255,0.15)' : 'none',
            }}>
            {running ? 'Pause' : 'Start'}
          </button>
          <button onClick={skip}
            className="w-12 h-12 rounded-2xl bg-white/8 hover:bg-white/12 border border-white/10 flex items-center justify-center text-muted transition-all hover:text-ink text-sm">
            ⏭
          </button>
        </div>
      </div>

      {/* Category link */}
      {mode === 'work' && categories.length > 0 && (
        <GlassCard hover={false} className="mb-6">
          <p className="text-xs text-muted mb-2">Logging focus time to</p>
          <div className="flex gap-2 flex-wrap">
            {categories.map(c => (
              <button key={c.id} type="button" onClick={() => setSelectedCat(c.id)}
                className="px-3 py-1.5 rounded-xl text-xs font-medium transition-all border"
                style={{
                  background:  selectedCat === c.id ? `${c.color}22` : 'rgba(255,255,255,0.04)',
                  borderColor: selectedCat === c.id ? c.color : 'rgba(255,255,255,0.08)',
                  color:       selectedCat === c.id ? c.color : '#9098B8',
                }}>
                {c.icon} {c.name}
              </button>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Today's sessions */}
      {sessions.length > 0 && (
        <GlassCard hover={false}>
          <div className="flex items-center justify-between mb-3">
            <p className="font-display text-sm font-bold">Today's sessions</p>
            <span className="font-mono text-xs text-muted">{totalFocusToday} min focus</span>
          </div>
          <div className="space-y-2">
            {sessions.map((s, i) => (
              <div key={i} className="flex items-center justify-between text-sm py-1.5 border-b border-white/6 last:border-0">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ background: s.color }} />
                  <span>{s.label}</span>
                  <span className="text-xs px-2 py-0.5 rounded-lg"
                    style={{ background: `${s.color}18`, color: s.color }}>
                    {s.category}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-muted text-xs">
                  <span className="font-mono">{s.minutes}m</span>
                  <span>{s.completedAt}</span>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      )}
    </main>
  )
}
