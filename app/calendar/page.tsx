'use client'

import { useEffect, useState, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import type { Category, Entry } from '@/lib/types'
import GlassCard from '@/components/GlassCard'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export default function CalendarPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [entries, setEntries]       = useState<Entry[]>([])
  const [year, setYear]             = useState(() => new Date().getFullYear())
  const [month, setMonth]           = useState(() => new Date().getMonth()) // 0-indexed
  const [selected, setSelected]     = useState<string | null>(null)
  const [loading, setLoading]       = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    const [{ data: c }, { data: e }] = await Promise.all([
      supabase.from('categories').select('*').order('created_at'),
      supabase.from('entries').select('*').order('entry_date'),
    ])
    setCategories(c ?? [])
    setEntries(e ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  // Build calendar grid for current month
  function buildGrid() {
    const firstDay = new Date(year, month, 1)
    const lastDay  = new Date(year, month + 1, 0)
    // Monday-first: getDay() 0=Sun→6, 1=Mon→0 …
    const startOffset = (firstDay.getDay() + 6) % 7
    const grid: (number | null)[] = []
    for (let i = 0; i < startOffset; i++) grid.push(null)
    for (let d = 1; d <= lastDay.getDate(); d++) grid.push(d)
    while (grid.length % 7 !== 0) grid.push(null)
    return grid
  }

  function dateKey(d: number) {
    return `${year}-${String(month + 1).padStart(2,'0')}-${String(d).padStart(2,'0')}`
  }

  function entriesForDay(d: number) {
    return entries.filter(e => e.entry_date === dateKey(d))
  }

  function catsForDay(d: number) {
    const ids = new Set(entriesForDay(d).map(e => e.category_id))
    return categories.filter(c => ids.has(c.id))
  }

  const today = new Date().toISOString().slice(0, 10)
  const selectedEntries = selected
    ? entries.filter(e => e.entry_date === selected)
    : []

  function prevMonth() {
    if (month === 0) { setYear(y => y - 1); setMonth(11) }
    else setMonth(m => m - 1)
    setSelected(null)
  }
  function nextMonth() {
    if (month === 11) { setYear(y => y + 1); setMonth(0) }
    else setMonth(m => m + 1)
    setSelected(null)
  }

  const grid = buildGrid()
  const monthLabel = new Date(year, month).toLocaleDateString('en', { month: 'long', year: 'numeric' })

  return (
    <main className="min-h-screen p-4 md:p-8 pb-28 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Calendar</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--muted)' }}>See every day you showed up.</p>
        </div>
      </div>

      <GlassCard hover={false} className="mb-4">
        {/* Month nav */}
        <div className="flex items-center justify-between mb-4">
          <button onClick={prevMonth}
            className="w-9 h-9 rounded-xl flex items-center justify-center transition-colors"
            style={{ background: 'var(--surface)', color: 'var(--muted)' }}>‹</button>
          <span className="font-display font-bold text-base">{monthLabel}</span>
          <button onClick={nextMonth}
            className="w-9 h-9 rounded-xl flex items-center justify-center transition-colors"
            style={{ background: 'var(--surface)', color: 'var(--muted)' }}>›</button>
        </div>

        {/* Weekday headers */}
        <div className="grid grid-cols-7 mb-2">
          {WEEKDAYS.map(d => (
            <div key={d} className="text-center text-xs font-medium py-1"
              style={{ color: 'var(--muted)' }}>{d}</div>
          ))}
        </div>

        {/* Day grid */}
        {loading ? (
          <p className="text-center py-8 font-mono text-sm" style={{ color: 'var(--muted)' }}>loading…</p>
        ) : (
          <div className="grid grid-cols-7 gap-1">
            {grid.map((day, i) => {
              if (!day) return <div key={`empty-${i}`} />
              const key      = dateKey(day)
              const cats     = catsForDay(day)
              const isToday  = key === today
              const isSel    = key === selected
              const hasEntry = cats.length > 0

              return (
                <button key={key}
                  onClick={() => setSelected(isSel ? null : key)}
                  className="flex flex-col items-center py-1.5 px-1 rounded-xl transition-all"
                  style={{
                    background:  isSel ? 'rgba(91,157,255,0.18)' : hasEntry ? 'var(--surface)' : 'transparent',
                    border:      isToday ? '1px solid #5B9DFF' : '1px solid transparent',
                  }}>
                  <span className="text-sm font-medium" style={{ color: isToday ? '#5B9DFF' : 'var(--ink)' }}>
                    {day}
                  </span>
                  {cats.length > 0 && (
                    <div className="flex gap-0.5 mt-0.5 flex-wrap justify-center max-w-[28px]">
                      {cats.slice(0, 3).map(c => (
                        <span key={c.id} className="w-1.5 h-1.5 rounded-full"
                          style={{ background: c.color }} />
                      ))}
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </GlassCard>

      {/* Day detail panel */}
      {selected && (
        <GlassCard hover={false}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold">
              {new Date(selected + 'T00:00').toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' })}
            </h3>
            <button onClick={() => setSelected(null)}
              className="text-sm" style={{ color: 'var(--muted)' }}>×</button>
          </div>
          {selectedEntries.length === 0 ? (
            <p className="text-sm" style={{ color: 'var(--muted)' }}>Nothing logged on this day.</p>
          ) : (
            <div className="space-y-2">
              {selectedEntries.map(e => {
                const cat = categories.find(c => c.id === e.category_id)
                return (
                  <div key={e.id} className="flex items-center gap-3 p-3 rounded-xl"
                    style={{ background: 'var(--surface)' }}>
                    <span className="text-xl">{cat?.icon}</span>
                    <div className="flex-1">
                      <span className="font-medium text-sm">{cat?.name}</span>
                      {e.notes && <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>{e.notes}</p>}
                    </div>
                    <span className="font-mono text-sm" style={{ color: cat?.color }}>
                      {e.value} {cat?.unit}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </GlassCard>
      )}

      {/* Category legend */}
      {categories.length > 0 && (
        <div className="flex gap-4 mt-4 flex-wrap">
          {categories.map(c => (
            <div key={c.id} className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--muted)' }}>
              <span className="w-2.5 h-2.5 rounded-full" style={{ background: c.color }} />
              {c.name}
            </div>
          ))}
        </div>
      )}
    </main>
  )
}
