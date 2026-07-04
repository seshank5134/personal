'use client'

import { useEffect, useState, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import type { Habit, HabitLog } from '@/lib/types'
import GlassCard from '@/components/GlassCard'

function last30Days() {
  const days: string[] = []
  for (let i = 29; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    days.push(d.toISOString().slice(0, 10))
  }
  return days
}

const PRESET_COLORS = ['#5B9DFF', '#FF6B5B', '#FF8FB3', '#A78BFA', '#34D399', '#FBBF24']
const PRESET_ICONS  = ['✅','🏋️','🧠','🈴','📖','💊','🧘','🚶','💧','🎸']

export default function HabitsPage() {
  const [habits, setHabits]   = useState<Habit[]>([])
  const [logs, setLogs]       = useState<HabitLog[]>([])
  const [loading, setLoading] = useState(true)
  const [adding, setAdding]   = useState(false)
  const [name, setName]       = useState('')
  const [icon, setIcon]       = useState('✅')
  const [color, setColor]     = useState('#5B9DFF')
  const days = last30Days()
  const today = days[days.length - 1]

  const load = useCallback(async () => {
    setLoading(true)
    const [{ data: h }, { data: l }] = await Promise.all([
      supabase.from('habits').select('*').order('created_at'),
      supabase.from('habit_logs').select('*').gte('log_date', days[0]),
    ])
    setHabits(h ?? [])
    setLogs(l ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  async function toggle(habitId: string, date: string) {
    const existing = logs.find(l => l.habit_id === habitId && l.log_date === date)
    if (existing) {
      await supabase.from('habit_logs').delete().eq('id', existing.id)
      setLogs(prev => prev.filter(l => l.id !== existing.id))
    } else {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase.from('habit_logs').insert({
        user_id: user.id, habit_id: habitId, log_date: date, done: true,
      }).select().single()
      if (data) setLogs(prev => [...prev, data])
    }
  }

  async function addHabit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase.from('habits').insert({
      user_id: user.id, name: name.trim(), icon, color,
    }).select().single()
    if (data) { setHabits(prev => [...prev, data]); setName(''); setAdding(false) }
  }

  async function deleteHabit(id: string) {
    await supabase.from('habits').delete().eq('id', id)
    setHabits(prev => prev.filter(h => h.id !== id))
    setLogs(prev => prev.filter(l => l.habit_id !== id))
  }

  function streak(habitId: string) {
    let s = 0
    for (let i = days.length - 1; i >= 0; i--) {
      if (logs.find(l => l.habit_id === habitId && l.log_date === days[i])) s++
      else break
    }
    return s
  }

  function isDone(habitId: string, date: string) {
    return logs.some(l => l.habit_id === habitId && l.log_date === date)
  }

  // Show only last 7 days in grid for mobile, labels on top
  const gridDays = days.slice(-7)

  return (
    <main className="min-h-screen p-6 pb-28 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Habits</h1>
          <p className="text-muted text-sm mt-0.5">Daily checkboxes. Build the streak.</p>
        </div>
        <button
          onClick={() => setAdding(v => !v)}
          className="bg-white/10 hover:bg-white/15 border border-white/15 px-4 py-2 rounded-xl text-sm transition-colors"
        >
          {adding ? 'Cancel' : '+ New habit'}
        </button>
      </div>

      {adding && (
        <GlassCard hover={false} className="mb-6">
          <form onSubmit={addHabit} className="space-y-4">
            <div className="flex gap-3">
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Habit name"
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none"
              />
            </div>
            <div>
              <p className="text-xs text-muted mb-2">Icon</p>
              <div className="flex gap-2 flex-wrap">
                {PRESET_ICONS.map(i => (
                  <button type="button" key={i} onClick={() => setIcon(i)}
                    className="text-lg p-1.5 rounded-lg transition-all"
                    style={{ background: icon === i ? 'rgba(255,255,255,0.15)' : 'transparent' }}>
                    {i}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs text-muted mb-2">Color</p>
              <div className="flex gap-2">
                {PRESET_COLORS.map(c => (
                  <button type="button" key={c} onClick={() => setColor(c)}
                    className="w-7 h-7 rounded-full transition-transform hover:scale-110"
                    style={{ background: c, outline: color === c ? `3px solid ${c}` : 'none', outlineOffset: 2 }} />
                ))}
              </div>
            </div>
            <button type="submit" className="bg-dsa/90 hover:bg-dsa text-white rounded-xl px-5 py-2.5 text-sm font-medium transition-colors">
              Add habit
            </button>
          </form>
        </GlassCard>
      )}

      {loading ? (
        <p className="text-muted font-mono text-sm">loading…</p>
      ) : habits.length === 0 ? (
        <GlassCard hover={false} className="text-center py-16">
          <p className="text-lg mb-1">No habits yet.</p>
          <p className="text-muted text-sm">Add your first one above.</p>
        </GlassCard>
      ) : (
        <GlassCard hover={false}>
          {/* Day labels */}
          <div className="grid mb-3" style={{ gridTemplateColumns: '1fr repeat(7, 40px)', gap: '4px 6px' }}>
            <div />
            {gridDays.map(d => (
              <div key={d} className="text-center text-xs text-muted font-mono">
                {d.slice(8)}<br />
                <span className="text-[10px]">
                  {new Date(d + 'T00:00:00').toLocaleDateString('en', { weekday: 'short' }).slice(0,2)}
                </span>
              </div>
            ))}
          </div>

          {/* Habit rows */}
          <div className="space-y-2">
            {habits.map(habit => (
              <div key={habit.id}
                className="grid items-center"
                style={{ gridTemplateColumns: '1fr repeat(7, 40px)', gap: '4px 6px' }}>
                {/* Habit label */}
                <div className="flex items-center gap-2 min-w-0 pr-2">
                  <span className="text-base">{habit.icon}</span>
                  <span className="text-sm truncate">{habit.name}</span>
                  <span className="font-mono text-xs ml-auto shrink-0"
                    style={{ color: habit.color }}>
                    {streak(habit.id) > 0 ? `🔥${streak(habit.id)}` : ''}
                  </span>
                </div>
                {/* Checkboxes */}
                {gridDays.map(day => {
                  const done = isDone(habit.id, day)
                  return (
                    <button
                      key={day}
                      onClick={() => toggle(habit.id, day)}
                      className="w-9 h-9 rounded-xl flex items-center justify-center transition-all hover:scale-110 mx-auto"
                      style={{
                        background: done ? `${habit.color}33` : 'rgba(255,255,255,0.04)',
                        border: `1px solid ${done ? habit.color : 'rgba(255,255,255,0.1)'}`,
                      }}
                    >
                      {done && <span className="text-sm">✓</span>}
                    </button>
                  )
                })}
              </div>
            ))}
          </div>

          {/* Delete buttons */}
          <div className="mt-4 pt-4 border-t border-white/8 flex flex-wrap gap-2">
            {habits.map(h => (
              <button key={h.id} onClick={() => deleteHabit(h.id)}
                className="text-xs text-muted hover:text-gym transition-colors px-2 py-1 rounded-lg hover:bg-white/5">
                × {h.name}
              </button>
            ))}
          </div>
        </GlassCard>
      )}
    </main>
  )
}
